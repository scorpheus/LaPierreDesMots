/**
 * LA CARTE DU MONDE, MONTÉE — `data-ecran="carte"`. Lot QA-2, `Docs/audit-qa.md` § 7.
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════
 * LA MUTATION QUE CE FICHIER DOIT ATTRAPER — M23
 *
 *   « la pastille d'une région ouverte porte `role="button"` et un diamètre ≥ 64 unités »
 *
 * Et son jumeau, qui est le vrai défaut réparé à l'intégration de la campagne N et que rien ne
 * gardait au niveau du composant : **une prise n'existe que si elle répond.** Les six pastilles
 * portaient `role="button"` et `tabIndex={0}` alors que quatre d'entre elles sont inertes — un
 * lecteur d'écran annonçait « bouton » sur quatre décors, et la tabulation s'y arrêtait pour
 * rien. `EcranCarte.tsx` porte l'encadré ; ce fichier porte le test.
 *
 * Les deux propriétés sont donc gardées ENSEMBLE, et c'est le point : une région ouverte est
 * un bouton, une région voilée est un dessin. Un mutant qui rendrait les six pareilles échoue,
 * quel que soit le sens dans lequel il se trompe.
 * ═══════════════════════════════════════════════════════════════════════════════════════════
 *
 * Le monde vient de `donnees-ecrans.ts` — deux régions ouvertes dont une terminée, quatre voilées.
 *
 * T70 (23 déc. 2026) : la page d'un lieu a disparu. La carte montre la fiche du lieu choisi, et un
 * seul appui sur « Jouer » fait jouer. Ce que ce fichier protégeait reste protégé : les six lieux, la
 * reprise, les lieux acquis rejouables, l'ami choisi, l'annulation, le vide restant.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mondeDeTest, profilDeTest } from './donnees-ecrans.js';

const paquetsDemandes: string[] = [];
const demandesDeSortie: { region: string; compagnon: string | null }[] = [];
let compositionEchoue = false;
let paquetRejete = false;
let mondeRejete = false;
let paquetDiffere: { readonly promesse: Promise<unknown>; readonly resoudre: (paquet: unknown) => void } | null = null;

/** Le monde servi par le bouchon. Une variable, pour qu'un cas puisse en poser un autre. */
let mondeServi: ReturnType<typeof mondeDeTest> = mondeDeTest();
let progressionServie: Array<{ noeud: string; etoiles: number }> = [];

/**
 * L'exercice et l'habillage RÉELS de la Clairière, lus sur disque.
 *
 * ⚠ Une maquette ne suffisait pas, et la mesure l'a dit : avec `contenu: {}`, `entrer()` va
 * jusqu'à `demarrerNoeud`, qui appelle le vrai `moteurColorie.creerEtat` et lève
 * `Cannot read properties of undefined (reading 'map')` — trois rejets non gérés dans le
 * rapport pour une suite pourtant verte. Un bouchon qui ment sur la FORME de ce qu'il rend
 * fait passer le test et casse le programme.
 */
function lireContenu<T>(chemin: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), chemin), 'utf8')) as T;
}

vi.mock('@client/api/client', async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>();
  return {
    ...original,
    lireMonde: () => (mondeRejete ? Promise.reject(new Error('Monde indisponible.')) : Promise.resolve(mondeServi)),
    composerSortie: (_profil: unknown, demande: { region: string; compagnon: string | null }) => {
      demandesDeSortie.push(demande);
      if (compositionEchoue) {
        return Promise.reject(new Error('Le contenu ne permet pas de composer cette sortie.'));
      }
      return Promise.resolve({
        profil: 'prf-1',
        region: demande.region,
        compagnon: demande.compagnon,
        etapes: [{
          rang: 1,
          role: 'echauffement',
          noeud: `${demande.region}-01`,
          habillage: 'clairiere.h01',
          competences: ['gph.a'],
          revisions: []
        }],
        composeeLe: '2026-09-01T08:00:00.000Z'
      });
    },
    lireProgression: () => Promise.resolve(progressionServie),
    lirePaquetNoeud: (id: unknown) => {
      paquetsDemandes.push(String(id));
      if (paquetRejete) return Promise.reject(new Error('Paquet indisponible.'));
      const paquet = {
        noeud: lireContenu('contenu/noeuds/clairiere-01.json'),
        exercice: lireContenu('contenu/exercices/clairiere/ecole-01.json'),
        habillage: lireContenu('contenu/habillages/clairiere/ecole.habillage.json')
      };
      return paquetDiffere?.promesse ?? Promise.resolve(paquet);
    }
  };
});

