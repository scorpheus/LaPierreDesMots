/**
 * LE DASHBOARD PARENT, MONTÉ — `data-ecran="dashboard"`. Lot QA-2, `Docs/audit-qa.md` § 7.
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════
 * CE QUE LE PLAN DEMANDE : « les chiffres affichés viennent de la réponse, pas d'un défaut »
 *
 * C'est la propriété la plus facile à perdre sans que rien ne le dise. Un dashboard qui
 * afficherait des zéros — ou pire, des valeurs de repli plausibles — reste vert partout : le
 * parcours E2E le traverse, axe-core le trouve accessible, la capture visuelle est stable. Et
 * le parent lit des chiffres qui ne parlent pas de son enfant.
 *
 * La méthode est donc la même qu'aux étoiles (M24) : on SERT deux réponses différentes et on
 * exige deux rendus différents. Un défaut constant échoue sur la seconde.
 * ═══════════════════════════════════════════════════════════════════════════════════════════
 *
 * ⚠ CET ÉCRAN EST HORS DU MONDE DE L'ENFANT — il n'emprunte ni le magasin de session, ni les
 * écrans de jeu (son propre en-tête). Il se monte donc SANS `FournisseurJeu` : lui en donner
 * un ici laisserait croire à une dépendance qui n'existe pas, et masquerait le jour où elle
 * apparaîtrait pour de vrai.
 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SuiviParent } from '@pierre/partage/parent';
import type { DashboardParent } from '@client/api/client';
import { AUTEUR, CONTACT, LICENCE, POLICES_CREDITEES } from '@client/credits';

/** Deux réponses NETTEMENT différentes : c'est leur écart qui rend le test capable d'échouer. */
const REPONSE_A: DashboardParent = {
  latences: [
    { jour: '2026-08-28', competence: 'ou', medianeMs: 2400, q1Ms: 1800, q3Ms: 3200, nbMesures: 12 },
    { jour: '2026-08-29', competence: 'ou', medianeMs: 2100, q1Ms: 1600, q3Ms: 2900, nbMesures: 9 }
  ],
  confusions: [
    {
      attendu: 'b',
      rendu: 'd',
      axe: 'gauche-droite',
      nbOccurrences: 7,
      latenceMedianeMs: 3100,
      tendance14j: -0.2,
      competences: ['b-d']
    }
  ],
  couverture: [
    {
      region: 'clairiere',
      pourcentageColorie: 1,
      maitriseMoyenne: 0.4,
      competencesAcquises: 2,
      competencesTotal: 5,
      colorieMaisFragile: true
    },
    {
      region: 'galeries',
      pourcentageColorie: 0.4,
      maitriseMoyenne: 0.4,
      competencesAcquises: 2,
      competencesTotal: 5,
      colorieMaisFragile: false
    }
  ],
  relecture: [
    {
      exercice: 'clairiere-ecole-02',
      chemin: 'contenu/brouillons/clairiere/ecole-02.json',
      statut: 'en-attente',
      deposeeLe: '2026-08-30T09:00:00.000Z',
      traiteeLe: null,
      motif: null
    }
  ],
  confusionsEcartees: 3
} as unknown as DashboardParent;

const REPONSE_B: DashboardParent = {
  latences: [
    { jour: '2026-08-31', competence: 'ch', medianeMs: 900, q1Ms: 700, q3Ms: 1200, nbMesures: 30 }
  ],
  confusions: [],
  couverture: [
    {
      region: 'volcan',
      pourcentageColorie: 0.1,
      maitriseMoyenne: 0.1,
      competencesAcquises: 0,
      competencesTotal: 4,
      colorieMaisFragile: false
    }
  ],
  relecture: [],
  confusionsEcartees: 0
} as unknown as DashboardParent;

const jours = (minutes: readonly (readonly [number, number])[]): SuiviParent['jours'] => minutes.map(([francais, maths], i) => ({
  jour: `2026-12-${String(25 + i)}`, francaisMs: francais * 60_000, mathsMs: maths * 60_000, joue: francais + maths > 0 }));
