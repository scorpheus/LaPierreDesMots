/**
 * LE COFFRE, MONTÉ — `data-ecran="coffre"`. Trois onglets depuis la refonte T70 (23 déc. 2026).
 *
 * Deux propriétés traversent toutes les versions de cet écran : **une sortie existe**, et **le vide
 * se MONTRE, il ne se cache pas** (D25, D44). On compte donc les cases gagnées ET celles qui restent.
 *
 * Le catalogue des lettres vient du DISQUE (`contenu/monde/gobi-stades.json`) : une étagère sans
 * catalogue est vide, donc verte à bon compte.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EtatMonde } from '@pierre/partage';
import { lireSeuilsCascade } from '@pierre/partage/recompenses';

import { EcranCoffre } from '@client/ecrans/EcranCoffre';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';
import { demanderOnglet } from '@client/monde/coffre/onglet-demande';
import type { OngletCoffre } from '@client/monde/coffre/onglet-demande';

import { INSTANT_DE_REFERENCE, RACINE_DEPOT, lireJson, servicesDeTest } from '../configuration/preparation.js';
import { mondeDeTest, nbEclatsAttendus, profilDeTest } from './donnees-ecrans.js';
import { HORS_ECRAN, exigerCibles64, exigerUneSortieQuiRepond } from './exigences-ecrans.js';

const MONDE = mondeDeTest();

function services() {
  const base = servicesDeTest();
  const haptique = creerHaptiqueMuette();
  return {
    ...base,
    haptique,
    retour: creerRetourSensoriel({
      audio: base.audio,
      haptique,
      animationsDesactivees: true,
      emettreParticules: () => undefined
    })
  };
}

function installerFetchLocal(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (entree: unknown): Promise<Response> => {
      const url = String(
        typeof entree === 'string' ? entree : ((entree as { url?: string }).url ?? entree)
      );
      const apres = url.split('/api/contenu/assets/')[1] ?? url.split('contenu/')[1];
      if (apres === undefined) {
        throw new Error(`appel sortant interdit en test : ${url}`);
      }
      return new Response(readFileSync(join(RACINE_DEPOT, 'contenu', ...apres.split('/')), 'utf8'), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    })
  );
}

interface Monte {
  readonly retours: number[];
  readonly ecran: () => string;
}

function monter(monde: EtatMonde = MONDE, demarrage?: (magasin: ReturnType<typeof creerMagasin>) => void): Monte {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const jeu = services();
  const magasin = creerMagasin(jeu);
  magasin.setState({ profil: profilDeTest(), ecran: 'coffre' } as never);
  demarrage?.(magasin);
  const retours: number[] = [];
  render(
    <QueryClientProvider client={client}>
      <FournisseurJeu valeur={{ services: jeu, magasin }}>
        {/* Le monde est INJECTÉ : l'écran ne fait alors aucune requête de monde. */}
        <EcranCoffre monde={monde} surRetour={() => retours.push(1)} />
      </FournisseurJeu>
    </QueryClientProvider>
  );
  return { retours, ecran: () => magasin.getState().ecran };
}

/** Le coffre n'a ses cases qu'une fois le catalogue lu : on attend l'état, pas une durée. */
async function monterEtAttendre(...arguments_: Parameters<typeof monter>): Promise<Monte> {
  const monte = monter(...arguments_);
  await waitFor(() => {
    expect(document.querySelector('[data-onglet="lettres"]')?.textContent).toMatch(/sur 25/u);
  });
  return monte;
}

const ouvrir = (onglet: OngletCoffre): void => {
  fireEvent.click(document.querySelector(`[data-onglet="${onglet}"]`)!);
  expect(document.querySelector('[data-tiroir]')?.getAttribute('data-tiroir')).toBe(onglet);
};

const detail = (): string => (document.querySelector('.coffre-detail')?.textContent ?? '').replace(/\s+/gu, ' ');

