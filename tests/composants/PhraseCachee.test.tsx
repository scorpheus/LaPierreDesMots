/**
 * T83 — lire, cacher, refaire, revoir, puis voir sa phrase. Le vrai exercice, le vrai réducteur.
 * Les minuteries sont simulées : aucune attente réelle.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Exercice, Habillage } from '@pierre/partage';
import { moteurPhrase } from '@partage/moteurs/phrase/moteur';
import type { ActionPhrase, ContenuPhrase, EtatPhrase } from '@partage/moteurs/phrase/types';
import { FournisseurExplicationRefus } from '@client/activite/ExplicationRefus';
import { MoteurPhrase } from '@client/moteurs/phrase/MoteurPhrase';
import type { ServicesJeu } from '@client/moteurs/types';
import { RACINE_DEPOT, aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const alea = aleaDeTest();
const horloge = horlogeDeTest();
const contenuDe = (chemin: string): ContenuPhrase => lireJson<Exercice>(`contenu/exercices/${chemin}`).jeu.contenu as ContenuPhrase;
const FORET = contenuDe('foret-muette/message-phrase-lecture-01.json');
const habillage = lireJson<Habillage>('contenu/habillages/foret-muette/message.habillage.json');
const services: ServicesJeu = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {}, async palierFranchi(): Promise<void> {},
    reinitialiserSerie(): void {}, animationsDesactivees: true,
  },
} as ServicesJeu;

const recues: ActionPhrase[] = [];
let etatCourant: EtatPhrase;
const dites: (string | null)[] = [];
const recevoir = (texte: string | null): void => { dites.push(texte); };

function Harnais({ contenu, avecGobi }: { readonly contenu: ContenuPhrase; readonly avecGobi: boolean }): ReactElement {
  const [etat, setEtat] = useState<EtatPhrase>(() => moteurPhrase.creerEtat({ contenu, habillage, alea, horloge }));
  etatCourant = etat;
  const emettre = useCallback((action: ActionPhrase) => {
    recues.push(action);
    setEtat((avant) => moteurPhrase.reduire(avant, action, { alea, horloge }));
  }, []);
  const jeu = (
    <>
      <button type="button" data-harnais="aide" onClick={() => { emettre({ type: 'demanderAide' }); }} />
      <MoteurPhrase contenu={contenu} habillage={habillage} etat={etat} emettre={emettre} services={services} animationsDesactivees />
    </>
  );
  return avecGobi ? <FournisseurExplicationRefus recevoir={recevoir}>{jeu}</FournisseurExplicationRefus> : jeu;
}

const un = (racine: HTMLElement, selecteur: string): HTMLElement => {
  const trouve = racine.querySelector<HTMLElement>(selecteur);
  if (trouve === null) throw new Error(`introuvable : ${selecteur}`);
  return trouve;
};
const toucher = (racine: HTMLElement, selecteur: string): void => { fireEvent.click(un(racine, selecteur)); };
const moment = (racine: HTMLElement): string | undefined => un(racine, '[data-moment]').dataset['moment'];
const phraseVisible = (racine: HTMLElement): boolean => un(racine, '[data-phrase-a-lire]').style.visibility === 'visible';
const motsVisibles = (racine: HTMLElement): boolean => un(racine, '[data-plateau="etiquettes"]').style.visibility !== 'hidden';

/** Prend un mot, puis touche une case. */
function poser(racine: HTMLElement, id: string, rang: number): void {
  toucher(racine, `[data-plateau="etiquettes"] [data-etiquette="${id}"] button, [data-plateau="etiquettes"] button[data-etiquette="${id}"]`);
  fireEvent.click(un(racine, `[data-fentes="phrase"] [data-case="${String(rang)}"]`));
}
const attendre = (ms: number): void => { act(() => { vi.advanceTimersByTime(ms); }); };