const SUIVI: SuiviParent = {
  jours: jours([[10, 5], [12, 8], [0, 0], [10, 0], [5, 5], [0, 0], [5, 10]]), mathsSansDuree: false,
  avance: [{ sorte: 'lieu-fini', region: 'galeries', exercices: 22, sansAide: 15 }, { sorte: 'plus-vite', avantMs: 6000, maintenantMs: 4000 },
    { sorte: 'son-acquis', competence: 'gph.digramme.ou' }],
  aRevoir: { competence: 'gph.miroir.gauche-droite', semaine: 6, semaineAvant: 11, noeud: 'clairiere-09', mots: ['bol', 'dos'] },
  mathsARevoir: { chemin: 'marche', rang: 2, erreurs: 4 },
  sons: [{ competence: 'gph.digramme.ou', etat: 'acquis', noeud: 'galeries-02' }, { competence: 'gph.miroir.gauche-droite', etat: 'a-revoir', noeud: 'clairiere-09' },
    { competence: 'comp.image', etat: 'en-cours', noeud: 'clairiere-10' }],
  vitesse: [{ mois: '2026-11', medianeMs: 6000, mesures: 20 }, { mois: '2026-12', medianeMs: 4000, mesures: 30 }],
  motsARevoir: ['demain', 'verre'],
  lieux: [{ region: 'clairiere', termines: 22, total: 22 }, { region: 'galeries', termines: 5, total: 22 }, { region: 'volcan', termines: 0, total: 20 }],
  chemins: [{ chemin: 'marche', finies: 3, etoiles: 7 }, { chemin: 'marche-suite', finies: 1, etoiles: 2 }],
} as SuiviParent;
const SUIVI_VIDE: SuiviParent = { ...SUIVI, jours: jours(Array.from({ length: 7 }, () => [0, 0] as const)), avance: [], aRevoir: null, mathsARevoir: null, sons: [], vitesse: [], motsARevoir: [], chemins: [] };

let suivi: SuiviParent = SUIVI;
let suiviEnErreur = false;
let refuserDepart = false;
const departs: string[] = [];
let reponse: DashboardParent = REPONSE_A;
let dashboardEnErreur = false;
const fermetures: number[] = [];

vi.mock('@client/api/client', async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>();
  return {
    ...original,
    lireSuiviParent: () => (suiviEnErreur ? Promise.reject(new Error('la Pierre ne répond pas')) : Promise.resolve(suivi)),
    lireDashboardParent: () =>
      dashboardEnErreur
        ? Promise.reject(new Error('la Pierre ne répond pas'))
        : Promise.resolve(reponse),
    lireGalerieParent: () =>
      Promise.resolve({ entrees: [], moteursParCompetence: {}, habillagesParMoteur: {} }),
    lireEtatProfilParent: () =>
      Promise.resolve({ profil: 'prf-1', prenom: 'Alma', creeLe: '2026-09-01T08:00:00Z', dernierAccesLe: '2026-12-31T08:00:00Z',
        noeudsTermines: 0, noeudsLivres: 0, etoilesObtenues: 0, etoilesPossibles: 0, nbTentatives: 0, nbFormesGobi: 0, nbCompagnons: 0, nbItemsLeitner: 0,
        regions: [], dernieresTentatives: [], regionsIncoherentes: 0 }),
    fermerZoneParent: () => {
      fermetures.push(1);
    }
  };
});

const { EcranDashboard } = await import('@client/ecrans/EcranDashboard');
const { HORS_ECRAN, exigerCibles64, exigerUneSortieQuiRepond } = await import(
  './exigences-ecrans.js'
);

const sorties: number[] = [];

function monter(): void {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <EcranDashboard
        profil={'prf-1' as never}
        prenom="Alma"
        surSortie={() => sorties.push(1)}
        surGaleriePleinEcran={() => sorties.push(2)}
        surJouer={(noeud) => { departs.push(noeud); return refuserDepart ? Promise.reject(new Error('fermé')) : Promise.resolve(); }}
        surJouerMaths={(chemin) => { departs.push(chemin); return Promise.resolve(); }}
      />
    </QueryClientProvider>
  );
}

const aller = (onglet: string): void => { fireEvent.click(document.querySelector(`[data-onglet-parent="${onglet}"]`)!); };
const page = (): string => document.querySelector('[role="tabpanel"]')?.textContent ?? '';

async function monterEtAttendre(): Promise<void> {
  monter();
  await waitFor(() => { expect(document.querySelector('[data-phrase-semaine]')).not.toBeNull(); });
}

