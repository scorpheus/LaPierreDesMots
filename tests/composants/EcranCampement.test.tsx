/**
 * LE CAMPEMENT, MONTÉ — `data-ecran="campement"`. Refonte T70, maquette validée le 23 déc. 2026.
 *
 * Ce que l'écran doit tenir : cinq noms qui mènent quelque part, ce qui est gagné posé sur le dessin,
 * deux gros boutons « Lire » et « Compter », et rien qui puisse se rater (R14). Les objets du dessin
 * qui répondent au doigt (R11) ont leur recette dans `campement-affordance.test.tsx`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EtatMonde } from '@pierre/partage';
import { etatDuJardin } from '@pierre/partage/jardin';
import { campementDuDocument } from '@pierre/partage/monde';

import { EcranCampement } from '@client/ecrans/EcranCampement';
import { lireCompagnonMemorise, memoriserCompagnon } from '@client/etat/compagnon-memorise';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';
import { PLACE_AMI, PLACE_OBJET } from '@client/monde/campement/decor';
import { memoireDeCarte } from '@client/monde/carte/memoire-carte';
import { ongletDemande, oublierOngletDemande } from '@client/monde/coffre/onglet-demande';

import { INSTANT_DE_REFERENCE, RACINE_DEPOT, lireJson, servicesDeTest } from '../configuration/preparation.js';
import { profilDeTest } from './donnees-ecrans.js';
import { exigerCibles64 } from './exigences-ecrans.js';

const CAMPEMENT = campementDuDocument(lireJson('contenu/monde/campement.json'));
const REGIONS = lireJson<{ regions: readonly { region: string; ordre: number; noeuds: readonly string[] }[] }>('contenu/monde/regions.json').regions;
const COMPAGNONS = lireJson<{ compagnons: readonly { code: string; libelle: string; region: string; asset: string }[] }>('contenu/monde/compagnons.json').compagnons;
const FORMES = lireJson<{ formes: readonly { grapheme: string }[] }>('contenu/monde/gobi-stades.json').formes;
const PROFIL = profilDeTest();

/** Le monde d'un joueur qui a fini les `finies` premières régions et gagné `lettres` lettres. */
function monde(finies: number, lettres = 0): EtatMonde {
  const rang = (region: string): number => REGIONS.findIndex((une) => une.region === region);
  const gagneLe = (region: string): string | null => (rang(region) < finies ? INSTANT_DE_REFERENCE : null);
  return {
    carte: {
      ouvertesEnParallele: 2,
      regions: REGIONS.map((une, index) => ({
        region: une.region, ordre: une.ordre, ouverte: index <= finies + 1, pourcentageColorie: index < finies ? 1 : 0,
        eclatObtenuLe: gagneLe(une.region), compagnon: '', noeuds: une.noeuds
      }))
    },
    gobi: { stade: lettres > 0 ? 'crete' : 'oeuf', formeActive: null, formes: FORMES.slice(0, lettres).map((forme) => ({ ...forme, obtenueLe: INSTANT_DE_REFERENCE })) },
    compagnons: COMPAGNONS.map((ami) => ({ ...ami, rallieLe: gagneLe(ami.region) })),
    campement: CAMPEMENT.objets.map((objet) => ({ ...objet, placeLe: gagneLe(String(objet.region)) }))
  } as unknown as EtatMonde;
}