/** Le décor vient du disque ; toute autre adresse est refusée (annexe T § 2.3). */
beforeEach(() => {
  vi.useFakeTimers();
  recues.length = 0;
  dites.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (entree: unknown): Promise<Response> => {
    const apres = /\/api\/contenu\/assets\/(.+)$/.exec(String(entree))?.[1];
    if (apres === undefined) throw new Error(`appel réseau sortant interdit : ${String(entree)}`);
    return new Response(readFileSync(join(RACINE_DEPOT, 'contenu', ...apres.split('/')), 'utf8'), { status: 200 });
  }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const monter = (contenu = FORET, avecGobi = false): HTMLElement =>
  render(<Harnais contenu={contenu} avecGobi={avecGobi} />).container;

describe('T83 — la phrase se lit, se cache, se refait', () => {
  it('montre d’abord la phrase, sans un seul mot à prendre', () => {
    const racine = monter();
    expect(moment(racine)).toBe('lire');
    expect(phraseVisible(racine)).toBe(true);
    expect(motsVisibles(racine)).toBe(false);
    expect(un(racine, '[data-action="phrase-lue"]').textContent).toBe('J’ai lu');
  });

  it('« J’ai lu » cache la phrase et rend les mots ; « Revoir la phrase » la remontre, sans rien compter', () => {
    const racine = monter();
    toucher(racine, '[data-action="phrase-lue"]');
    expect(phraseVisible(racine)).toBe(false);
    expect(motsVisibles(racine)).toBe(true);
    const ordre = FORET.consignes[0]?.ordre ?? [];
    poser(racine, ordre[1] ?? '', 1);
    const avant = recues.length;
    for (let fois = 0; fois < 5; fois += 1) {
      toucher(racine, '[data-action="revoir-phrase"]');
      expect(phraseVisible(racine)).toBe(true);
      toucher(racine, '[data-action="phrase-lue"]');
    }
    expect(recues.length).toBe(avant);
    expect(moteurPhrase.resume(etatCourant)).toMatchObject({ nbErreurs: 0, aideUtilisee: 'aucune' });
    // Le mot déjà posé, dans la case choisie par l'enfant, est toujours là.
    expect(etatCourant.acquis[ordre[1] ?? '']).toBeDefined();
  });

  it('un mot mal posé se voit dans la case, Gobi en parle, puis il revient', () => {
    const racine = monter(FORET, true);
    toucher(racine, '[data-action="phrase-lue"]');
    const ordre = FORET.consignes[0]?.ordre ?? [];
    poser(racine, ordre[1] ?? '', 0);
    const essai = un(racine, '[data-fentes="phrase"] [data-case="0"]').parentElement;
    expect(racine.querySelector('[data-mot-essaye="oui"]')?.textContent).toBe(FORET.etiquettes.find((e) => e.id === ordre[1])?.mot);
    expect(essai).not.toBeNull();
    expect(dites.at(-1)).toBe('Une phrase commence par une majuscule.');
    // Gobi la dit : le pied ne l'écrit pas une seconde fois.
    expect(un(racine, '[data-refus-texte]').textContent).toBe('');
    attendre(2500);
    expect(racine.querySelector('[data-mot-essaye="oui"]')).toBeNull();
    expect(etatCourant.acquis[ordre[1] ?? '']).toBeUndefined();
    // L'explication reste tant que l'enfant n'a pas repris un mot.
    expect(dites.at(-1)).toBe('Une phrase commence par une majuscule.');
    toucher(racine, `[data-plateau="etiquettes"] [data-etiquette="${ordre[0] ?? ''}"] button, [data-plateau="etiquettes"] button[data-etiquette="${ordre[0] ?? ''}"]`);
    expect(dites.at(-1)).toBeNull();
  });

  it('la phrase finie se regarde avec ses dessins, puis la suivante s’ouvre à lire', () => {
    const racine = monter();
    toucher(racine, '[data-action="phrase-lue"]');
    (FORET.consignes[0]?.ordre ?? []).forEach((id, rang) => { poser(racine, id, rang); });
    expect(moment(racine)).toBe('regarder');
    expect(racine.textContent).toContain('Regarde ta phrase.');
    expect(racine.querySelectorAll('[data-tableau-phrase="oui"] image').length).toBe(FORET.consignes[0]?.tableau?.dessins.length);
    attendre(3000);
    expect(moment(racine)).toBe('lire');
    expect(racine.querySelector('[data-tableau-phrase="oui"]')).toBeNull();
    expect(racine.querySelector('[data-phrase-a-lire] [aria-label*="Est-ce que les ours"]')).not.toBeNull();
  });

  it('la dernière phrase se regarde aussi : l’exercice ne finit qu’après', () => {
    // La dernière phrase, ici, n'a pas de dessin.
    const sansDessin: ContenuPhrase = { ...FORET, consignes: FORET.consignes.map((consigne, rang) => {
      const { tableau, ...reste } = consigne;
      return rang === FORET.consignes.length - 1 || tableau === undefined ? reste : { ...reste, tableau };
    }) };
    const racine = monter(sansDessin);
    for (const consigne of sansDessin.consignes) {
      toucher(racine, '[data-action="phrase-lue"]');
      consigne.ordre.forEach((id, rang) => { poser(racine, id, rang); });
      if (consigne === sansDessin.consignes.at(-1)) {
        expect(etatCourant.termineMs).toBeNull();
        expect(moment(racine)).toBe('regarder');
        expect(un(racine, '[data-fentes="phrase"]').textContent).toContain('rouges et jaunes');
        // Sans dessin pour cette phrase, Gobi ne promet pas une image.
        expect(racine.textContent).toContain('Lis ta phrase.');
      }
      attendre(3000);
    }
    expect(etatCourant.termineMs).not.toBeNull();
    expect(moteurPhrase.resume(etatCourant)).toMatchObject({ nbErreurs: 0, reussi: true });
  });

  it('l’aide, pendant la lecture, montre le bouton et ne parle pas de mots invisibles', () => {
    const racine = monter(FORET, true);
    toucher(racine, '[data-harnais="aide"]');
    expect(dites.at(-1)).toBe('Lis tout, puis touche « J’ai lu ».');
    expect(un(racine, '[data-action="phrase-lue"]').className).toContain('aide-cible');
  });

  it('les six exercices validés gardent leur phrase affichée', () => {
    const racine = monter(contenuDe('clairiere/guirlande-phrase-01.json'));
    expect(racine.querySelector('[data-action="phrase-lue"]')).toBeNull();
    expect(racine.querySelector('[data-moment]')).toBeNull();
    expect(motsVisibles(racine)).toBe(true);
  });
});