/** Les données complètes, repliées dans « Réglages ». */
async function ouvrirLesDonnees(attendu = '[data-indicateur="latence"]'): Promise<void> {
  monter();
  aller('reglages');
  fireEvent.click(document.querySelector('[data-repli="donnees"] > summary')!);
  await waitFor(() => { expect(document.querySelector(attendu)).not.toBeNull(); });
}

beforeEach(() => {
  reponse = REPONSE_A;
  suivi = SUIVI;
  suiviEnErreur = false;
  refuserDepart = false;
  departs.length = 0;
  dashboardEnErreur = false;
  sorties.length = 0;
  fermetures.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('', { status: 404 })))
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('crédits et licence (T92)', () => {
  it('nomme l’auteur, la licence et chaque police, même quand le tableau ne répond pas', async () => {
    dashboardEnErreur = true;
    monter();
    aller('reglages');
    fireEvent.click(document.querySelector('[data-repli="credits"] > summary')!);
    const credits = document.querySelector('[data-credits]');
    expect(credits?.textContent).toContain(AUTEUR);
    expect(credits?.textContent).toContain('usage commercial');
    for (const { famille } of POLICES_CREDITEES) expect(credits?.textContent).toContain(famille);
    const liens = [...(credits?.querySelectorAll('a') ?? [])];
    expect(liens.map((lien) => lien.href)).toEqual([LICENCE.adresse, CONTACT]);
    for (const lien of liens) expect(lien.rel).toContain('noopener');
  });
});

describe('la semaine : combien de temps, ce qui avance, ce qu’on revoit', () => {
  it('compte les minutes et les jours servis, et les chiffres changent avec la réponse', async () => {
    await monterEtAttendre();
    expect(document.querySelector('[data-phrase-semaine]')?.textContent).toBe('Ces 7 derniers jours, Alma a joué 1 h 10, sur 5 jours.');
    expect(page()).toContain('Français 42 min');
    expect(page()).toContain('Maths 28 min');
    expect([...document.querySelectorAll('[data-jour]')].map((j) => j.textContent)).toEqual(['15 minven.', '20 minsam.', 'dim.', '10 minlun.', '10 minmar.', 'mer.', '15 minjeu.']);
    cleanup();
    suivi = SUIVI_VIDE;
    await monterEtAttendre();
    expect(document.querySelector('[data-phrase-semaine]')?.textContent).toBe('Alma n’a pas joué ces 7 derniers jours.');
    expect(document.querySelector('[data-a-revoir="rien"]')).not.toBeNull();
  });

  it('des maths jouées avant la mesure du temps se disent, elles ne deviennent pas zéro', async () => {
    suivi = { ...SUIVI, jours: SUIVI.jours.map((j, i) => ({ ...j, francaisMs: 0, mathsMs: 0, joue: i === 2 })), mathsSansDuree: true };
    await monterEtAttendre();
    expect(document.querySelector('[data-phrase-semaine]')?.textContent).toBe('Ces 7 derniers jours, Alma a joué sur 1 jour.');
    expect(page()).toContain('Le temps des maths se compte depuis la dernière version du jeu');
  });

  it('dit trois progrès, puis une seule chose à revoir avec son idée et son exercice', async () => {
    await monterEtAttendre();
    expect(page()).toContain('Les Galeries : c’est fini.22 exercices, dont 15 sans aide.');
    expect(page()).toContain('4 secondes pour retrouver un mot, contre 6 avant.');
    expect(page()).toContain('Ou : c’est acquis.');
    const aide = document.querySelector('[data-a-revoir]')!;
    expect(aide.textContent).toContain('À revoir ensemble : b et d');
    expect(aide.textContent).toContain('6 erreurs ces 7 derniers jours, 11 la semaine d’avant. Ça diminue.');
    expect(aide.textContent).toContain('Alma dit le son');
    expect([...aide.querySelectorAll('li')].map((mot) => mot.textContent)).toEqual(['bol', 'dos']);
    fireEvent.click(aide.querySelector('[data-jouer-noeud]')!);
    expect(departs).toEqual(['clairiere-09']);
  });

  it('sans rien à revoir en français, propose les maths, avec leur explication', async () => {
    suivi = { ...SUIVI, aRevoir: null };
    await monterEtAttendre();
    const aide = document.querySelector('[data-maths-a-revoir="marche"]')!;
    expect(aide.textContent).toContain('4 erreurs la dernière fois, à l’étape 3 du chemin « Le marché ».');
    fireEvent.click(aide.querySelector('[data-jouer-chemin]')!);
    expect(departs).toEqual(['marche']);
    fireEvent.click(aide.querySelector('[data-expliquer]')!);
    expect(document.querySelector('.explication')).not.toBeNull();
  });

  it('un exercice qui ne s’ouvre pas le dit, et la page reste là', async () => {
    refuserDepart = true;
    await monterEtAttendre();
    fireEvent.click(document.querySelector('[data-jouer-noeud]')!);
    await waitFor(() => { expect(document.querySelector('[role="alert"]')?.textContent).toContain('L’exercice ne s’ouvre pas'); });
    expect(document.querySelector('[data-phrase-semaine]')).not.toBeNull();
  });

  it('des données absentes se disent, sans un seul chiffre inventé', async () => {
    suiviEnErreur = true;
    monter();
    await waitFor(() => { expect(page()).toContain('Les données n’arrivent pas'); });
    expect(document.querySelector('[data-jour]')).toBeNull();
    suiviEnErreur = false;
    fireEvent.click(document.querySelector('[role="tabpanel"] button')!);
    await waitFor(() => { expect(document.querySelector('[data-phrase-semaine]')).not.toBeNull(); });
  });
});

