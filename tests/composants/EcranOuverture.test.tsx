/**
 * La séquence d'ouverture, montée — D35, lot N4.
 *
 * C'est la seconde moitié du contrat de sortie de N4 (contrat v3 § 9.2) :
 * **ouverture passable à `t = 0` ms**. La première moitié — aucun texte fautif — est dans
 * `tests/unitaires/ton-sans-perte.test.ts`.
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════
 * CE QUE CE FICHIER GARANTIT, ET QUE RIEN D'AUTRE NE GARANTIRAIT
 *
 * « Passable au tap dès la première seconde » est une phrase de conception. Montée, elle
 * devient une propriété mesurable : **la prise de sortie est dans le DOM au premier rendu**.
 * Un écran qui la ferait apparaître au bout de trois secondes passerait toute revue de code
 * et échouerait ici — c'est exactement le genre d'écart qui ne se voit qu'à l'usage, et
 * l'usage, ici, c'est un enfant de sept ans qui a cinq minutes (D46).
 *
 * Les données viennent du DISQUE, jamais d'une maquette : `contenu/monde/ouverture.json` réel,
 * validé par `sequenceDuDocument`. Un test qui inventerait ses scènes ne dirait rien du fichier livré.
 *
 * T70 (23 déc. 2026) : cinq pages à lire deviennent trois scènes où l'enfant touche (maquette
 * « histoire », validée). Ce que ce fichier protégeait reste protégé : sortie à t = 0, aucune avance
 * toute seule (R19), le retour en arrière, aucun état sans issue, C7.
 * ═══════════════════════════════════════════════════════════════════════════════════════════
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ORDRE_TABLEAUX, sequenceDuDocument } from '@pierre/partage/ouverture';
import { enonceUnePerte } from '@partage/ton/index.js';
import { EcranOuverture } from '@client/ecrans/EcranOuverture';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';

import { lireJson, servicesDeTest } from '../configuration/preparation.js';
import { exigerCibles64 } from './exigences-ecrans.js';

const SEQUENCE = sequenceDuDocument(lireJson('contenu/monde/ouverture.json'));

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

function monter(proprietes: Parameters<typeof EcranOuverture>[0] = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <FournisseurJeu valeur={{ services: services(), magasin: creerMagasin() }}>
        <EcranOuverture {...proprietes} />
      </FournisseurJeu>
    </QueryClientProvider>
  );
}

/**
 * Le réseau est coupé, et c'est le PIRE cas, pas une commodité.
 *
 * Un test composant qui appelle vraiment `fetch` teste le serveur. Ici on répond 404 à tout :
 * aucun décor n'arrive. La séquence doit rester lisible et sortable malgré tout. Sans ce bouchon, la suite passerait aussi, mais en
 * ne prouvant rien de cette propriété-là, et en semant des `ECONNREFUSED` dans le rapport.
 */
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('', { status: 404 })))
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('D35 — la séquence est passable au tap dès la première seconde', () => {
  it('porte sa prise de sortie DANS LE DOM au premier rendu, à t = 0 ms', () => {
    // Aucun `act` supplémentaire, aucun timer avancé, aucun `await` : c'est le tout premier
    // rendu qu'on inspecte. Si la sortie n'y est pas, `passableDesMs = 0` est un mensonge.
    monter({ sequence: SEQUENCE });
    expect(document.querySelector('[data-passer="ouverture"]')).not.toBeNull();
    expect(document.querySelector('[data-ecran="ouverture"]')?.getAttribute('data-passable-des-ms'))
      .toBe('0');
  });

  it('rend la main au premier tap sur « Passer l’histoire », depuis la PREMIÈRE scène', () => {
    const fins: boolean[] = [];
    monter({ sequence: SEQUENCE, surFin: (passee) => fins.push(passee) });

    fireEvent.click(document.querySelector('[data-passer="ouverture"]')!);

    expect(fins).toEqual([true]);
  });

  it('n’appelle `surFin` qu’une seule fois, même sur deux gestes rapprochés', () => {
    const fins: boolean[] = [];
    monter({ sequence: SEQUENCE, surFin: (passee) => fins.push(passee) });
    const passer = document.querySelector('[data-passer="ouverture"]')!;
    fireEvent.click(passer);
    fireEvent.click(passer);
    expect(fins).toHaveLength(1);
  });
});

/** Le même texte qu'à l'écran : l'espace qui précède « ! ? : » ne se coupe pas. */
const lie = (texte: string): string => texte.replace(/ (?=[!?:;»])/gu, '\u00A0');
const ecran = (): Element => document.querySelector('[data-ecran="ouverture"]')!;
const scene = (): string | null => ecran().getAttribute('data-tableau-courant');
const phrase = (): string | null => document.querySelector('[data-texte-tableau]')?.textContent ?? null;
const suite = (): HTMLElement | null => document.querySelector('[data-suite="ouverture"]');
const toucher = (quoi: 'pierre' | 'gobi'): void => { fireEvent.click(document.querySelector(`[data-toucher="${quoi}"]`)!); };
const syllabe = (rang: number): void => { fireEvent.click(document.querySelector(`[data-syllabe-a-poser="${String(rang)}"]`)!); };

