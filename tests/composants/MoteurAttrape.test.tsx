/**
 * Le moteur `attrape` monté isolément — annexe T § T1 : « un test par moteur pour : bonne
 * réponse, mauvaise réponse, aide de Gobi, double-tap rapide ».
 *
 * Le composant de L2-E est **contrôlé** (contrat v1 § 4.4) : il reçoit `etat` et `emettre`.
 * Le harnais ci-dessous referme la boucle avec le VRAI réducteur `moteurAttrape.reduire`, de
 * sorte que ce fichier teste l'assemblage réel logique + rendu, pas une maquette.
 *
 * PREMIER CAS, ET IL N'EST PAS DÉCORATIF : la fixture est validée par le schéma que le moteur
 * publie lui-même. Sans lui, un test pourrait passer sur un contenu qu'aucun exercice réel ne
 * pourra jamais avoir — c'est-à-dire ne rien prouver du tout.
 *
 * L'habillage n'est PAS fabriqué : il est lu sur disque, parmi les trois écrits pour ce
 * moteur. Un test qui invente son décor ne dit rien de celui qui atteint l'enfant.
 */
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import fc from 'fast-check';

import { moteurAttrape } from '@partage/moteurs/attrape/moteur';
import { MoteurAttrape, composerGrilleCibles } from '@client/moteurs/attrape/MoteurAttrape';
import type {
  ActionAttrape,
  EtatAttrape,
} from '@partage/moteurs/attrape/types';
import type { Habillage } from '@pierre/partage';
import type { ServicesJeu } from '@client/moteurs/types';

import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const CHEMIN_HABILLAGE = 'contenu/habillages/clairiere/lucioles.habillage.json';

const habillage: Habillage = lireJson<Habillage>(CHEMIN_HABILLAGE);
const horloge = horlogeDeTest();
const alea = aleaDeTest();

/**
 * `ServicesJeu` gagne `haptique` et `retour` par L2-A, que `preparation.ts` (lot L-G, NON
 * réattribué par cette campagne) ne sait pas encore construire. On complète ici, et on passe
 * par une variable intermédiaire : assigner un littéral déclencherait le contrôle des
 * propriétés en trop tant que L2-A n'a pas rendu, et ce fichier ne compilerait ni avant, ni
 * après. Écart signalé dans le rapport de lot.
 */
function servicesJeuDeTest(): ServicesJeu {
  const assemble = {
    ...servicesDeTest(),
    haptique: { vibrer(): void {}, disponible: false },
    retour: {
      async depotCorrect(): Promise<void> {},
      async depotRefuse(): Promise<void> {},
      async palierFranchi(): Promise<void> {},
      reinitialiserSerie(): void {},
      animationsDesactivees: true,
    },
  };
  return assemble;
}

const services = servicesJeuDeTest();

import { contenuAttrape as contenu } from '../fixtures/moteurs/attrape.js';

/**
 * Le harnais expose le résumé et la progression en `data-*`. C'est volontaire : les
 * assertions portent alors sur ce que le composant DONNE À VOIR et sur ce que le moteur
 * CALCULE, jamais sur un état interne qu'aucun écran ne montrerait.
 */