describe('le français et les maths', () => {
  it('range les sons, ceux à revoir d’abord, et ne propose rien pour un son acquis', async () => {
    await monterEtAttendre();
    aller('francais');
    expect([...document.querySelectorAll('[data-son]')].map((l) => [l.getAttribute('data-son'), l.getAttribute('data-etat-son'), l.querySelector('button') !== null]))
      .toEqual([['gph.miroir.gauche-droite', 'a-revoir', true], ['gph.digramme.ou', 'acquis', false], ['comp.image', 'en-cours', true]]);
    expect(page()).toContain('Un mot retrouvé en 4 secondes');
    expect(document.querySelector('.pp-courbe')?.getAttribute('aria-label')).toBe('Temps pour retrouver un mot : nov. 6 secondes, déc. 4 secondes');
    expect(document.querySelector('[data-mots-a-revoir="2"]')).not.toBeNull();
  });

  it('compte un chemin de maths avec sa suite, et l’explique', async () => {
    await monterEtAttendre();
    aller('maths');
    expect(document.querySelectorAll('[data-chemin-parent]')).toHaveLength(9);
    expect(document.querySelector('[data-chemin-parent="marche"]')?.textContent).toContain('4 sur 12');
    expect(document.querySelector('[data-chemin-parent="formes"]')?.textContent).toContain('0 sur 6');
    fireEvent.click(document.querySelector('[data-chemin-parent="marche"] [data-expliquer]')!);
    expect(document.querySelector('.explication')).not.toBeNull();
  });

  it('ne donne de genre à l’enfant dans aucun onglet', async () => {
    await monterEtAttendre();
    for (const onglet of ['semaine', 'francais', 'maths', 'essayer', 'reglages']) {
      aller(onglet);
      expect(page(), onglet).not.toMatch(/Alma[^.]*\b(?:il|elle|son|sa) (?:a|est|joue|lit)\b|\bqu’(?:il|elle) a joué/u);
    }
  });
});