/** Les fichiers du monde viennent du disque ; `faits` est ce que rend la progression du joueur. */
function installerFetchLocal(faits: readonly string[]): void {
  vi.stubGlobal('fetch', vi.fn(async (entree: unknown): Promise<Response> => {
    const url = String(typeof entree === 'string' ? entree : ((entree as { url?: string }).url ?? entree));
    const json = (corps: string): Response => new Response(corps, { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/progression')) return json(JSON.stringify(faits.map((noeud) => ({ noeud, etoiles: 3 }))));
    const apres = url.split('/api/contenu/assets/')[1] ?? url.split('contenu/')[1];
    if (apres === undefined) throw new Error(`appel sortant interdit en test : ${url}`);
    return json(readFileSync(join(RACINE_DEPOT, 'contenu', ...apres.split('/')), 'utf8'));
  }));
}

function services() {
  const base = servicesDeTest();
  const haptique = creerHaptiqueMuette();
  return { ...base, haptique, retour: creerRetourSensoriel({ audio: base.audio, haptique, animationsDesactivees: true, emettreParticules: () => undefined }) };
}

const PORTES = ['surAllerCarte', 'surAllerCoffre', 'surOuvrirCuisine', 'surOuvrirChevalet', 'surOuvrirJardin', 'surAllerMaths'] as const;

function monter(surcharges: Partial<Parameters<typeof EcranCampement>[0]> = {}) {
  const jeu = services();
  const magasin = creerMagasin(jeu);
  magasin.setState({ profil: PROFIL, ecran: 'campement' } as never);
  const portes = Object.fromEntries(PORTES.map((porte) => [porte, vi.fn()])) as Record<(typeof PORTES)[number], ReturnType<typeof vi.fn>>;
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FournisseurJeu valeur={{ services: jeu, magasin }}>
        <EcranCampement campement={CAMPEMENT} monde={monde(0)} jardin={etatDuJardin([], 3, INSTANT_DE_REFERENCE)} {...portes} {...surcharges} />
      </FournisseurJeu>
    </QueryClientProvider>
  );
  return { magasin, portes };
}

const choisir = (selecteur: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(selecteur);
  expect(element, `${selecteur} manque au campement`).not.toBeNull();
  return element!;
};
const attribut = (selecteur: string, nom: string): (string | null)[] => [...document.querySelectorAll(selecteur)].map((element) => element.getAttribute(nom));

beforeEach(() => { installerFetchLocal([]); });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  oublierOngletDemande();
  globalThis.localStorage.clear();
});

describe('un nom écrit mène quelque part', () => {
  it.each([
    ['La carte', 'surAllerCarte'],
    ['Le coffre', 'surAllerCoffre'],
    ['Le chaudron', 'surOuvrirCuisine'],
    ['Le chevalet', 'surOuvrirChevalet'],
    ['Le jardin', 'surOuvrirJardin']
  ] as const)('« %s » s’ouvre au premier toucher', (nom, porte) => {
    const { portes } = monter();
    const bouton = screen.getByRole('button', { name: nom });
    expect(bouton.textContent).toBe(nom);
    fireEvent.click(bouton);
    expect(portes[porte]).toHaveBeenCalledOnce();
    for (const autre of PORTES) if (autre !== porte) expect(portes[autre]).not.toHaveBeenCalled();
  });

  it('n’offre pas une porte qui ne mène nulle part', () => {
    monter({ surOuvrirJardin: undefined, surOuvrirCuisine: undefined, surOuvrirChevalet: undefined, surAllerCoffre: undefined, surAllerMaths: undefined } as never);
    expect(attribut('[data-vers]', 'data-vers')).toEqual(['carte', 'lire']);
    expect(document.querySelector('[data-chaudron-entree]')).toBeNull();
  });

  it('le prénom ramène au choix du joueur, où se trouve l’espace des parents', () => {
    const { magasin } = monter();
    const joueur = screen.getByRole('button', { name: /changer de joueur/iu });
    expect(joueur.textContent).toBe(PROFIL.prenom);
    fireEvent.click(joueur);
    expect(magasin.getState().ecran).toBe('profils');
    expect(magasin.getState().profil).toBeNull();
  });

  it('chaque bouton déclare ses 64 px, un ami ouvert compris (R16)', () => {
    monter({ monde: monde(6, 9) });
    fireEvent.click(choisir('[data-compagnon="filou"]'));
    exigerCibles64('campement', document.body);
  });
});

