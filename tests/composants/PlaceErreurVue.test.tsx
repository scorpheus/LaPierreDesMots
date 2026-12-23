/**
 * T81 et T84 — un dessin mal placé se voit là où l'enfant l'a mis, Gobi lit ce qu'il a fait, puis le
 * dessin revient. Sur un exercice neuf (brouillon) et sur E04, dont les étapes ne changent pas.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Exercice, Habillage } from '@pierre/partage';
import { moteurPlace } from '@partage/moteurs/place/moteur';
import type { ActionPlace, ContenuPlace, EtatPlace } from '@partage/moteurs/place/index';
import { FournisseurExplicationRefus } from '@client/activite/ExplicationRefus';
import type { ServicesJeu } from '@client/moteurs/types';
import { renduPlace } from '@client/moteurs/place/index';
import { RACINE_DEPOT, aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const B = 'contenu/brouillons/place-2026-12-23';
/** Le brouillon, ou sa copie une fois l'exercice accepté. */
const lireLeNeuf = <T,>(chemin: string): T =>
  lireJson<T>([`contenu/${chemin}`, `${B}/${chemin}`, `${B}/${chemin}.brouillon`].find((f) => existsSync(f)) ?? chemin);
const FORET = lireLeNeuf<Exercice>('exercices/foret-muette/pas-japonais-place-01.json').jeu.contenu as ContenuPlace;
const HABILLAGE_FORET = lireLeNeuf<Habillage>('habillages/foret-muette/pas-japonais-place.habillage.json');
const ECOLE = lireJson<Exercice>('contenu/exercices/clairiere/ecole-02-place.json').jeu.contenu as ContenuPlace;
const HABILLAGE_ECOLE = lireJson<Habillage>('contenu/habillages/clairiere/ecole-place.habillage.json');

let etatCourant: EtatPlace;
const dites: (string | null)[] = [];
const recevoir = (texte: string | null): void => { dites.push(texte); };
const services = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {}, async palierFranchi(): Promise<void> {},
    reinitialiserSerie(): void {}, animationsDesactivees: true,
  },
} as ServicesJeu;

function Harnais({ contenu, habillage }: { readonly contenu: ContenuPlace; readonly habillage: Habillage }): ReactElement {
  const [etat, setEtat] = useState<EtatPlace>(() =>
    moteurPlace.creerEtat({ contenu, habillage, alea: aleaDeTest(), horloge: horlogeDeTest() }));
  etatCourant = etat;
  const emettre = useCallback((action: ActionPlace) => {
    setEtat((avant) => moteurPlace.reduire(avant, action, { alea: aleaDeTest(), horloge: horlogeDeTest() }));
  }, []);
  const Composant = renduPlace.Composant;
  return (
    <FournisseurExplicationRefus recevoir={recevoir}>
      <button type="button" data-harnais="aide" onClick={() => { emettre({ type: 'demanderAide' }); }} />
      <Composant contenu={contenu} habillage={habillage} etat={etat} emettre={emettre} services={services} animationsDesactivees />
    </FournisseurExplicationRefus>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  dites.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (entree: unknown): Promise<Response> => {
    const apres = /\/api\/contenu\/assets\/(.+)$/.exec(String(entree))?.[1];
    if (apres === undefined) throw new Error(`appel réseau sortant interdit : ${String(entree)}`);
    const fichier = [`contenu/${apres}`, `${B}/${apres}.brouillon`].map((f) => join(RACINE_DEPOT, ...f.split('/'))).find((f) => existsSync(f));
    return fichier === undefined ? new Response('', { status: 404 }) : new Response(readFileSync(fichier, 'utf8'), { status: 200 });
  }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const attendre = async (ms: number): Promise<void> => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
async function monter(contenu: ContenuPlace, habillage: Habillage): Promise<HTMLElement> {
  const racine = render(<Harnais contenu={contenu} habillage={habillage} />).container;
  await attendre(0);
  return racine;
}
const un = (racine: HTMLElement, selecteur: string): Element => {
  const trouve = racine.querySelector(selecteur);
  if (trouve === null) throw new Error(`introuvable : ${selecteur}`);
  return trouve;
};
function poser(racine: HTMLElement, element: string, zone: string): void {
  fireEvent.click(un(racine, `[data-element="${element}"]`));
  fireEvent.click(un(racine, `[data-zone-cible="${zone}"]`));
}

describe('T84 — l’erreur se voit dans le décor', () => {
  it('propose tous les endroits, pas seulement le bon', async () => {
    const racine = await monter(FORET, HABILLAGE_FORET);
    expect(racine.querySelectorAll('.place-endroit').length).toBe(FORET.zones.length);
    expect(FORET.zones.length).toBeGreaterThan(FORET.consignes.length);
  });

  it('le lapin va sur la pierre, Gobi le lit, puis le lapin revient', async () => {
    const racine = await monter(FORET, HABILLAGE_FORET);
    poser(racine, 'lapin', 'sur-pierre');
    expect(un(racine, '[data-pose-essai="lapin"]').getAttribute('data-zone-essai')).toBe('sur-pierre');
    expect(racine.querySelector('[data-pose="lapin"]')).toBeNull();
    expect(dites.at(-1)).toBe('Ici, le lapin est sur la pierre. Relis.');
    await attendre(2700);
    expect(racine.querySelector('[data-pose-essai]')).toBeNull();
    expect(un(racine, '[data-element="lapin"]').getAttribute('data-essaye')).toBe('non');
    // La même erreur deux fois de suite se montre deux fois.
    poser(racine, 'lapin', 'sur-pierre');
    expect(racine.querySelector('[data-pose-essai="lapin"]')).not.toBeNull();
  });

  it('le geste suivant n’attend pas : une bonne pose efface l’essai', async () => {
    const racine = await monter(FORET, HABILLAGE_FORET);
    poser(racine, 'lapin', 'sur-pierre');
    poser(racine, 'lapin', 'devant-tronc');
    expect(racine.querySelector('[data-pose-essai]')).toBeNull();
    expect(un(racine, '[data-pose="lapin"]').getAttribute('data-pose-zone')).toBe('devant-tronc');
    expect(dites.at(-1)).toBeNull();
  });

  it('le dernier dessin se voit posé avant la fin, et compte une seule fois', async () => {
    const racine = await monter(FORET, HABILLAGE_FORET);
    for (const consigne of FORET.consignes) {
      const depot = consigne.depots[0];
      poser(racine, depot?.element ?? '', depot?.zone ?? '');
    }
    expect(etatCourant.termineMs).toBeNull();
    expect(racine.querySelectorAll('[data-pose]').length).toBe(FORET.consignes.length);
    await attendre(1700);
    expect(etatCourant.termineMs).not.toBeNull();
    expect(moteurPlace.resume(etatCourant)).toMatchObject({ nbErreurs: 0, reussi: true });
  });

  it('E04 garde ses étapes : même refus, même fin immédiate, et Gobi lit l’erreur', async () => {
    const racine = await monter(ECOLE, HABILLAGE_ECOLE);
    expect(racine.querySelector('.place-endroit')).toBeNull();
    poser(racine, 'soleil', 'toit-ecole');
    expect(dites.at(-1)).toBe('Ici, le soleil est sur le toit de l’école. Relis.');
    for (const consigne of ECOLE.consignes) {
      const depot = consigne.depots[0];
      poser(racine, depot?.element ?? '', depot?.zone ?? '');
    }
    expect(etatCourant.termineMs).not.toBeNull();
  });
});