describe('les données complètes viennent de la RÉPONSE, jamais d’un défaut', () => {
  it('rend un point de latence par jour servi — et le compte change avec la réponse', async () => {
    await ouvrirLesDonnees();
    const premiers = document.querySelectorAll('[data-point-latence]').length;
    cleanup();

    reponse = REPONSE_B;
    await ouvrirLesDonnees();
    const seconds = document.querySelectorAll('[data-point-latence]').length;

    console.log(`[QA-2 · dashboard] points de latence : réponse A → ${String(premiers)}, ` +
      `réponse B → ${String(seconds)}`);
    expect(premiers).toBe(REPONSE_A.latences.length);
    expect(seconds).toBe(REPONSE_B.latences.length);
    expect(premiers, 'le nombre de points ne bouge pas : chiffre en dur ?').not.toBe(seconds);
  });

  it('rend une ligne de couverture par région servie, et nomme celle qui est fragile', async () => {
    await ouvrirLesDonnees();
    const regions = [...document.querySelectorAll('[data-couverture-region]')].map((ligne) =>
      ligne.getAttribute('data-couverture-region')
    );
    expect(regions).toEqual(['clairiere', 'galeries']);
    // `colorieMaisFragile` est LE drapeau utile de cette carte : colorié à 100 %, maîtrisé à
    // 40 %. Le perdre rendrait la carte flatteuse et inutile.
    expect(document.querySelector('[data-couverture-fragile="oui"]')).not.toBeNull();
  });

  it('rend les confusions servies, avec leur axe — et rien quand il n’y en a pas', async () => {
    await ouvrirLesDonnees();
    expect(document.querySelectorAll('[data-confusion-axe]')).toHaveLength(1);
    expect(document.querySelector('[data-confusion-axe]')?.getAttribute('data-confusion-axe'))
      .toBe('gauche-droite');
    expect(
      document.querySelector('[data-confusions-ecartees]')?.getAttribute('data-confusions-ecartees')
    ).toBe('3');
    cleanup();

    reponse = REPONSE_B;
    await ouvrirLesDonnees();
    expect(document.querySelectorAll('[data-confusion-axe]')).toHaveLength(0);
  });

  it('rend la file de relecture servie, exercice par exercice', async () => {
    await ouvrirLesDonnees();
    const entrees = [...document.querySelectorAll('[data-relecture]')].map((ligne) =>
      ligne.getAttribute('data-relecture')
    );
    expect(entrees).toContain('clairiere-ecole-02');
  });

  it('quand la réponse n’arrive pas, il le DIT et propose de réessayer — jamais un zéro', async () => {
    dashboardEnErreur = true;
    await ouvrirLesDonnees('.parent-notice');
    await waitFor(() => {
      expect(document.body.textContent).toContain('Les données n’arrivent pas');
    });
    // Le pire défaut serait d'afficher une courbe vide comme si elle disait quelque chose.
    expect(document.querySelectorAll('[data-point-latence]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-etat="echec"]')).toHaveLength(0);
  });
});

describe('les cinq onglets, et la porte qui referme la zone parent', () => {
  it('déclare cinq onglets nommés, un seul sélectionné', async () => {
    await monterEtAttendre();
    expect([...document.querySelectorAll('[data-onglet-parent]')].map((o) => o.getAttribute('data-onglet-parent')))
      .toEqual(['semaine', 'francais', 'maths', 'essayer', 'reglages']);
    expect(document.querySelectorAll('[data-onglet-actif="oui"]')).toHaveLength(1);
    expect(document.querySelector('[role="tablist"]')).not.toBeNull();
  });

  it('changer d’onglet change le panneau, et un seul panneau vit à la fois', async () => {
    await monterEtAttendre();
    expect(document.querySelector('#panneau-semaine')).not.toBeNull();
    aller('reglages');
    expect(document.querySelector('#panneau-semaine')).toBeNull();
    expect(document.querySelector('#panneau-reglages')).not.toBeNull();
    expect(document.querySelectorAll('[role="tabpanel"]')).toHaveLength(1);
  });

  it('fermer la page RETIRE le jeton avant de rendre la main', async () => {
    await monterEtAttendre();
    fireEvent.click(document.querySelector('[data-fermer-parent]')!);
    // Sans `fermerZoneParent`, la zone parent resterait ouverte derrière l'écran fermé.
    expect(fermetures).toHaveLength(1);
    expect(sorties).toEqual([1]);
  });
});

describe('l’exigence commune des dix écrans', () => {
  it('AU MOINS un objet tapable mène ailleurs — essayés un par un', async () => {
    const rapport = await exigerUneSortieQuiRepond(
      'dashboard',
      async () => {
        await monterEtAttendre();
        return {
          racine: document.body,
          aQuitte: () => sorties.length > 0
        };
      },
      () => {
        sorties.length = 0;
        fermetures.length = 0;
        cleanup();
      }
    );
    expect(rapport.repondent.length).toBeGreaterThanOrEqual(1);
  });

  it('aucune cible tapable ne manque sa déclaration de 64 px (R16)', async () => {
    await monterEtAttendre();
    const rapport = exigerCibles64('dashboard', document.body, HORS_ECRAN);
    expect(rapport.population).toBeGreaterThanOrEqual(4);
  });
});