describe('T48 — l’entrée du jardin', () => {
  const VIDE = etatDuJardin([], 3, INSTANT_DE_REFERENCE);
  const avec = (...plantes: readonly { readonly stade: 0 | 3; readonly soif: boolean }[]): typeof VIDE => ({
    ...VIDE,
    parcelles: VIDE.parcelles.map((p, i) => plantes[i] === undefined ? p : { ...p, terre: 'plantee', espece: 'radis', ...plantes[i] })
  });

  it('montre d’une image ce qui est mûr et ce qui a soif', () => {
    monter({ jardin: avec({ stade: 3, soif: false }, { stade: 0, soif: true }) });
    expect(attribut('[data-signe]', 'data-signe')).toEqual(['mure', 'soif']);
    expect(screen.getByRole('button', { name: 'Le jardin, une plante est mûre, une plante a soif' })).toBeDefined();
  });

  it('ne signale rien quand rien n’attend, et le potager peint garde son nom', () => {
    monter({ jardin: VIDE });
    expect(document.querySelector('[data-signe]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Le jardin' })).toBeDefined();
  });
});

describe('ce qui est gagné se voit, et seulement ce qui est gagné', () => {
  it('un campement neuf n’a que Gobi', () => {
    monter();
    expect(document.querySelectorAll('[data-compagnon], [data-objet-rapporte]')).toHaveLength(0);
    expect(choisir('[data-ouvrir-evolutions-gobi]').dataset['avec']).toBe('oui');
  });

  it('chaque région finie amène son ami et son objet, jamais un de plus', () => {
    for (let finies = 1; finies <= REGIONS.length; finies += 1) {
      monter({ monde: monde(finies) });
      const attendues = new Set(REGIONS.slice(0, finies).map((une) => une.region));
      expect(attribut('[data-compagnon]', 'data-compagnon').sort())
        .toEqual(COMPAGNONS.filter((ami) => attendues.has(ami.region)).map((ami) => ami.code).sort());
      expect(attribut('[data-objet-rapporte]', 'data-objet-rapporte').sort())
        .toEqual(CAMPEMENT.objets.filter((objet) => attendues.has(String(objet.region))).map((objet) => String(objet.code)).sort());
      cleanup();
    }
  });

  it('chaque ami et chaque objet déclarés ont leur place sur le dessin', () => {
    // Sans place, une récompense gagnée ne se montrerait pas, et personne ne le verrait.
    expect(COMPAGNONS.filter((ami) => PLACE_AMI[ami.code] === undefined).map((ami) => ami.code)).toEqual([]);
    expect(CAMPEMENT.objets.filter((objet) => PLACE_OBJET[String(objet.region)] === undefined).map((objet) => objet.code)).toEqual([]);
    expect(CAMPEMENT.objets).toHaveLength(6);
  });

  it('montre l’ami et l’objet par leurs images publiées', () => {
    monter({ monde: monde(1) });
    expect(choisir('[data-portrait-compagnon="filou"]').getAttribute('src')).toContain('assets/compagnons/filou.png');
    expect(choisir('[data-objet-rapporte="fanion-clairiere"]').getAttribute('src')).toContain('assets/coffre/objets/fanion-clairiere.png');
  });
});

describe('Gobi grandit avec les lettres', () => {
  it('invite d’abord à toucher un nom, puis dit ce qui manque pour grandir', async () => {
    monter();
    expect(choisir('.campement-bulle').textContent).toBe('Touche un nom pour y aller.');
    cleanup();
    monter({ monde: monde(1, 9) });
    await waitFor(() => { expect(choisir('.campement-bulle').textContent).toMatch(/^Encore \d+ lettres? et Gobi grandit !$/u); });
  });

  it('se montre à son stade, et son dessin ouvre le coffre sur l’onglet Gobi', () => {
    const { portes } = monter({ monde: monde(1, 9) });
    expect(choisir('[data-ouvrir-evolutions-gobi] img').getAttribute('src')).toContain('assets/gobi/stades/stade-5.webp');
    fireEvent.click(choisir('[data-ouvrir-evolutions-gobi]'));
    expect(ongletDemande()).toBe('gobi');
    expect(portes.surAllerCoffre).toHaveBeenCalledOnce();
  });
});