const { EcranCarte } = await import('@client/ecrans/EcranCarte');
const { eclatsNouveaux, memoireDeCarte } = await import('@client/monde/carte/memoire-carte');
const { creerMagasin } = await import('@client/etat/magasin');
const { FournisseurJeu } = await import('@client/etat/services');
const { creerHaptiqueMuette } = await import('@client/gamefeel/haptique-navigateur');
const { creerRetourSensoriel } = await import('@client/gamefeel/retour');
const { RACINE_DEPOT, servicesDeTest } = await import('../configuration/preparation.js');
const { HORS_ECRAN, exigerCibles64, exigerUneSortieQuiRepond } = await import(
  './exigences-ecrans.js'
);

type Magasin = ReturnType<typeof creerMagasin>;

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

/** Le décor réel, servi depuis le dépôt. Tout appel sortant est refusé. */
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
        headers: { 'content-type': 'image/svg+xml' }
      });
    })
  );
}

interface Monte {
  readonly magasin: Magasin;
  readonly campement: number[];
  readonly ouverture: number[];
}

function monter(preparer?: (magasin: Magasin) => void): Monte {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const jeu = services();
  const magasin = creerMagasin(jeu);
  preparer?.(magasin);
  magasin.setState({ ecran: 'carte', profil: profilDeTest() } as never);
  const campement: number[] = [];
  const ouverture: number[] = [];
  render(
    <QueryClientProvider client={client}>
      <FournisseurJeu valeur={{ services: jeu, magasin }}>
        <EcranCarte
          surAllerCampement={() => campement.push(1)}
          surVoirOuverture={() => ouverture.push(1)}
        />
      </FournisseurJeu>
    </QueryClientProvider>
  );
  return { magasin, campement, ouverture };
}

/**
 * On attend un ÉTAT, jamais une durée : la fiche d'un lieu n'existe qu'une fois le monde arrivé, et
 * « Jouer » ne s'allume qu'une fois la progression connue.
 */
async function monterEtAttendre(preparer?: (magasin: Magasin) => void): Promise<Monte> {
  const monte = monter(preparer);
  await waitFor(() => {
    expect(document.querySelector('[data-vue-region]')).not.toBeNull();
    expect(document.querySelector('[data-vue-region] .carte-bt--or:not([disabled])')).not.toBeNull();
  });
  return monte;
}

/** Le bouton d'un lieu sur la carte. */
function prise(region: string): Element | null {
  return document.querySelector(`[data-region="${region}"] button`);
}

/** Choisir un lieu : sa fiche s'affiche sous la carte. */
function choisirLieu(region: string): Element {
  fireEvent.click(prise(region)!);
  const fiche = document.querySelector(`[data-vue-region="${region}"]`);
  expect(fiche, `le lieu ${region} doit montrer sa fiche`).not.toBeNull();
  return fiche!;
}

/** Un seul appui : « Jouer » sur la fiche. Un lieu déjà fini le propose dans la feuille « Rejouer ». */
function jouer(region: string): void {
  const fiche = choisirLieu(region);
  const rejouer = fiche.querySelector('[data-rejouer]');
  if (rejouer !== null) fireEvent.click(rejouer);
  const depart = fiche.querySelector(`[data-depart="${region}"]`);
  expect(depart, `la fiche de ${region} doit porter son départ réel`).not.toBeNull();
  fireEvent.click(depart!);
}

/** « Qui vient avec toi ? » : on ouvre le choix, on touche, on ferme. */
function choisirAmi(code: string): void {
  fireEvent.click(document.querySelector('[data-ouvrir-compagnon]')!);
  fireEvent.click(document.querySelector(`[data-choisir-compagnon="${code}"]`)!);
  fireEvent.click(document.querySelector('[data-choix-compagnon] [data-fermer-panneau]')!);
}