const lettre = (code: string): Element => document.querySelector(`[data-case-etagere="${code}"]`)!;

/** Le même monde, avec les `nombre` premières lettres gagnées et la jauge de la suivante à 2 sur 5. */
function mondeAvecLettres(nombre: number): EtatMonde {
  const formes = (lireJson<{ formes: readonly { grapheme: string }[] }>('contenu/monde/gobi-stades.json')).formes
    .slice(0, nombre).map((forme) => ({ ...forme, obtenueLe: INSTANT_DE_REFERENCE }));
  return {
    ...MONDE,
    gobi: { ...MONDE.gobi, formes },
    cascade: { etoilesTotal: 12, etoilesDepuisIntermediaire: 2, intermediairesTotal: nombre, intermediairesDepuisRare: 0, raresTotal: 0, dernierPalierLe: null }
  } as unknown as EtatMonde;
}

beforeEach(() => {
  installerFetchLocal();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('trois onglets, un seul tiroir ouvert à la fois', () => {
  it('ouvre sur les lettres, et chaque onglet dit combien est gagné', async () => {
    await monterEtAttendre();
    const onglets = [...document.querySelectorAll('[role="tab"]')];
    expect(onglets.map((onglet) => onglet.getAttribute('data-onglet'))).toEqual(['lettres', 'tresors', 'gobi']);
    expect(onglets.map((onglet) => onglet.textContent)).toEqual(['Lettres1 sur 25', 'Trésors1 sur 6', 'Gobi5 sur 10']);
    expect(document.querySelector('[data-tiroir]')?.getAttribute('data-tiroir')).toBe('lettres');
    for (const code of ['tresors', 'gobi', 'lettres'] as const) {
      ouvrir(code);
      expect(document.querySelectorAll('[role="tab"][aria-selected="true"]')).toHaveLength(1);
      expect(document.querySelectorAll('[role="tabpanel"]')).toHaveLength(1);
    }
  });

  it('s’ouvre sur Gobi quand l’enfant a touché Gobi au campement, une seule fois', async () => {
    demanderOnglet('gobi');
    await monterEtAttendre();
    expect(document.querySelector('[data-tiroir]')?.getAttribute('data-tiroir')).toBe('gobi');
    cleanup();
    await monterEtAttendre();
    expect(document.querySelector('[data-tiroir]')?.getAttribute('data-tiroir')).toBe('lettres');
  });

  it('accueille l’enfant avec le coffre illustré publié, pas un pictogramme technique', async () => {
    await monterEtAttendre();
    expect(document.querySelector<HTMLImageElement>('img[data-coffre-illustration="raster"]')?.src)
      .toContain('assets/coffre/coffre-ouvert-v1.png');
  });
});

describe('Lettres : gagnée, elle se lit ; la suivante dit ce qui lui manque', () => {
  it('montre les vingt-cinq lettres, gagnées ou non, chacune avec son image publiée', async () => {
    await monterEtAttendre(mondeAvecLettres(9));
    const cases = [...document.querySelectorAll('[data-case-etagere]')];
    expect(cases).toHaveLength(25);
    expect(cases.filter((une) => une.getAttribute('data-obtenue') === 'oui')).toHaveLength(9);
    expect(cases.filter((une) => une.getAttribute('data-etat-lettre') === 'suivante').map((une) => une.getAttribute('data-case-etagere'))).toEqual(['t']);
    expect(cases.filter((une) => une.getAttribute('data-etat-lettre') === 'plus-tard')).toHaveLength(15);
    for (const une of cases) {
      expect(une.querySelector('img')?.getAttribute('src')).toMatch(/assets\/coffre\/formes\/[^/]+\.png$/u);
      expect(une.hasAttribute('disabled'), 'un acquis n’est jamais repris (R14)').toBe(false);
    }
  });

  it('montre d’abord la dernière lettre gagnée, dans trois mots où elle se voit', async () => {
    await monterEtAttendre(mondeAvecLettres(9));
    expect(document.querySelector('[data-detail-lettre]')?.getAttribute('data-detail-lettre')).toBe('q');
    expect([...document.querySelectorAll('[data-mot-de-lettre]')].map((mot) => mot.textContent)).toEqual(['quatre', 'coq', 'musique']);
    fireEvent.click(lettre('ch'));
    expect(document.querySelectorAll('[data-mot-de-lettre]')).toHaveLength(0);
    fireEvent.click(lettre('t'));
    fireEvent.click(lettre('a'));
    expect([...document.querySelectorAll('.coffre-detail u')].map((marque) => marque.textContent)).toEqual(['a', 'a', 'a', 'a']);
  });

  it('dit combien d’exercices il reste avant la prochaine lettre, et rien de plus pour les autres', async () => {
    const seuils = lireSeuilsCascade(lireJson('contenu/referentiel/parametres-recompenses.json'));
    await monterEtAttendre(mondeAvecLettres(9), (magasin) => { magasin.getState().fixerSeuils(seuils); });
    fireEvent.click(lettre('t'));
    expect(detail()).toBe(`Encore ${String(seuils.etoilesParIntermediaire - 2)} exerciceset la lettre « t » est à toi.`);
    expect(document.querySelectorAll('.coffre-grains [data-plein="oui"]')).toHaveLength(2);
    expect(document.querySelectorAll('.coffre-grains i')).toHaveLength(seuils.etoilesParIntermediaire);
    fireEvent.click(lettre('ou'));
    expect(detail()).toBe('La lettre « ou » arrive plus tard.');
  });

  it('montre la première lettre à gagner à qui n’en a aucune', async () => {
    await monterEtAttendre(mondeAvecLettres(0));
    expect(lettre('a').getAttribute('data-etat-lettre')).toBe('suivante');
    expect(lettre('a').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Trésors : une étagère par région, le vide compris (R14, D25)', () => {
  it('rend une case d’Éclat par région — les obtenues ET les autres', async () => {
    await monterEtAttendre();
    ouvrir('tresors');
    const cases = document.querySelectorAll('[data-collection="eclat"]');
    const enCreux = document.querySelectorAll('[data-collection="eclat"][data-obtenue="non"]');
    expect(cases.length, 'une région n’a pas sa case d’Éclat').toBe(MONDE.carte.regions.length);
    expect(MONDE.carte.regions.length, 'le monde de test a perdu ses régions').toBeGreaterThan(0);
    expect(cases.length - enCreux.length, 'les Éclats obtenus ne suivent pas le monde servi').toBe(nbEclatsAttendus());
    expect(enCreux.length, 'aucune case en creux : le vide restant a disparu').toBeGreaterThan(0);
    for (const eclat of cases) {
      expect(eclat.getAttribute('src')).toMatch(/assets\/coffre\/eclats\/[^/]+\.png$/u);
    }
  });

  it('rend une case d’objet par objet du campement, placé ou non', async () => {
    await monterEtAttendre();
    ouvrir('tresors');
    expect(document.querySelectorAll('[data-collection="objet"]')).toHaveLength(MONDE.campement.length);
    expect(document.querySelectorAll('[data-collection="objet"][data-obtenue="non"]').length)
      .toBe(MONDE.campement.filter((objet) => objet.placeLe === null).length);
    expect(document.querySelector('[data-piece="fanion-clairiere"]')?.getAttribute('src'))
      .toMatch(/assets\/coffre\/objets\/[^/]+\.png$/u);
  });

  it('nomme les régions en FRANÇAIS lisible, jamais par leur identifiant technique', async () => {
    await monterEtAttendre();
    ouvrir('tresors');
    const texte = document.body.textContent ?? '';
    expect(texte).toContain('La Cité des Histoires');
    expect(texte, 'un identifiant technique est affiché à l’enfant').not.toMatch(/cite-des-histoires|marais-jumeau|foret-muette/u);
  });

  it('dit ce qui est gagné, ce qu’il reste à faire, et y mène', async () => {
    const { retours, ecran } = await monterEtAttendre();
    ouvrir('tresors');
    expect(detail()).toBe('Tu as gagné l’Éclat et le fanion. Regarde au campement !Voir');
    fireEvent.click(document.querySelector('[data-tresor-vers="campement"]')!);
    expect(retours).toHaveLength(1);

    fireEvent.click(document.querySelector('[data-etagere-region="galeries"]')!);
    expect(detail()).toBe('Encore 2 exercices pour gagner ces deux trésors.Y aller');
    fireEvent.click(document.querySelector('[data-etagere-region="volcan"]')!);
    expect(detail()).toBe('Ce chemin s’ouvrira bientôt.Y aller');
    fireEvent.click(document.querySelector('[data-tresor-vers="carte"]')!);
    expect(ecran()).toBe('carte');
  });

  it('AUCUN mot d’échec dans le coffre, gagné ou non (R14)', async () => {
    await monterEtAttendre();
    for (const onglet of ['lettres', 'tresors', 'gobi'] as const) {
      ouvrir(onglet);
      const texte = (document.body.textContent ?? '').toLowerCase();
      for (const interdit of ['verrou', 'bloqué', 'cadenas', 'raté', 'échec', 'perdu']) {
        expect(texte, `« ${interdit} » n’a rien à faire dans un album`).not.toContain(interdit);
      }
      expect(document.querySelectorAll('[data-etat="echec"]')).toHaveLength(0);
    }
  });
});

describe('Gobi : les dix stades, ceux qui viennent en ombre', () => {
  it('montre Gobi aujourd’hui, dit ce qui le fait grandir, et ne nomme pas les suivants', async () => {
    await monterEtAttendre();
    ouvrir('gobi');
    const stades = [...document.querySelectorAll('[data-evolution-stade]')];
    expect(stades).toHaveLength(10);
    expect(stades.filter((stade) => stade.getAttribute('data-stade-acquis') === 'oui')).toHaveLength(5);
    expect(document.querySelector('[data-stade-actuel="oui"]')?.getAttribute('data-evolution-stade')).toBe('crete');
    expect(document.querySelector('.coffre-tiroir h2')?.textContent).toMatch(/^Encore \d+ lettres? et Gobi grandit !$/u);
    for (const futur of stades.filter((stade) => stade.getAttribute('data-stade-acquis') === 'non')) {
      expect(futur.getAttribute('aria-label')).toMatch(/à découvrir$/u);
      expect(futur.textContent).toBe('');
    }
  });
});

describe('l’exigence commune des écrans', () => {
  it('AU MOINS un objet tapable mène ailleurs — essayés un par un', async () => {
    let dernier: Monte | null = null;
    const rapport = await exigerUneSortieQuiRepond(
      'coffre',
      async () => {
        dernier = await monterEtAttendre();
        return { racine: document.body, aQuitte: () => dernier !== null && dernier.retours.length > 0 };
      },
      cleanup
    );
    // Sur l'onglet des lettres, une seule sortie, et c'est bien : un album, pas un menu.
    expect(rapport.repondent).toHaveLength(1);
    expect(rapport.repondent[0]).toContain('data-vers="campement"');
  });

  it('aucune cible tapable ne manque sa déclaration de 64 px (R16), dans les trois onglets', async () => {
    await monterEtAttendre();
    for (const onglet of ['lettres', 'tresors', 'gobi'] as const) {
      ouvrir(onglet);
      const rapport = exigerCibles64('coffre', document.body, HORS_ECRAN);
      expect(rapport.population).toBeGreaterThanOrEqual(4);
    }
  });

  it('le retour appelle son rappel, une fois, sans rien changer d’autre', async () => {
    const { retours } = await monterEtAttendre();
    fireEvent.click(document.querySelector('[data-vers="campement"]')!);
    expect(retours).toHaveLength(1);
  });
});