describe('un ami part avec toi : le dernier choisi reste choisi', () => {
  it('sans choix, le premier ami gagné ; le choix de l’enfant se retient', () => {
    monter({ monde: monde(3) });
    expect(attribut('[data-avec="oui"]', 'data-compagnon')).toEqual(['filou']);
    fireEvent.click(choisir('[data-compagnon="roc"]'));
    const fiche = screen.getByRole('dialog', { name: 'Roc' });
    expect(fiche.textContent).toContain('Un grand ami de pierre.');
    fireEvent.click(screen.getByRole('button', { name: 'Viens avec moi !' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(attribut('[data-avec="oui"]', 'data-compagnon')).toEqual(['roc']);
    expect(lireCompagnonMemorise(String(PROFIL.id))).toBe('roc');
  });

  it('un ami déjà choisi le dit, sans redemander', () => {
    memoriserCompagnon(String(PROFIL.id), 'nenu');
    monter({ monde: monde(3) });
    fireEvent.click(choisir('[data-compagnon="nenu"]'));
    expect(screen.getByRole('dialog').textContent).toContain('Nénu part avec toi.');
    expect(screen.queryByRole('button', { name: 'Viens avec moi !' })).toBeNull();
  });

  it('la fiche a trois sorties, et son contenu n’en est pas une (D46)', () => {
    monter({ monde: monde(1) });
    const ouvrir = (): void => { fireEvent.click(choisir('[data-compagnon="filou"]')); };
    ouvrir();
    expect(document.activeElement).toBe(choisir('[data-fermer-fiche]'));
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.click(choisir('[data-fermer-fiche]'));
    expect(screen.queryByRole('dialog')).toBeNull();
    ouvrir();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    ouvrir();
    fireEvent.click(choisir('[data-fiche-compagnon]'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(lireCompagnonMemorise(String(PROFIL.id))).toBeNull();
  });
});

describe('Lire et Compter', () => {
  const lire = (): HTMLElement => choisir('[data-vers="lire"]');

  it('« Lire » porte le nom du lieu qui attend, et la carte s’ouvre dessus', async () => {
    installerFetchLocal(REGIONS[0]!.noeuds);
    const { magasin, portes } = monter({ monde: monde(1) });
    await waitFor(() => { expect(lire().textContent).toBe('LireLes Galeries'); });
    fireEvent.click(lire());
    expect(portes.surAllerCarte).toHaveBeenCalledOnce();
    expect(memoireDeCarte(magasin, String(PROFIL.id)).lieuChoisi).toBe('galeries');
  });

  it('quand tout est lu, « Lire » propose de rejouer et mène encore à la carte', async () => {
    installerFetchLocal(REGIONS.flatMap((une) => une.noeuds));
    const { portes } = monter({ monde: monde(6, 25) });
    await waitFor(() => { expect(lire().textContent).toBe('LireRejouer'); });
    fireEvent.click(lire());
    expect(portes.surAllerCarte).toHaveBeenCalledOnce();
  });

  it('une lecture en pause reprend directement', () => {
    const surReprendreLecture = vi.fn();
    const { portes } = monter({ surReprendreLecture });
    const reprise = choisir('[data-vers="reprise-lecture"]');
    expect(reprise.textContent).toBe('LireRetrouver ma place');
    expect(document.querySelector('[data-vers="lire"]')).toBeNull();
    fireEvent.click(reprise);
    expect(surReprendreLecture).toHaveBeenCalledOnce();
    expect(portes.surAllerCarte).not.toHaveBeenCalled();
  });

  it('« Compter » ouvre la vallée des maths', () => {
    const { portes } = monter();
    const compter = choisir('[data-campement-sorties="oui"] [data-vers="mathematiques"]');
    expect(compter.textContent).toBe('CompterLa Vallée des Nombres');
    fireEvent.click(compter);
    expect(portes.surAllerMaths).toHaveBeenCalledOnce();
  });
});

it('rien au campement ne parle d’échec, de verrou ou de manque (R14)', () => {
  for (const finies of [0, 2, 6]) {
    monter({ monde: monde(finies, finies * 4) });
    expect(document.querySelectorAll('[data-etat="echec"], [disabled]')).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/verrou|cadenas|bloqu|raté|échec|perdu/iu);
    cleanup();
  }
});