function reparerLesMots(): void {
  for (const mot of SEQUENCE.tableaux[1]!.mots) {
    expect(document.querySelector('[data-mot-a-reparer]')?.getAttribute('data-mot-a-reparer')).toBe(mot.mot);
    mot.syllabes.forEach((_, rang) => syllabe(rang));
    fireEvent.click(suite()!);
  }
}

describe('l’histoire se fait en trois scènes, et chaque scène attend le doigt', () => {
  it('se déroule dans l’ordre du récit, et la fin fait partir jouer', () => {
    const fins: boolean[] = [];
    monter({ sequence: SEQUENCE, surFin: (passee) => fins.push(passee) });
    const vues: (string | null)[] = [scene()];
    toucher('pierre');
    fireEvent.click(suite()!);
    vues.push(scene());
    reparerLesMots();
    fireEvent.click(suite()!);
    vues.push(scene());
    toucher('gobi');
    expect(fins, 'saluer Gobi ne fait pas encore partir').toEqual([]);
    fireEvent.click(suite()!);
    expect(vues).toEqual([...ORDRE_TABLEAUX]);
    // `false` : l'enfant a vu le récit en entier, il ne l'a pas sauté.
    expect(fins).toEqual([false]);
  });

  it('affiche les phrases du fichier livré, entières, avant et après chaque geste', () => {
    monter({ sequence: SEQUENCE });
    const [pierre, mots, gobi] = SEQUENCE.tableaux;
    expect(phrase()).toBe(lie(pierre!.texte));
    expect(document.querySelector('[data-geste-tableau="pierre"]')?.textContent).toBe(lie(pierre!.geste));
    expect(suite(), 'rien à passer tant que la Pierre n’est pas touchée').toBeNull();
    toucher('pierre');
    expect(phrase()).toBe(lie(pierre!.apres));
    fireEvent.click(suite()!);
    expect(phrase()).toBe(lie(mots!.texte));
    reparerLesMots();
    expect(phrase()).toBe(lie(mots!.apres));
    fireEvent.click(suite()!);
    expect(phrase()).toBe(lie(gobi!.texte));
    toucher('gobi');
    expect(phrase()).toBe(lie(gobi!.apres));
    expect(suite()?.textContent).toBe(lie(gobi!.suite));
  });

  it('la Pierre est déjà brisée quand l’enfant arrive ; il la touche, elle brille et les Éclats répondent (T104)', () => {
    monter({ sequence: SEQUENCE });
    const couleurs = (): string | null => document.querySelector('.ouverture-toile--pierre .ouverture-couleurs')!.getAttribute('data-visible');
    const aidee = (): string | null => document.querySelector('[data-aidee]')!.getAttribute('data-aidee');
    expect(phrase(), 'ce n’est pas l’enfant qui la casse').toContain('brisée');
    expect([couleurs(), aidee(), document.querySelectorAll('.ouverture-pierre__eclat').length]).toEqual(['non', 'non', 6]);
    toucher('pierre');
    expect([couleurs(), aidee()]).toEqual(['oui', 'oui']);
    expect(phrase(), 'son geste n’a rien abîmé').not.toMatch(/bris|Crac/u);
    expect(document.querySelector('[data-toucher="pierre"]')).toBeNull();
  });

  it('un mot réparé rend ses couleurs à son morceau de dessin, et à lui seul', () => {
    monter({ sequence: SEQUENCE });
    toucher('pierre');
    fireEvent.click(suite()!);
    const colores = (): string[] => [...document.querySelectorAll('[data-morceau][data-visible="oui"]')].map((zone) => zone.getAttribute('data-morceau')!);
    expect(colores()).toEqual([]);
    syllabe(0);
    expect(colores()).toEqual([]);
    syllabe(1);
    expect(colores()).toEqual(['arbre']);
    expect(phrase()).toBe(lie('C’est l’arbre ! Regarde, ses couleurs reviennent.'));
  });

  it('une syllabe posée trop tôt ne compte pas contre l’enfant : on lui dit quoi regarder', () => {
    monter({ sequence: SEQUENCE });
    toucher('pierre');
    fireEvent.click(suite()!);
    syllabe(1);
    expect(document.querySelector('[data-geste-tableau="mots"]')?.textContent).toBe(SEQUENCE.tableaux[1]!.geste);
    expect(document.querySelectorAll('[data-case="posee"]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-etat="echec"]')).toHaveLength(0);
    syllabe(0);
    expect(document.querySelector('[data-geste-tableau="mots"]')).toBeNull();
    expect(document.querySelectorAll('[data-case="posee"]')).toHaveLength(1);
  });

  it('la bonne syllabe n’est pas toujours du même côté', () => {
    expect(new Set(SEQUENCE.tableaux[1]!.mots.map((mot) => mot.ordre[0])).size).toBe(2);
  });
});

