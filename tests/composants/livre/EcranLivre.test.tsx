/** Le livre à l'écran : lire, choisir, remplir son sac, trouver une fin. Une panne ne perd ni la page ni la fin. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EtatMonde, Profil } from '@pierre/partage';
import { LIVRE_VIDE, cheminsVersPages, garder, pageDe, rejouer, suivre, type EtatLivre, type GarderPage, type HistoireLivre, type PortApiLivre } from '@pierre/partage/livre';
import { EcranLivre } from '@client/livre/EcranLivre';
import { HISTOIRES, finsDe } from '@client/livre/histoires';
import { TEXTES_LIVRE } from '@client/livre/textes';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { profilDeTest } from '../donnees-ecrans.js';
import { horlogeDeTest, servicesDeTest } from '../../configuration/preparation.js';

const profil = profilDeTest('profil-livre', 'Alma') as Profil;
const monde = (...finis: readonly string[]): EtatMonde => ({ carte: { regions: ['clairiere', 'galeries', 'marais-jumeau', 'foret-muette', 'volcan', 'cite-des-histoires']
  .map((region) => ({ region, eclatObtenuLe: finis.includes(region) ? '2026-08-01T08:00:00Z' : null })) } }) as unknown as EtatMonde;
const histoire = (code: string): HistoireLivre => HISTOIRES.find((h) => h.code === code)!;

function portDeTest(depart: EtatLivre = LIVRE_VIDE) {
  let etat = depart;
  const recues: GarderPage[] = [];
  const port = {
    lireLivre: vi.fn(async () => etat),
    garderPage: vi.fn(async (page: GarderPage) => { recues.push(page); etat = garder(etat, page); return etat; }),
  } satisfies PortApiLivre;
  return { port, recues, etat: () => etat };
}
async function monter(api: PortApiLivre, plus: Partial<Parameters<typeof EcranLivre>[0]> = {}) {
  const retour = { depotCorrect: vi.fn(async () => undefined), depotRefuse: vi.fn(async () => undefined), palierFranchi: vi.fn(async () => undefined), reinitialiserSerie: vi.fn(), animationsDesactivees: true };
  const services = { ...servicesDeTest(), horloge: horlogeDeTest(), haptique: { vibrer(): void {}, disponible: false }, retour } as never;
  const magasin = creerMagasin(services);
  await act(async () => { render(<QueryClientProvider client={new QueryClient()}><FournisseurJeu valeur={{ services, magasin }}><EcranLivre profil={profil} api={api} monde={monde('marais-jumeau')} surRetour={vi.fn()} {...plus} /></FournisseurJeu></QueryClientProvider>); });
  return retour;
}
const un = (selecteur: string): HTMLElement => { const e = document.querySelector<HTMLElement>(selecteur); if (e === null) throw new Error(`absent : ${selecteur}`); return e; };
const toucher = async (selecteur: string): Promise<void> => { await act(async () => { fireEvent.click(un(selecteur)); }); };
const couverture = (code: string): string => `.livre-couverture[data-histoire="${code}"]`;
async function jouer(pas: readonly string[]): Promise<void> {
  for (const p of pas) {
    const [geste, ...laisse] = p.split('-');
    await toucher(geste === 'e' ? '[data-reponse="bonne"]' : `[data-choix="${geste!}"]`);
    if (laisse.length > 0) await toucher(`[data-laisser="${laisse.join('-')}"]`);
  }
}
const versUneFin = (h: HistoireLivre): readonly [string, readonly string[]] => [...cheminsVersPages(h)].find(([code]) => pageDe(h, code).fin !== undefined)!;
afterEach(cleanup);

describe('le livre des histoires', () => {
  it('ouvre l’histoire d’un lieu fini, et dit quel lieu finir pour les autres', async () => {
    await monter(portDeTest().port);
    expect(document.querySelectorAll('.livre-couverture')).toHaveLength(HISTOIRES.length);
    expect([...document.querySelectorAll('.livre-couverture[data-ouverte="oui"]')].map((e) => e.getAttribute('data-histoire'))).toEqual(['marais-nuit']);
    expect(un(couverture('foret-lettre')).textContent).toContain('Finis La Forêt Muette');
    expect((un(couverture('foret-lettre')) as HTMLButtonElement).disabled).toBe(true);
  });
  it('se lit jusqu’à une fin, qui se colle dans le livre et y reste', async () => {
    const h = histoire('marais-nuit'), [fin, pas] = versUneFin(h), { port, recues, etat } = portDeTest();
    const retour = await monter(port);
    await toucher(couverture(h.code));
    await toucher('[data-commencer]');
    await jouer(pas);
    expect(un('[data-fin-atteinte]').getAttribute('data-fin-atteinte')).toBe(fin);
    expect(un('.livre-fin h3').textContent).toBe(`Nouvelle fin : ${pageDe(h, fin).fin!.nom}`);
    expect(retour.palierFranchi).toHaveBeenLastCalledWith('rare');
    expect(recues.at(-1)).toMatchObject({ histoire: h.code, fin, pas });
    await toucher('[data-relire]');
    expect(un('[data-page]').getAttribute('data-page')).toBe(h.depart);
    await jouer(pas);
    expect(un('.livre-fin h3').textContent).toBe(`Fin : ${pageDe(h, fin).fin!.nom}`);
    expect(etat()).toEqual({ fins: { [h.code]: [fin] }, marquePages: {} });
    await toucher('[data-fermer-histoire]');
    expect(un(couverture(h.code)).textContent).toContain(`1 fin trouvée sur ${String(finsDe(h).length)}`);
  });
  it('reprend au marque-page, et la page d’avant ne perd rien', async () => {
    const h = histoire('marais-nuit'), [, pas] = versUneFin(h), { port, etat } = portDeTest({ fins: {}, marquePages: { [h.code]: pas.slice(0, 3) } });
    await monter(port);
    expect(un(couverture(h.code)).textContent).toContain('Continue ta lecture');
    await toucher(couverture(h.code));
    await toucher('[data-continuer]');
    expect(un('[data-page]').getAttribute('data-page')).toBe(rejouer(h, pas.slice(0, 3)).etats.at(-1)!.page);
    await toucher('[data-page-avant]');
    expect(etat().marquePages[h.code]).toEqual(pas.slice(0, 2));
  });
  it('demande quoi laisser quand le sac déborde', async () => {
    const h = histoire('volcan-poule');
    // Le premier état où un pas remplit le sac de trop.
    const file: (readonly string[])[] = [[]];
    let plein: { readonly pas: readonly string[]; readonly geste: string; readonly objets: readonly string[] } | null = null;
    for (let i = 0; plein === null && i < 5000; i += 1) {
      const pas = file[i]!, e = rejouer(h, pas).etats.at(-1)!;
      for (const geste of ['0', '1', '2', '3']) {
        const suite = suivre(h, e, geste);
        if (suite === null) continue;
        if ('plein' in suite) { plein = { pas, geste, objets: suite.plein }; break; }
        file.push([...pas, geste]);
      }
    }
    await monter(portDeTest().port, { monde: monde('volcan') });
    await toucher(couverture(h.code));
    await toucher('[data-commencer]');
    await jouer(plein!.pas);
    await toucher(`[data-choix="${plein!.geste}"]`);
    expect(un('.livre-feuille h2').textContent).toBe(TEXTES_LIVRE.plein);
    expect([...document.querySelectorAll('[data-laisser]')].map((b) => b.getAttribute('data-laisser'))).toEqual(plein!.objets);
    await toucher(`[data-laisser="${plein!.objets[0]!}"]`);
    expect(document.querySelectorAll('.livre-chose')).not.toHaveLength(0);
    expect(document.querySelector(`[data-chose="${plein!.objets[0]!}"]`)).toBeNull();
  });
  it('une réponse à côté amène Gobi, puis son aide, et ne ferme rien', async () => {
    const h = histoire('boum-boum'), chemins = cheminsVersPages(h);
    const page = h.pages.find((p) => p.enigme !== undefined && p.enigme.si === undefined)!;
    await monter(portDeTest({ fins: {}, marquePages: { [h.code]: [...chemins.get(page.code)!] } }).port, { monde: monde('galeries') });
    await toucher(couverture(h.code));
    await toucher('[data-continuer]');
    const texte = (): string => un('.livre-enigme__gobi').textContent.replaceAll('\u00A0', ' ');
    await toucher('[data-reponse="autre"]');
    expect(texte()).toBe(page.enigme!.rate);
    await act(async () => { fireEvent.click([...document.querySelectorAll('[data-reponse="autre"]')].at(-1)!); });
    expect(texte()).toBe(page.enigme!.reponses.length > 2 ? page.enigme!.aide : page.enigme!.rate);
    await toucher('[data-reponse="bonne"]');
    expect(un('[data-page]').getAttribute('data-page')).toBe(page.enigme!.vers);
  });
  it('une panne le dit, et la fin part quand même au nouvel essai', async () => {
    const h = histoire('marais-nuit'), [fin, pas] = versUneFin(h), { port, etat } = portDeTest();
    port.garderPage.mockRejectedValue(new Error('coupé'));
    await monter(port);
    await toucher(couverture(h.code));
    await toucher('[data-commencer]');
    await jouer(pas);
    expect(un('[role="alert"]').textContent).toContain(TEXTES_LIVRE.panneEcriture);
    expect(etat()).toEqual(LIVRE_VIDE);
    port.garderPage.mockReset();
    const vrai = portDeTest();
    port.garderPage.mockImplementation(vrai.port.garderPage);
    await toucher('[role="alert"] button');
    expect(vrai.etat().fins).toEqual({ [h.code]: [fin] });
    expect(document.querySelector('[role="alert"]')).toBeNull();
  });
  it('le parent voit chaque page, et lit à partir de n’importe laquelle', async () => {
    const h = histoire('foret-lettre');
    await monter(portDeTest().port, { monde: null, pourParent: true });
    expect(document.querySelectorAll('.livre-couverture[data-ouverte="oui"]')).toHaveLength(HISTOIRES.length);
    await toucher(couverture(h.code));
    await toucher('[data-toutes-les-pages]');
    await vi.waitFor(() => { expect(document.querySelectorAll('[data-fiche]')).toHaveLength(h.pages.length); });
    expect(document.querySelectorAll('[data-lire-ici]')).toHaveLength(h.pages.length);
    await toucher('[data-seulement-fins]');
    expect(document.querySelectorAll('[data-fiche]')).toHaveLength(finsDe(h).length);
    const fin = finsDe(h)[0]!.code;
    await toucher(`[data-lire-ici="${fin}"]`);
    expect(un('[data-page]').getAttribute('data-page')).toBe(fin);
  });
});