beforeEach(() => {
  globalThis.localStorage.clear();
  paquetsDemandes.length = 0;
  demandesDeSortie.length = 0;
  compositionEchoue = false;
  paquetRejete = false;
  mondeRejete = false;
  paquetDiffere = null;
  mondeServi = mondeDeTest();
  progressionServie = [];
  installerFetchLocal();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Le monde de test, retouché région par région. */
function mondeAvec(changer: (region: ReturnType<typeof mondeDeTest>['carte']['regions'][number]) => object): ReturnType<typeof mondeDeTest> {
  const monde = mondeDeTest();
  return { ...monde, carte: { ...monde.carte, regions: monde.carte.regions.map((region) => ({ ...region, ...changer(region) })) } } as never;
}
const ECLAT = '2026-09-01T08:00:00.000Z';
const mondeFini = (): ReturnType<typeof mondeDeTest> => mondeAvec(() => ({ ouverte: true, pourcentageColorie: 1, eclatObtenuLe: ECLAT }));

describe('une prise n’existe que si elle répond (M23)', () => {
  it('sert la carte peinte, masquée au lecteur d’écran, et ses six lieux sont des boutons nommés', async () => {
    await monterEtAttendre();
    const peinture = document.querySelector('[data-decor="carte"]');
    expect(peinture?.getAttribute('aria-hidden')).toBe('true');
    expect((peinture as HTMLElement).style.getPropertyValue('--image-monde')).toContain('assets/decors/monde-couleurs.webp');
    for (const region of mondeServi.carte.regions) {
      expect(prise(String(region.region))?.getAttribute('aria-label')).toBeTruthy();
    }
  });

  it('rend les SIX régions, ouvertes comme voilées — aucune n’est cachée', async () => {
    await monterEtAttendre();
    // Le nombre vient du MONDE SERVI, pas d'un 6 écrit en dur : la carte rend tout ce qu'on lui donne.
    expect(document.querySelectorAll('[data-region]').length, 'une région servie ne trouve pas sa place sur la carte').toBe(
      mondeServi.carte.regions.length
    );
    expect(mondeServi.carte.regions.length, 'le monde de test a perdu ses régions').toBe(6);
  });

  it('sans le monde, dit qu’il arrive ; refusé, propose de réessayer', async () => {
    mondeRejete = true;
    monter();
    expect(document.querySelector('[data-fiche-en-attente]')?.textContent).toContain('On déplie la carte');
    await waitFor(() => expect(document.querySelector('[data-fiche-en-attente]')?.textContent).toContain('On réessaie'));
    expect(document.querySelector('[data-vers="campement"]')).not.toBeNull();
    mondeRejete = false;
    fireEvent.click(document.querySelector('[data-fiche-en-attente] button')!);
    await waitFor(() => expect(document.querySelector('[data-vue-region="galeries"]')).not.toBeNull());
  });

  it('UN SEUL APPUI : « Jouer » fait jouer, dans le lieu qu’il faut finir', async () => {
    const { magasin } = await monterEtAttendre();
    expect(document.querySelector('[data-vue-region]')?.getAttribute('data-vue-region')).toBe('galeries');
    fireEvent.click(document.querySelector('[data-depart="galeries"]')!);
    await waitFor(() => expect(magasin.getState().ecran).toBe('noeud'));
    expect(paquetsDemandes).toEqual(['galeries-01']);
    // Sans choix de l'enfant, le premier ami de la bande vient avec lui.
    expect(demandesDeSortie).toEqual([{ region: 'galeries', compagnon: 'filou' }]);
  });

  it('la région TERMINÉE rejoue ses exercices réussis, même si une autre région est conseillée', async () => {
    progressionServie = [
      { noeud: 'clairiere-01', etoiles: 3 },
      { noeud: 'clairiere-02', etoiles: 2 }
    ];
    await monterEtAttendre();
    expect(document.querySelector('[data-region="clairiere"]')?.getAttribute('data-region-etat')).toBe('terminee');
    const fiche = choisirLieu('clairiere');
    expect(fiche.textContent).toContain('Rejoue pour gagner des étoiles');
    fireEvent.click(fiche.querySelector('[data-rejouer]')!);
    const lieux = fiche.querySelectorAll('[data-revisiter]');
    expect([...lieux].map((lieu) => lieu.getAttribute('data-etoiles'))).toEqual(['3', '2']);
    expect(fiche.querySelector('[data-ameliorer]')).not.toBeNull();
    fireEvent.click(lieux[1]!);
    await waitFor(() => expect(paquetsDemandes).toContain('clairiere-02'));
  });

  it('« Mes étoiles » montre les exercices d’un lieu commencé, le prochain compris', async () => {
    progressionServie = [{ noeud: 'galeries-01', etoiles: 1 }];
    await monterEtAttendre();
    const fiche = choisirLieu('galeries');
    fireEvent.click(fiche.querySelector('[data-mes-etoiles]')!);
    expect([...fiche.querySelectorAll('[data-lieu]')].map((lieu) => lieu.getAttribute('data-etat-lieu'))).toEqual(['acquis', 'conseille', 'a-decouvrir']);
    fireEvent.click(fiche.querySelector('[data-fermer-panneau]')!);
    expect(fiche.querySelector('[data-pierres-du-lieu]')).toBeNull();
  });

  it('la région VOILÉE se regarde sans départ, et mène au lieu à finir d’abord', async () => {
    await monterEtAttendre();
    for (const region of ['marais-jumeau', 'foret-muette', 'volcan', 'cite-des-histoires']) {
      const fiche = choisirLieu(region);
      expect(fiche.querySelector('[data-depart]')).toBeNull();
      expect(fiche.querySelector('[data-revisiter]')).toBeNull();
      expect(fiche.querySelector('[data-region-bientot]')?.textContent).toBe('Bientôt\u00A0! Finis d’abord les Galeries.');
    }
    fireEvent.click(document.querySelector('[data-y-aller]')!);
    expect(document.querySelector('[data-vue-region]')?.getAttribute('data-vue-region')).toBe('galeries');
  });

  it('l’ami se choisit à côté de « Jouer », et le dernier choisi reste choisi', async () => {
    await monterEtAttendre();
    choisirAmi('gobi');
    expect(demandesDeSortie, 'choisir un ami ne fait pas partir').toEqual([]);
    cleanup();
    await monterEtAttendre();
    fireEvent.click(document.querySelector('[data-ouvrir-compagnon]')!);
    const choix = document.querySelector('[data-choix-compagnon]');
    expect(choix?.querySelector('[role="dialog"]')?.textContent).toContain('Qui vient avec toi');
    expect(choix?.querySelector('[data-choisir-compagnon="gobi"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(choix?.querySelector('[data-choisir-compagnon="filou"]')?.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(choix!.querySelector('[data-fermer-panneau]')!);
    jouer('galeries');
    await waitFor(() => expect(demandesDeSortie).toEqual([{ region: 'galeries', compagnon: null }]));
  });

  it('T45 — le départ suit la progression chargée, jamais celle du premier affichage', async () => {
    // Le plan servi propose galeries-01, déjà réussi : la sortie doit prendre un exercice neuf.
    progressionServie = [{ noeud: 'galeries-01', etoiles: 3 }];
    const neufs = mondeServi.carte.regions.find((region) => String(region.region) === 'galeries')!
      .noeuds.map(String).filter((noeud) => noeud !== 'galeries-01');
    expect(neufs.length).toBeGreaterThan(0);
    monter();
    // T70 : un seul appui suffit pour partir, donc « Jouer » attend que la progression soit connue.
    await waitFor(() => expect(document.querySelector('[data-depart="galeries"]')).not.toBeNull());
    await waitFor(() => expect(document.querySelector('[data-depart="galeries"]')?.hasAttribute('disabled')).toBe(false));
    expect(document.querySelector('[data-depart="galeries"]')?.getAttribute('data-etape')).toBe('2/3');
    jouer('galeries');
    await waitFor(() => {
      expect(paquetsDemandes.length).toBeGreaterThan(0);
    });
    expect(paquetsDemandes[0]).toBe(neufs[0]);
    expect(paquetsDemandes).not.toContain('galeries-01');
  });

  it('un rejet final garde la carte vivante et propose de réessayer', async () => {
    compositionEchoue = true;
    paquetRejete = true;
    const { magasin } = await monterEtAttendre();
    const demarrages: unknown[] = [];
    magasin.setState({ demarrerNoeud: (paquet: unknown) => demarrages.push(paquet) } as never);
    jouer('galeries');

    await waitFor(() => expect(document.querySelector('[data-depart-refuse="oui"]')).not.toBeNull());
    const refus = document.querySelector('[data-depart-refuse="oui"]')!;
    expect(refus.textContent).toContain('La Pierre n’a pas répondu.');
    expect(refus.textContent).toContain('On réessaie');
    expect(demarrages).toEqual([]);
    expect(magasin.getState().ecran).toBe('carte');
    paquetRejete = false;
    fireEvent.click([...refus.querySelectorAll('button')].find((bouton) => bouton.textContent === 'Réessayer')!);
    await waitFor(() => expect(demarrages).toHaveLength(1));
    expect(document.querySelector('[data-depart-refuse="oui"]')).toBeNull();
  });

  it('une réponse tardive après le retour au campement ne démarre aucun exercice', async () => {
    let resoudre: ((paquet: unknown) => void) | null = null;
    paquetDiffere = {
      promesse: new Promise<unknown>((resolve) => { resoudre = resolve; }),
      resoudre: (paquet) => resoudre?.(paquet),
    };
    const { magasin, campement } = await monterEtAttendre();
    const demarrages: unknown[] = [];
    magasin.setState({ demarrerNoeud: (paquet: unknown) => demarrages.push(paquet) } as never);
    jouer('galeries');
    await waitFor(() => expect(document.querySelector('[data-depart="galeries"]')?.hasAttribute('disabled')).toBe(true));
    expect(document.querySelector('[data-depart-en-cours]')?.textContent).toContain('On prépare les sacs');

    fireEvent.click(document.querySelector('[data-vers="campement"]')!);
    paquetDiffere.resoudre({
      noeud: lireContenu('contenu/noeuds/clairiere-01.json'),
      exercice: lireContenu('contenu/exercices/clairiere/ecole-01.json'),
      habillage: lireContenu('contenu/habillages/clairiere/ecole.habillage.json'),
    });

    await waitFor(() => expect(campement).toHaveLength(1));
    expect(demarrages).toEqual([]);
    expect(magasin.getState().ecran).toBe('carte');
  });

  it.each([
    { compagnon: null, libelle: 'Gobi' },
    { compagnon: 'filou', libelle: 'Filou' }
  ] as const)(
    'le repli de composition conserve $libelle jusqu’au nœud isolé',
    async ({ compagnon }) => {
      compositionEchoue = true;
      // T45 : tant qu'il reste un exercice neuf, le repli en fait une sortie. Le nœud isolé ne sert
      // donc plus que dans une région déjà toute réussie.
      progressionServie = mondeServi.carte.regions.find((region) => String(region.region) === 'galeries')!
        .noeuds.map((noeud) => ({ noeud: String(noeud), etoiles: 3 }));
      const { magasin } = await monterEtAttendre();
      choisirAmi(compagnon ?? 'gobi');
      jouer('galeries');

      await waitFor(() => {
        expect(magasin.getState().ecran).toBe('noeud');
      });
      const sortie = magasin.getState().sortie;
      expect(sortie?.compagnon).toBe(compagnon);
      expect(sortie?.etapes).toHaveLength(1);
      expect(sortie?.etapes[0]).toMatchObject({
        rang: 1,
        role: 'synthese',
        noeud: 'clairiere-01',
        habillage: 'clairiere.ecole'
      });
      expect(sortie?.etapes[0]?.competences).toEqual([
        'comp.consigne.simple',
        'comp.consigne.multiple',
        'lex.couleur'
      ]);
      expect(demandesDeSortie).toEqual([{ region: 'galeries', compagnon }]);
    }
  );

  it('taper une région voilée ne demande RIEN, et n’affiche aucun reproche', async () => {
    await monterEtAttendre();
    choisirLieu('volcan');
    expect(paquetsDemandes).toEqual([]);
    expect(document.querySelectorAll('[data-etat="echec"]')).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/verrouill|interdit|pas le droit/iu);
  });
});

describe('la carte montre le VIDE restant (D25, point 3)', () => {
  it('un monde sans couleur est un dessin gris, sans aucun morceau rallumé', async () => {
    mondeServi = mondeAvec(() => ({ pourcentageColorie: 0, eclatObtenuLe: null }));
    await monterEtAttendre();
    expect(document.querySelector('[data-carte-grisaille="totale"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-revelation-region]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-pose="oui"]')).toHaveLength(0);
  });

  it('la couleur ne revient que dans les régions progressées, un lieu fini en entier', async () => {
    await monterEtAttendre();
    const tache = (region: string): HTMLElement | null => document.querySelector(`[data-revelation-region="${region}"]`);
    expect(tache('clairiere')?.getAttribute('data-revelation-pourcentage')).toBe('1.00');
    expect(tache('galeries')?.getAttribute('data-revelation-pourcentage')).toBe('0.40');
    expect(document.querySelectorAll('[data-revelation-region]')).toHaveLength(2);
    expect(Number(tache('clairiere')?.style.getPropertyValue('--p'))).toBe(1);
    expect(Number(tache('galeries')?.style.getPropertyValue('--p'))).toBeGreaterThan(0);
    expect(Number(tache('galeries')?.style.getPropertyValue('--p'))).toBeLessThan(1);
    // Les ancres sont celles du dessin peint : un rond déplacé ne désignerait plus son lieu.
    const ancre = (region: string): string | null => document.querySelector(`[data-region="${region}"]`)!.getAttribute('data-ancre-raster');
    expect([ancre('clairiere'), ancre('galeries'), ancre('marais-jumeau')]).toEqual(['600,572', '1030,552', '1040,344']);
  });

  it('l’état de chaque région suit le monde servi, il n’est pas peint en dur', async () => {
    await monterEtAttendre();
    const etats = new Map(
      [...document.querySelectorAll('[data-region]')].map((groupe) => [
        groupe.getAttribute('data-region'),
        groupe.getAttribute('data-region-etat')
      ])
    );
    expect(etats.get('clairiere')).toBe('terminee');
    expect(etats.get('galeries')).toBe('ouverte');
    expect(etats.get('volcan')).toBe('voilee');
    // T68 : seul un rond ouvert appelle le doigt ; une région fermée dit « Bientôt », sans compteur.
    const dans = (region: string, prise: string): Element | null => document.querySelector(`[data-region="${region}"] ${prise}`);
    expect(dans('galeries', '[data-sceau-jouer]')).not.toBeNull();
    expect(dans('galeries', '[data-region-bientot]')).toBeNull();
    expect(dans('volcan', '[data-sceau-jouer]')).toBeNull();
    expect(dans('volcan', '[data-region-bientot]')?.textContent).toBe('Bientôt');
    // Trois valeurs distinctes : un rendu unique pour les six serait M23 sous sa forme large.
    expect(new Set(etats.values()).size).toBe(3);
  });

  it('la fiche dit ce qui RESTE à faire, pas ce qui est acquis', async () => {
    progressionServie = [{ noeud: 'galeries-01', etoiles: 3 }];
    await monterEtAttendre();
    await waitFor(() => expect(choisirLieu('galeries').querySelector('[data-reste-a-faire]')?.getAttribute('data-reste-a-faire')).toBe('2'));
    expect(choisirLieu('galeries').textContent).toContain('Encore 2 exercices pour finir de colorier.');
    expect(choisirLieu('clairiere').querySelector('[data-reste-a-faire]')?.getAttribute('data-reste-a-faire')).toBe('0');
  });

  it('un lieu jamais commencé invite à lire, sans compteur', async () => {
    mondeServi = mondeAvec((region) => (String(region.region) === 'galeries' ? { pourcentageColorie: 0 } : {}));
    await monterEtAttendre();
    expect(choisirLieu('galeries').querySelector('[data-reste-a-faire]')?.textContent).toBe('Lis, et les couleurs reviennent.');
  });

  it('un départ n’est proposé QUE s’il mène quelque part (D48)', async () => {
    await monterEtAttendre();
    // Un seul lieu à la fois porte un départ : celui dont on voit la fiche, s'il est ouvert.
    const departs = [...document.querySelectorAll('[data-depart]')].map((bouton) => bouton.getAttribute('data-depart'));
    expect(departs).toEqual(['galeries']);
    expect(document.querySelector('[data-depart="galeries"]')?.getAttribute('data-etape')).toBe('1/3');
  });

  it('T59 — une région finie avant l’ajout d’exercices montre ceux qui restent, et les fait jouer', async () => {
    mondeServi = mondeAvec((region) => (String(region.region) === 'galeries' ? { pourcentageColorie: 1 } : {}));
    progressionServie = [{ noeud: 'galeries-01', etoiles: 3 }];
    await monterEtAttendre();
    const fiche = choisirLieu('galeries');
    expect(fiche.querySelector('[data-reste-a-faire]')?.textContent).toBe('Il reste 2 exercices à découvrir.');
    expect(fiche.querySelector('[data-depart="galeries"]')).not.toBeNull();
  });

  /**
   * LE FILET DE R14 : quand TOUT est fini, la carte reste vivante. Sans lui, un enfant qui a terminé
   * le jeu trouverait une carte entièrement dorée et entièrement inerte.
   */
  it('un monde ENTIÈREMENT terminé garde des prises : la carte ne devient jamais inerte', async () => {
    mondeServi = mondeFini();
    progressionServie = mondeServi.carte.regions.flatMap((region) => region.noeuds.map((noeud) => ({ noeud: String(noeud), etoiles: 3 })));
    const { magasin } = await monterEtAttendre();
    expect(document.querySelector('[data-monde-en-couleurs]'), 'le monde entier reprend ses couleurs').not.toBeNull();
    jouer('clairiere');
    await waitFor(() => expect(magasin.getState().ecran).toBe('noeud'));
  });
});

describe('le jeu fini (parent, 1er janv. 2027)', () => {
  it('garde le lieu choisi quand on y revient, même fini', async () => {
    mondeServi = mondeFini();
    await monterEtAttendre((magasin) => { memoireDeCarte(magasin, 'prf-1').lieuChoisi = 'volcan' as never; });
    expect(document.querySelector('[data-vue-region]')?.getAttribute('data-vue-region')).toBe('volcan');
  });

  it('le petit tour se présente, montre ses exercices et les fait jouer', async () => {
    mondeServi = mondeFini();
    progressionServie = mondeServi.carte.regions.flatMap((region) => region.noeuds.map((noeud, rang) => ({ noeud: String(noeud), etoiles: rang === 0 ? 2 : 3, nbTentatives: 1, dernierLe: ECLAT })));
    const { magasin } = await monterEtAttendre();
    while (document.querySelector('[data-nouveau-lieu]:not([data-nouveau-lieu="petit-tour"])') !== null) fireEvent.click(document.querySelector('[data-nouveau-lieu] [data-fermer-panneau]')!);
    fireEvent.click(document.querySelector('[data-nouveau-lieu="petit-tour"] [data-y-aller]')!);
    const etapes = [...document.querySelectorAll('[data-etape-du-tour]')].map((etape) => etape.getAttribute('data-etape-du-tour'));
    expect(etapes).toHaveLength(3);
    fireEvent.click(document.querySelector('[data-partir-tour]')!);
    await waitFor(() => expect(magasin.getState().ecran).toBe('noeud'));
    expect(paquetsDemandes).toEqual(etapes);
    expect(magasin.getState().sortie?.etapes.map((etape) => etape.role)).toEqual(['revision', 'revision', 'revision']);
    expect(demandesDeSortie, 'le tour ne passe pas par le tirage d’un lieu').toEqual([]);
  });

  it('avant le sixième Éclat, le petit tour n’est pas sur la carte', async () => {
    mondeServi = mondeAvec((region) => ({ ouverte: true, eclatObtenuLe: String(region.region) === 'volcan' ? null : ECLAT }));
    progressionServie = [{ noeud: 'clairiere-01', etoiles: 2 }];
    await monterEtAttendre();
    expect(document.querySelector('[data-destination="petit-tour"]')).toBeNull();
  });
});

describe('la Pierre porte les Éclats (T70)', () => {
  const poses = (): (string | null)[] => [...document.querySelectorAll('[data-pose="oui"]')].map((creux) => creux.getAttribute('data-creux'));

  it('une sauvegarde avancée montre tout de suite ses Éclats, sans fête en retard', async () => {
    await monterEtAttendre();
    expect(poses()).toEqual(['clairiere']);
    expect(document.querySelector('[data-fete-eclat]')).toBeNull();
  });

  it('un Éclat gagné depuis se fête, se pose, et le lieu suivant est proposé', async () => {
    await monterEtAttendre((magasin) => {
      // Un autre écran a lu le monde avant : la Clairière n'était pas finie.
      const avant = mondeAvec(() => ({ eclatObtenuLe: null, pourcentageColorie: 0.5 }));
      eclatsNouveaux(memoireDeCarte(magasin, 'prf-1'), avant as never);
    });
    const fete = document.querySelector('[data-fete-eclat="clairiere"]');
    expect(fete?.textContent).toContain('La Clairière a retrouvé ses couleurs');
    expect(fete?.textContent).toContain('le fanion pour le campement, et Filou rejoint la bande');
    expect(poses(), 'l’Éclat attend dans la main de l’enfant').toEqual([]);
    fireEvent.click(document.querySelector('[data-poser-eclat]')!);
    expect(document.querySelector('[data-fete-eclat]')).toBeNull();
    expect(poses()).toEqual(['clairiere']);
    expect(document.querySelector('[data-creux="clairiere"]')?.getAttribute('data-vole')).toBe('oui');
    expect(document.querySelector('[data-vue-region]')?.getAttribute('data-vue-region')).toBe('galeries');
  });

  it('la fête ne revient pas quand on repasse par la carte', async () => {
    let session: Magasin | null = null;
    const { magasin } = await monterEtAttendre((neuf) => { eclatsNouveaux(memoireDeCarte(neuf, 'prf-1'), mondeAvec(() => ({ eclatObtenuLe: null })) as never); });
    session = magasin;
    fireEvent.click(document.querySelector('[data-poser-eclat]')!);
    expect(eclatsNouveaux(memoireDeCarte(session, 'prf-1'), mondeServi as never)).toEqual([]);
  });

  it('avant les six Éclats, elle dit combien elle en porte et relit l’histoire', async () => {
    const { ouverture } = await monterEtAttendre();
    expect(document.querySelector('[data-conclusion-centrale]')).toBeNull();
    expect(document.querySelector('[data-pierre-fendue]')?.getAttribute('data-pierre-fendue'), 'il lui manque des Éclats : elle est fendue').toBe('oui');
    fireEvent.click(document.querySelector('[data-pierre="carte"]')!);
    expect(document.querySelector('[data-panneau-pierre]')?.textContent).toContain('Elle a 1 Éclat sur 6.');
    expect(document.querySelector('[data-revoir-fete]')).toBeNull();
    fireEvent.click(document.querySelector('[data-vers="ouverture"]')!);
    expect(ouverture).toHaveLength(1);
  });

  it('après les six Éclats, elle est entière ; le dernier ouvre la fin de l’aventure', async () => {
    mondeServi = mondeFini();
    await monterEtAttendre((magasin) => {
      const avant = mondeAvec((region) => ({ eclatObtenuLe: String(region.region) === 'volcan' ? null : ECLAT }));
      eclatsNouveaux(memoireDeCarte(magasin, 'prf-1'), avant as never);
    });
    const finale = document.querySelector('[data-fete-finale]');
    expect(finale?.textContent).toContain('Merci, Alma');
    fireEvent.click(finale!.querySelector('[data-poser-eclat]')!);
    expect(document.querySelector('[data-fete-finale]')).toBeNull();
    const pierre = document.querySelector('[data-conclusion-centrale="pierre"]');
    expect(poses()).toHaveLength(6);
    expect(document.querySelector('[data-pierre-fendue]')?.getAttribute('data-pierre-fendue')).toBe('non');
    fireEvent.click(pierre!);
    expect(document.querySelector('[data-conclusion-pierre]')?.textContent).toContain('Elle est entière');
    // La fête se revoit autant qu'on veut, et rien n'est regagné : les six Éclats restent posés.
    fireEvent.click(document.querySelector('[data-revoir-fete]')!);
    expect(document.querySelector('[data-conclusion-pierre]')).toBeNull();
    fireEvent.click(document.querySelector('[data-fete-finale] [data-poser-eclat]')!);
    expect(document.querySelector('[data-fete-finale]')).toBeNull();
    expect(poses()).toHaveLength(6);
  });
});

describe('l’exigence commune des dix écrans', () => {
  it('AU MOINS un objet tapable mène ailleurs — essayés un par un', async () => {
    let dernier: Monte | null = null;
    // La fiche du lieu conseillé est là d'emblée : une prise ne répond que si elle CHANGE l'écran.
    const lieuMontre = (): string | null => document.querySelector('[data-vue-region]')?.getAttribute('data-vue-region') ?? null;
    let auDepart: string | null = null;
    const rapport = await exigerUneSortieQuiRepond(
      'carte',
      async () => {
        dernier = await monterEtAttendre();
        auDepart = lieuMontre();
        return {
          racine: document.body,
          aQuitte: () => {
            if (dernier === null) return false;
            return (
              dernier.magasin.getState().ecran !== 'carte' ||
              dernier.campement.length > 0 ||
              dernier.ouverture.length > 0 ||
              paquetsDemandes.length > 0 ||
              lieuMontre() !== auDepart ||
              document.querySelector('[role="dialog"]') !== null
            );
          }
        };
      },
      () => {
        paquetsDemandes.length = 0;
        cleanup();
      }
    );
    // Changer de lieu, ouvrir une feuille ou partir : compter ces effets interdit de ramener la
    // carte à une image décorative dont les repères ne changent aucun état.
    expect(rapport.repondent.length).toBeGreaterThanOrEqual(4);
  });

  it('aucune cible tapable ne manque sa déclaration de 64 px (R16)', async () => {
    await monterEtAttendre();
    const rapport = exigerCibles64('carte', document.body, HORS_ECRAN);
    expect(rapport.population).toBeGreaterThanOrEqual(5);
  });

  it('n’émet jamais `data-etat="echec"` (R14)', async () => {
    await monterEtAttendre();
    expect(document.querySelectorAll('[data-etat="echec"]')).toHaveLength(0);
  });
});