describe('l’histoire attend le lecteur — R19', () => {
  /*
   * « il faut enlever le chronomètre parce qu'on n'a pas le temps de lire, ça passe directement. On
   *   peut changer de panneau que si on a cliqué. » L'enfant qui LIT ne fait aucun geste : aucun
   * garde-fou d'un minuteur ne le protège. Il n'y a donc pas de minuteur.
   */
  it('rien ne bouge tant que l’enfant n’a pas touché, même très longtemps, avant comme après un geste', () => {
    vi.useFakeTimers();
    const fins: boolean[] = [];
    monter({ sequence: SEQUENCE, surFin: (passee) => fins.push(passee) });
    act(() => { vi.advanceTimersByTime(600_000); });
    expect([scene(), phrase()]).toEqual(['pierre', lie(SEQUENCE.tableaux[0]!.texte)]);
    toucher('pierre');
    act(() => { vi.advanceTimersByTime(600_000); });
    expect([scene(), phrase()]).toEqual(['pierre', lie(SEQUENCE.tableaux[0]!.apres)]);
    expect(fins).toEqual([]);
  });

  it('le petit bouton de retour ramène à la scène d’avant, et n’existe pas sur la première', () => {
    monter({ sequence: SEQUENCE });
    const retour = (): Element | null => document.querySelector('[data-retour="ouverture"]');
    expect(retour(), 'un retour à la première scène ne mènerait nulle part').toBeNull();
    toucher('pierre');
    fireEvent.click(suite()!);
    expect(scene()).toBe('mots');
    fireEvent.click(retour()!);
    expect(scene()).toBe('pierre');
    expect(document.querySelector('[data-toucher="pierre"]'), 'la scène se rejoue').not.toBeNull();
  });
});

describe('AUCUN ÉTAT SANS ISSUE — la règle dure du projet', () => {
  it('sans séquence chargée, l’écran reste utilisable et la sortie fonctionne', () => {
    const fins: boolean[] = [];
    monter({ sequence: null, surFin: (passee) => fins.push(passee) });
    expect(suite()).not.toBeNull();
    fireEvent.click(suite()!);
    expect(fins).toEqual([false]);
  });

  it('la sortie reste là dans les trois scènes', () => {
    monter({ sequence: SEQUENCE });
    const passer = (): Element | null => document.querySelector('[data-passer="ouverture"]');
    expect(passer()).not.toBeNull();
    toucher('pierre');
    fireEvent.click(suite()!);
    expect(passer()).not.toBeNull();
    reparerLesMots();
    fireEvent.click(suite()!);
    expect(scene()).toBe('gobi');
    expect(passer()).not.toBeNull();
  });

  it('est rejouable : un second montage repart de la première scène', () => {
    const premier = monter({ sequence: SEQUENCE });
    toucher('pierre');
    fireEvent.click(suite()!);
    expect(scene()).toBe('mots');
    premier.unmount();
    monter({ sequence: SEQUENCE });
    expect(scene()).toBe('pierre');
  });

  it('toutes les cibles déclarent leurs 64 px (R16)', () => {
    monter({ sequence: SEQUENCE });
    expect(document.querySelectorAll('button').length, 'la première scène a des boutons').toBeGreaterThan(0);
    exigerCibles64('ouverture · pierre', document.body);
    toucher('pierre');
    fireEvent.click(suite()!);
    expect(scene(), 'la seconde mesure porte bien sur la scène suivante').toBe('mots');
    expect(document.querySelectorAll('button').length, 'la deuxième scène a des boutons').toBeGreaterThan(0);
    exigerCibles64('ouverture · mots', document.body);
  });
});

describe('C7 — le récit lui-même dit ce que l’enfant peut rendre', () => {
  it('aucune phrase n’énonce une perte sans ce que l’enfant peut faire, dit aussitôt après', () => {
    // « Crac ! La Pierre s’est brisée… » (maquette validée) constate la perte : c'est la prémisse du
    // monde. Elle n'est recevable que parce que la scène suivante dit « Toi, tu sais lire ».
    SEQUENCE.tableaux.forEach((tableau, rang) => {
      const ensuite = SEQUENCE.tableaux[rang + 1]?.texte ?? '';
      for (const lue of [tableau.texte, tableau.geste, `${tableau.apres} ${tableau.suite} ${ensuite}`]) {
        const faute = enonceUnePerte(lue);
        expect(faute, `« ${lue} » → ${String(faute?.remede)}`).toBeNull();
      }
    });
  });

  it('le récit pose bien la perte, puis le pouvoir de lire', () => {
    const recit = SEQUENCE.tableaux.flatMap((tableau) => [tableau.texte, tableau.apres]).join(' ');
    expect(recit).toMatch(/brisée[\s\S]*tu sais lire/u);
    expect(recit).toMatch(/les couleurs aussi[\s\S]*c’est ton pouvoir/u);
  });
});