function Harnais({ contenuTeste = contenu, animationsDesactivees = true }: {
  readonly contenuTeste?: typeof contenu;
  readonly animationsDesactivees?: boolean;
}): ReactElement {
  const [etat, setEtat] = useState<EtatAttrape>(() =>
    moteurAttrape.creerEtat({ contenu: contenuTeste, habillage, alea, horloge }),
  );
  const emettre = useCallback((action: ActionAttrape) => {
    setEtat((precedent) => moteurAttrape.reduire(precedent, action, { alea, horloge }));
  }, []);

  const resume = moteurAttrape.resume(etat);
  const progression = moteurAttrape.progression(etat);

  return (
    <div
      data-harnais="oui"
      data-erreurs={String(resume.nbErreurs)}
      data-reussi={String(resume.reussi)}
      data-aide-resume={resume.aideUtilisee}
      data-etapes-finies={String(
        etat.etapes.filter((e) => e.finMs !== null).length,
      )}
      data-avancement={progression.avancement.toFixed(3)}
      data-confusion={
        etat.etapes
          .map((e) => (e.confusion === null ? '' : `${e.confusion.attendu}>${e.confusion.rendu}`))
          .filter((c) => c !== '')
          .join(',')
      }
    >
      {/* PRISES DU HARNAIS — R10. « Écouter » et « Gobi » ont quitté les moteurs : ils
          appartiennent à l'écran, qui monte les VRAIS (BoutonEcouter joue le clip et disparaît
          sans clip, D42 ; <Gobi> porte la même prise data-action="aide"). Les onze boutons que
          les moteurs rendaient étaient muets — leur onClick n'appelait jamais le service de
          voix. Ces deux prises-ci gardent les propriétés du RÉDUCTEUR, qui n'ont pas changé :
          réécouter ne coûte ni erreur ni palier (R15), l'aide s'escalade sans sauter. Elles
          sont nommées data-harnais-action pour qu'on ne les confonde jamais avec un contrôle
          du produit. */}
      <button
        type="button"
        data-harnais-action="ecouter"
        onClick={() => {
          emettre({ type: 'ecouterConsigne' } as never);
        }}
      />
      <button
        type="button"
        data-harnais-action="aide"
        onClick={() => {
          emettre({ type: 'demanderAide' } as never);
        }}
      />
      <MoteurAttrape
        contenu={contenuTeste}
        habillage={habillage}
        etat={etat}
        emettre={emettre}
        services={services}
        animationsDesactivees={animationsDesactivees}
      />
    </div>
  );
}

/**
 * Tape sur les cibles, dans l'ordre. `fireEvent` et non `element.click()` : Testing Library
 * enveloppe l'événement dans `act()`, sans quoi React 19 ne vide pas sa file de rendu et le
 * DOM lu juste après serait celui d'AVANT le geste. Onze suites l'ont appris d'un coup.
 */
function taper(racine: HTMLElement, selecteurs: readonly string[]): void {
  for (const selecteur of selecteurs) {
    const cible = racine.querySelector<HTMLElement>(selecteur);
    expect(cible, `cible introuvable : ${selecteur}`).not.toBeNull();
    if (cible !== null) fireEvent.click(cible);
  }
}

function harnais(racine: HTMLElement): HTMLElement {
  const noeud = racine.querySelector<HTMLElement>('[data-harnais="oui"]');
  expect(noeud).not.toBeNull();
  return noeud as HTMLElement;
}

afterEach(() => {
  cleanup();
});

