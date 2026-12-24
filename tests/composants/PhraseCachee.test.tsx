/**
 * T83 — lire, cacher, refaire, revoir, puis voir sa phrase ; T88 — chaque morceau posé change l'image.
 * Le vrai exercice, le vrai réducteur.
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

function Harnais({ contenu, avecGobi, calme }: { readonly contenu: ContenuPhrase; readonly avecGobi: boolean; readonly calme: boolean }): ReactElement {
  const [etat, setEtat] = useState<EtatPhrase>(() => moteurPhrase.creerEtat({ contenu, habillage, alea, horloge }));
  etatCourant = etat;
  const emettre = useCallback((action: ActionPhrase) => {
    recues.push(action);
    setEtat((avant) => moteurPhrase.reduire(avant, action, { alea, horloge }));
  }, []);
  const jeu = (
    <>
      <button type="button" data-harnais="aide" onClick={() => { emettre({ type: 'demanderAide' }); }} />
      <MoteurPhrase contenu={contenu} habillage={habillage} etat={etat} emettre={emettre} services={services} animationsDesactivees={calme} />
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

const monter = (contenu = FORET, avecGobi = false, calme = true): HTMLElement =>
  render(<Harnais contenu={contenu} avecGobi={avecGobi} calme={calme} />).container;
/** Ce qu'on voit dans l'image, du plus loin au plus près. */
const acteurs = (racine: HTMLElement): (string | null)[] =>
  [...racine.querySelectorAll('[data-etat-acteur="la"]')].map((e) => e.getAttribute('data-acteur'));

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
    attendre(510);
    expect(racine.querySelector('[data-mot-essaye="oui"]')).toBeNull();
    expect(etatCourant.acquis[ordre[1] ?? '']).toBeUndefined();
    // L'explication reste tant que l'enfant n'a pas repris un mot.
    expect(dites.at(-1)).toBe('Une phrase commence par une majuscule.');
    toucher(racine, `[data-plateau="etiquettes"] [data-etiquette="${ordre[0] ?? ''}"] button, [data-plateau="etiquettes"] button[data-etiquette="${ordre[0] ?? ''}"]`);
    expect(dites.at(-1)).toBeNull();
  });

  it('T88 : chaque morceau bien posé change l’image, un morceau mal posé la laisse et le lieu secoue', () => {
    const racine = monter(FORET, true, false);
    toucher(racine, '[data-action="phrase-lue"]');
    const ordre = FORET.consignes[0]?.ordre ?? [];
    expect(acteurs(racine)).toEqual([]);
    poser(racine, ordre[1] ?? '', 0);
    expect(acteurs(racine), 'une erreur ne montre rien').toEqual([]);
    expect(un(racine, '[data-secousse]').dataset['secousse']).not.toBe('non');
    attendre(510);
    expect(un(racine, '[data-secousse]').dataset['secousse']).toBe('non');
    poser(racine, ordre[0] ?? '', 0);
    expect(acteurs(racine)).toEqual(['sapin']);
    poser(racine, ordre[1] ?? '', 1);
    expect(acteurs(racine)).toEqual(['sapin', 'a', 'b']);
    poser(racine, ordre[2] ?? '', 2);
    expect(un(racine, '[data-acteur="nid"]').dataset['aspect']).toBe('gris');
    poser(racine, ordre[3] ?? '', 3);
    expect(un(racine, '[data-acteur="nid"]').dataset['aspect']).toBe('couleur');
  });

  it('la phrase finie se regarde avec son image entière, puis la suivante s’ouvre à lire', () => {
    const racine = monter();
    toucher(racine, '[data-action="phrase-lue"]');
    (FORET.consignes[0]?.ordre ?? []).forEach((id, rang) => { poser(racine, id, rang); });
    expect(moment(racine)).toBe('regarder');
    expect(racine.textContent).toContain('Lis toute la phrase.');
    expect(un(racine, '[data-fentes="phrase"]').textContent).toContain('de feuilles.');
    expect(acteurs(racine)).toEqual(['sapin', 'a', 'b', 'nid']);
    attendre(3000);
    expect(moment(racine)).toBe('lire');
    expect(acteurs(racine), 'la phrase suivante part d’une image neuve').toEqual([]);
    expect(racine.querySelector('[data-phrase-a-lire] [aria-label*="Est-ce que les ours"]')).not.toBeNull();
  });

  it('« La suite » passe tout de suite : personne n’attend la fin de l’image', () => {
    const racine = monter();
    toucher(racine, '[data-action="phrase-lue"]');
    (FORET.consignes[0]?.ordre ?? []).forEach((id, rang) => { poser(racine, id, rang); });
    toucher(racine, '[data-action="phrase-suite"]');
    expect(moment(racine)).toBe('lire');
    expect(racine.querySelector('[data-action="phrase-suite"]')).toBeNull();
  });

  it('la dernière phrase se regarde aussi : la récompense attend `data-finale`', () => {
    const racine = monter();
    for (const consigne of FORET.consignes) {
      toucher(racine, '[data-action="phrase-lue"]');
      consigne.ordre.forEach((id, rang) => { poser(racine, id, rang); });
      expect(moment(racine)).toBe('regarder');
      expect(racine.querySelector('[data-finale="en-cours"]'), consigne.phrase).not.toBeNull();
      if (consigne === FORET.consignes.at(-1)) {
        // Le résultat est écrit tout de suite ; l'écran, lui, montre encore la phrase et son image.
        expect(etatCourant.termineMs).not.toBeNull();
        expect(un(racine, '[data-fentes="phrase"]').textContent).toContain('rouges et jaunes');
        expect(acteurs(racine)).toEqual(['fond1', 'fond2', 'arbres']);
      }
      attendre(3000);
      expect(racine.querySelector('[data-finale="en-cours"]')).toBeNull();
    }
    expect(moteurPhrase.resume(etatCourant)).toMatchObject({ nbErreurs: 0, reussi: true });
  });

  it('l’aide, pendant la lecture, montre le bouton et ne parle pas de mots invisibles', () => {
    const racine = monter(FORET, true);
    toucher(racine, '[data-harnais="aide"]');
    expect(dites.at(-1)).toBe('Lis tout, puis touche « J’ai lu ».');
    expect(un(racine, '[data-action="phrase-lue"]').className).toContain('aide-cible');
  });

  it('les six exercices validés gardent leur phrase affichée, et leur image se regarde aussi', () => {
    const chat = contenuDe('clairiere/guirlande-phrase-01.json');
    const racine = monter(chat);
    expect(racine.querySelector('[data-action="phrase-lue"]')).toBeNull();
    expect(racine.querySelector('[data-moment]')).toBeNull();
    expect(motsVisibles(racine)).toBe(true);
    (chat.consignes[0]?.ordre ?? []).forEach((id, rang) => { poser(racine, id, rang); });
    expect(un(racine, '[data-moment-phrase]').dataset['momentPhrase']).toBe('regarder');
    expect(un(racine, '[data-plateau="modele"]').textContent).toContain('chat');
    expect(un(racine, '[data-acteur="chat"]').dataset['aspect']).toBe('noir');
    attendre(3000);
    expect(un(racine, '[data-moment-phrase]').dataset['momentPhrase']).toBe('refaire');
  });
});