describe('moteur attrape', () => {
  it('la grille intrinsèque augmente sa hauteur avant de superposer deux cibles', () => {
    const grille = composerGrilleCibles([
      { id: 'a', largeurBouton: 64, hauteurBouton: 64, largeurRaster: 64, hauteurRaster: 64, largeur: 112, hauteur: 124 },
      { id: 'b', largeurBouton: 64, hauteurBouton: 64, largeurRaster: 64, hauteurRaster: 64, largeur: 112, hauteur: 124 },
      { id: 'c', largeurBouton: 64, hauteurBouton: 64, largeurRaster: 64, hauteurRaster: 64, largeur: 112, hauteur: 124 },
    ], 260);
    const positions = ['a', 'b', 'c'].map((id) => grille.positions.get(id) as readonly [number, number]);
    // 232 px utiles ne peuvent contenir qu'une boîte de 112 px avec sa respiration : trois
    // rangées sont donc nécessaires. Les centres ne partagent jamais une même boîte tactile.
    expect(grille.hauteur).toBeGreaterThanOrEqual(3 * 124 + 4 * 14);
    expect(grille.chevauchements).toBe(0);
    expect(grille.horsBornes).toBe(0);
    for (let i = 0; i < positions.length; i += 1) for (let j = i + 1; j < positions.length; j += 1) {
      expect(Math.abs((positions[i] as readonly [number, number])[1] - (positions[j] as readonly [number, number])[1])).toBeGreaterThanOrEqual(124 + 14);
    }
  });

  // E59 et T24 (18 déc. 2026) : « tout devrait rentrer dans la page sans avoir a scroller »,
  // « tout mettre dans l'image en vertical pour ne pas avoir de trou ».
  it('quand la zone a une hauteur connue, la grille y tient et se répartit sans trou', () => {
    const boites = Array.from({ length: 8 }, (_, i) => ({
      id: `c${String(i)}`, largeurBouton: 150, hauteurBouton: 90, largeurRaster: 0, hauteurRaster: 0, largeur: 190, hauteur: 120,
    }));
    const grille = composerGrilleCibles(boites, 760, 900);
    expect(grille.tient).toBe(true);
    expect(grille.hauteur).toBe(900);
    expect(grille.chevauchements).toBe(0);
    expect(grille.horsBornes).toBe(0);
    const bandes = boites.map((b) => (grille.positions.get(b.id) as readonly [number, number])[1])
      .map((y) => [y - 60, y + 60] as const).sort((a, b) => a[0] - b[0]);
    let curseur = 0;
    let trou = 0;
    for (const [haut, bas] of bandes) { trou = Math.max(trou, haut - curseur); curseur = Math.max(curseur, bas); }
    trou = Math.max(trou, 900 - curseur);
    // Tassée en haut (l'ancienne grille), il restait 900 − (2 × 120 + 3 × 14) = 618 px vides dessous.
    expect(trou / 900).toBeLessThanOrEqual(0.25);
  });

  it('quand la grille ne tient pas, elle reste tassée et annonce la hauteur du filet', () => {
    const boites = Array.from({ length: 6 }, (_, i) => ({
      id: `c${String(i)}`, largeurBouton: 150, hauteurBouton: 90, largeurRaster: 0, hauteurRaster: 0, largeur: 190, hauteur: 120,
    }));
    const grille = composerGrilleCibles(boites, 300, 200);
    expect(grille.tient).toBe(false);
    expect(grille.hauteur).toBe(6 * 120 + 7 * 14);
    expect(grille.chevauchements).toBe(0);
  });

  // E59 (18 déc. 2026) : vert seul, rouge dans la campagne complète. Les boîtes ci-dessous sont
  // celles de volcan-09 en 1100×700 relevées dans la trace de la campagne (image 0,5, dérive
  // nulle : 8 dessins de 144 × 128, 6 mots de 86 px de haut), dans l'ORDRE MÉLANGÉ qu'elle a
  // tiré. En rangées contiguës, cet ordre demande 4 rangées (582 px pour 478) ; la même
  // somme de largeurs tient en 3 rangées si l'on choisit la rangée de chaque cible. Le mélange
  // change d'une session à l'autre : la grille doit tenir quel que soit l'ordre tiré.
  const DESSIN = 144;
  const boitesE59 = (
    [
      ['elephant', 203.52, 86], ['cochon', DESSIN, 128], ['robe', 125.76, 86], ['dauphin', DESSIN, 128],
      ['quille', DESSIN, 128], ['musique', DESSIN, 128], ['phoque', 164.64, 86], ['queue', DESSIN, 128],
      ['bouche', 164.64, 86], ['quatre', 164.64, 86], ['vache', DESSIN, 128], ['lune', 125.76, 86],
      ['cheval', DESSIN, 128], ['phare', DESSIN, 128],
    ] as const
  ).map(([id, largeur, hauteur]) => ({
    id, largeurBouton: largeur, hauteurBouton: hauteur, largeurRaster: 0, hauteurRaster: 0, largeur, hauteur,
  }));

  it('E59 : la grille de volcan-09 tient en 1100×700 dans l’ordre tiré par la campagne', () => {
    const grille = composerGrilleCibles(boitesE59, 812, 478);
    expect(grille.tient).toBe(true);
    expect(grille.hauteur).toBe(478);
    expect(grille.chevauchements).toBe(0);
    expect(grille.horsBornes).toBe(0);
  });

  it('E59 : la grille de volcan-09 tient en 1100×700 quel que soit l’ordre du mélange', () => {
    fc.assert(
      fc.property(fc.shuffledSubarray(boitesE59, { minLength: boitesE59.length }), (ordre) => {
        const grille = composerGrilleCibles(ordre, 812, 478);
        expect(grille.tient).toBe(true);
        expect(grille.chevauchements).toBe(0);
        expect(grille.horsBornes).toBe(0);
      }),
      { seed: 20261218, numRuns: 300 },
    );
  });

  it('borne le raster à la boîte calculée, remplissage et trait compris', () => {
    const contenuAvecRaster = {
      ...contenu,
      cibles: contenu.cibles.map((cible) =>
        cible.id === 'lettre-b'
          ? { ...cible, asset: 'assets/test/cheval.png', taille: [160, 120] as const }
          : cible,
      ),
    } as typeof contenu;
    const { container } = render(<Harnais contenuTeste={contenuAvecRaster} />);
    const image = container.querySelector<HTMLImageElement>('[data-cible="lettre-b"] [data-illustration-cible="oui"]');
    const bouton = image?.closest<HTMLButtonElement>('[data-cible="lettre-b"]');
    expect(image?.style.inlineSize).toMatch(/px$/u);
    expect(image?.style.blockSize).toMatch(/px$/u);
    expect(image?.style.inlineSize).not.toBe('72%');
    expect(bouton?.style.boxSizing).toBe('border-box');
    expect(Number.parseFloat(bouton?.style.inlineSize ?? '0')).toBeGreaterThan(Number.parseFloat(image?.style.inlineSize ?? '0'));
    expect(Number.parseFloat(bouton?.style.blockSize ?? '0')).toBeGreaterThan(Number.parseFloat(image?.style.blockSize ?? '0'));
  });

  it('le contenu de ce test est conforme au schéma que le moteur publie', () => {
    const ajv = new (Ajv2020 as unknown as {
      new (options?: Record<string, unknown>): { compile(s: unknown): (d: unknown) => boolean };
    })({ allErrors: true, strict: false });
    const valider = ajv.compile(moteurAttrape.schemaContenu);
    expect(valider(contenu)).toBe(true);
  });

  it('l’habillage lu sur disque déclare bien ce moteur', () => {
    expect(habillage.moteurs).toContain('attrape');
  });

  it('bonne réponse : l’étape avance, aucune erreur, aucun écran d’échec', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-cible="lettre-b"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('0');
    expect(h.getAttribute('data-etapes-finies')).toBe('1');
    // R14, traduite mécaniquement : ce sélecteur ne doit JAMAIS rien trouver.
    expect(container.querySelector('[data-etat="echec"]')).toBeNull();
  });

  // T10 — refait pour le repère commun (`RepereEtape`) : même exigence (rang et cible visibles,
  // qui évoluent), plus le signal de changement d'étape.
  it('repère d’étape : la cible concrète et l’étape courante restent visibles et évoluent', () => {
    const { container } = render(<Harnais />);
    const cartouche = () => container.querySelector<HTMLElement>('[data-repere-etape="attrape"]');
    // T30 (19 déc. 2026) : la cible a quitté la pastille pour la règle du moment, plus visible.
    const regle = () => container.querySelector<HTMLElement>('[data-regle-du-moment="attrape"]');
    expect(cartouche()?.textContent).toBe('Étape 1 sur 2');
    // T80 (23 déc. 2026) : la règle dit la phrase de l'exercice, plus la liste des réponses.
    expect(regle()?.textContent).toMatch(/^Attrape la lettre «\sb\s»\.$/u);
    expect(cartouche()?.getAttribute('data-nouvelle-etape')).toBe('non');
    taper(container, ['[data-cible="lettre-b"]']);
    expect(cartouche()?.textContent).toContain('Étape 2 sur 2');
    expect(cartouche()?.getAttribute('data-nouvelle-etape')).toBe('oui');
    expect(regle()?.getAttribute('data-nouvelle-etape')).toBe('oui');
    expect(regle()?.textContent).toMatch(/^Attrape la lettre «\sp\s»\.$/u);
  });

  it('composition : le repère reste hors du décor et les prises publiées ne se recouvrent pas', () => {
    const { container } = render(<Harnais />);
    const cartouche = container.querySelector<HTMLElement>('[data-repere-etape="attrape"]');
    const zone = container.querySelector<HTMLElement>('[data-zone-jeu="attrape"]');
    const cibles = container.querySelector<HTMLElement>('[data-plateau="cibles"]');
    // Monté seul, le repère se rend dans le pied ; dans l'écran, dans la barre de consigne
    // (EcranNoeud.test.tsx, T10). Jamais posé sur le décor.
    expect(cartouche).not.toBeNull();
    expect(cartouche?.closest('.disposition-moteur__pied')).not.toBeNull();
    expect(zone?.contains(cartouche ?? null)).toBe(false);
    expect(zone?.style.minBlockSize).not.toBe('');
    expect(cibles?.getAttribute('data-disposition')).toBe('grille-intrinseque');
    expect(cibles?.getAttribute('data-chevauchements')).toBe('0');
    expect(cibles?.getAttribute('data-hors-bornes')).toBe('0');
  });

  it('mauvaise réponse : une erreur comptée, rien de rouge, la tentative reste réussie', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-cible="lettre-d"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('1');
    expect(h.getAttribute('data-reussi')).toBe('true');
    expect(container.querySelector('[data-etat="echec"]')).toBeNull();
    // D23 : un refus de lecture journalise l'étiquette attendue et celle qui a été lue.
    // Sans ce champ, le top 10 du dashboard serait vide et personne ne s'en apercevrait.
    expect(h.getAttribute('data-confusion')).toBe('b>d');
  });

  it('aide de Gobi : exactement le palier `indice`, jamais davantage', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-harnais-action="aide"]']);
    expect(container.querySelector('[data-moteur="attrape"]')?.getAttribute('data-aide')).toBe(
      'indice',
    );
    // Deuxième appel : l'escalade est monotone, elle ne saute pas au palier suivant.
    taper(container, ['[data-harnais-action="aide"]']);
    expect(container.querySelector('[data-moteur="attrape"]')?.getAttribute('data-aide')).toBe(
      'indice',
    );
  });

  it('double-tap : le second appui ne compte aucune erreur', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-cible="lettre-b"]', '[data-cible="lettre-b"]']);
    expect(harnais(container).getAttribute('data-erreurs')).toBe('0');
  });

  it('réécouter est gratuit : aucune erreur, aucun palier d’aide', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-harnais-action="ecouter"]', '[data-harnais-action="ecouter"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('0');
    expect(h.getAttribute('data-aide-resume')).toBe('aucune');
  });

  // ------------------------------------------------------------------ T88 : la pêche, la lanterne, le nid

  it('la cible prise disparaît tout de suite et son mot rejoint la récolte', () => {
    const { container } = render(<Harnais />);
    const recolte = (): string[] => [...container.querySelectorAll('[data-recolte] [data-mot-pris]')]
      .map((e) => e.getAttribute('data-mot-pris') ?? '');
    expect(container.querySelector('[data-recolte]'), 'la place de la récolte est gardée dès l’arrivée').not.toBeNull();
    expect(recolte()).toEqual([]);
    const bonne = contenu.consignes[0]?.aAttraper[0] ?? '';
    const mauvaise = contenu.cibles.find((c) => !contenu.consignes.some((k) => k.aAttraper.includes(c.id)))?.id ?? '';

    taper(container, [`[data-cible="${mauvaise}"]`]);
    expect(recolte(), 'un mot refusé n’est pas récolté').toEqual([]);
    expect(container.querySelector<HTMLElement>(`[data-cible="${mauvaise}"]`)?.hidden).toBe(false);

    taper(container, [`[data-cible="${bonne}"]`]);
    expect(container.querySelector<HTMLElement>(`[data-cible="${bonne}"]`)?.hidden).toBe(true);
    expect(recolte()).toEqual([bonne]);
    expect(container.querySelector('[data-mot-pris]')?.textContent).toBe(contenu.cibles.find((c) => c.id === bonne)?.libelle);
  });

  it('l’envol est un dessin à part : aucune prise, et rien quand les animations sont coupées', () => {
    const bonne = contenu.consignes[0]?.aAttraper[0] ?? '';
    const calme = render(<Harnais />);
    taper(calme.container, [`[data-cible="${bonne}"]`]);
    expect(calme.container.querySelector('[data-envol]')).toBeNull();
    expect(calme.container.querySelector('[data-derive="oui"]')).toBeNull();
    cleanup();

    const vif = render(<Harnais animationsDesactivees={false} />);
    taper(vif.container, [`[data-cible="${bonne}"]`]);
    const envol = vif.container.querySelector('[data-envol="pris"]');
    expect(envol).not.toBeNull();
    expect(envol?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(envol?.querySelector('button, [data-cible]')).toBeNull();
    expect(vif.container.querySelector<HTMLElement>(`[data-cible="${bonne}"]`)?.hidden, 'le doigt suivant n’attend pas').toBe(true);
  });

  it('le mot ne bouge pas : l’habit qui remue est derrière le bouton, jamais autour de lui', () => {
    const { container } = render(<Harnais animationsDesactivees={false} />);
    const boutons = [...container.querySelectorAll('[data-cible]')];
    expect(boutons.length).toBeGreaterThan(0);
    for (const bouton of boutons) {
      expect(bouton.closest('[data-derive]')).toBeNull();
      expect(bouton.parentElement?.querySelector(':scope > [data-derive="oui"][aria-hidden="true"]')).not.toBeNull();
    }
  });
});
