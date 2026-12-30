/**
 * T81 — après une erreur, Gobi dit quoi regarder. Moteurs `tri`, `eclair`, `chrono`, `chemin`, `grave`.
 *
 * Tous les exercices LIVRÉS, et toutes les mauvaises réponses que l'écran laisse donner : chaque refus
 * passe par le vrai réducteur, jamais par un refus fabriqué. Une phrase pour chacun, courte, aux mots
 * permis, sans la bonne réponse, et VRAIE : ce qu'elle affirme est revérifié ici par un autre chemin
 * (les lettres du mot, ou sa prononciation notée à la main dans `SONS`).
 */
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ContexteMoteur, Exercice, Habillage } from '@pierre/partage';
import { creerAlea } from '@partage/alea';
import { moteurTri } from '@partage/moteurs/tri/moteur';
import { moteurEclair } from '@partage/moteurs/eclair/moteur';
import { moteurChrono } from '@partage/moteurs/chrono/moteur';
import { moteurChemin } from '@partage/moteurs/chemin/moteur';
import { moteurGrave } from '@partage/moteurs/grave/moteur';
import { expliquerRefusTri } from '@partage/moteurs/tri/explication';
import { expliquerRefusEclair } from '@partage/moteurs/eclair/explication';
import { expliquerRefusChrono } from '@partage/moteurs/chrono/explication';
import { expliquerRefusChemin } from '@partage/moteurs/chemin/explication';
import { expliquerRefusGrave } from '@partage/moteurs/grave/explication';
import { preparerPlateauChemin } from '@partage/moteurs/chemin/plateau';
import type { ContenuTri } from '@partage/moteurs/tri/types';
import type { ContenuEclair } from '@partage/moteurs/eclair/types';
import type { ContenuChrono } from '@partage/moteurs/chrono/types';
import type { ContenuChemin } from '@partage/moteurs/chemin/types';
import type { ContenuGrave } from '@partage/moteurs/grave/types';
import { estAuLexique, estUnNomDuMonde } from '../../scripts/generer-phonologie.mjs';
import { aleaDeTest, horlogeDeTest, lireJson } from '../configuration/preparation.js';
import { MOTS_DE_GOBI } from '../configuration/mots-de-gobi.js';

const habillage = {} as Habillage;

function exercices<T>(moteur: string): readonly { readonly nom: string; readonly contenu: T }[] {
  return readdirSync('contenu/exercices', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ nom: f.replace(/\\/gu, '/'), exercice: lireJson<Exercice>(`contenu/exercices/${f}`) }))
    .filter(({ exercice }) => String(exercice.jeu.moteur) === moteur)
    .map(({ nom, exercice }) => ({ nom, contenu: exercice.jeu.contenu as T }));
}

interface Cas {
  readonly ou: string;
  readonly texte: string;
  /** Ce qui ne doit jamais se lire dans la phrase : le bon panier, le bon mot, la bonne lettre. */
  readonly secret: readonly string[];
  /** Les textes de l'exercice : leurs mots sont permis dans la phrase. */
  readonly exercice: string;
}

/** La prononciation de chaque mot trié ou suivi selon un SON, notée à la main. `~` : voyelle nasale. */
const SONS: Readonly<Record<string, string>> = {
  main: 'm e~', pont: 'p o~', gant: 'g a~', trou: 't r u', noir: 'n w a r', chat: 'S a', photo: 'f o t o', coq: 'k o k',
  fille: 'f i j', ville: 'v i l', montagne: 'm o~ t a J',
  lapin: 'l a p e~', sapin: 's a p e~', matin: 'm a t e~', raisin: 'r e z e~', bain: 'b e~', jardin: 'Z a r d e~',
  pain: 'p e~', copain: 'k o p e~', dinde: 'd e~ d',
  mouton: 'm u t o~', melon: 'm @ l o~', bouton: 'b u t o~', savon: 's a v o~', rond: 'r o~', ballon: 'b a l o~',
  citron: 's i t r o~', maison: 'm e z o~', cochon: 'k o S o~', bonbon: 'b o~ b o~',
  dent: 'd a~', vent: 'v a~', grand: 'g r a~', orange: 'o r a~ Z', viande: 'v j a~ d',
  loup: 'l u', jour: 'Z u r', boule: 'b u l', four: 'f u r', cour: 'k u r', poule: 'p u l', tour: 't u r', route: 'r u t',
  roi: 'r w a', soir: 's w a r', noix: 'n w a', toit: 't w a', poire: 'p w a r',
  cheval: 'S @ v a l', chaise: 'S E z', phrase: 'f r a z', bouche: 'b u S', mouche: 'm u S', vache: 'v a S',
  phare: 'f a r', dauphin: 'd o f e~', phoque: 'f o k', téléphone: 't e l e f o n', éléphant: 'e l e f a~',
  quille: 'k i j', queue: 'k 2', musique: 'm y z i k', quatre: 'k a t r',
  bille: 'b i j', famille: 'f a m i j', vanille: 'v a n i j', chenille: 'S @ n i j',
  ligne: 'l i J', signe: 's i J', agneau: 'a J o', champignon: 'S a~ p i J o~',
  pile: 'p i l', fil: 'f i l', facile: 'f a s i l', île: 'i l', mille: 'm i l',
  balle: 'b a l', salle: 's a l', colle: 'k o l',
};
/** Le son que font ces lettres dans ces mots-là. */
const SON_DES_LETTRES: Readonly<Record<string, string>> = {
  ain: 'e~', in: 'e~', on: 'o~', an: 'a~', en: 'a~', ou: 'u', oi: 'w a', ch: 'S', ph: 'f', qu: 'k', ill: 'j', gn: 'J',
};
const sonsDe = (mot: string): string => {
  const sons = SONS[mot.toLocaleLowerCase('fr-FR')];
  if (sons === undefined) throw new Error(`« ${mot} » n'a pas sa prononciation dans SONS`);
  return ` ${sons} `;
};
const dernierSon = (mot: string): string => sonsDe(mot).trim().split(' ').at(-1) ?? '';
const sansAccent = (texte: string): string => texte.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();

/** Ce que la phrase affirme, revérifié. Rend le nombre d'affirmations contrôlées. */
function affirmationsVraies(texte: string): number {
  let vues = 0;
  const verifier = (motif: RegExp, juge: (...groupes: string[]) => boolean): void => {
    const trouve = motif.exec(texte);
    if (trouve === null) return;
    vues += 1;
    expect(juge(...trouve.slice(1)), texte).toBe(true);
  };
  verifier(/^(?:Dans|Lis) « (.+?) ».*Il n’y a pas de ([a-z])\.$/u, (mot, lettre) => !sansAccent(mot ?? '').includes(lettre ?? ''));
  verifier(/^Dans « (.+?) », il n’y a pas de (.+)\.$/u, (mot, lettres) => !(mot ?? '').includes(lettres ?? ''));
  verifier(/« (.+?) »[,.] [Jj]e lis un ([a-z])\b/u, (mot, lettre) => (mot ?? '').includes(lettre ?? '?'));
  verifier(/^Regarde la fin de « (.+?) ». Je lis (?:un )?([a-z]+)\.$/u, (mot, fin) => (mot ?? '').endsWith(fin ?? '?'));
  verifier(/^Regarde la fin de « (.+?) ». Je lis (?:un )?([a-z]+), pas (?:un )?([a-z]+)\.$/u,
    (mot, fin, pas) => (mot ?? '').endsWith(fin ?? '?') && !(mot ?? '').endsWith(pas ?? ''));
  verifier(/^Dans « (.+?) », je lis ([a-z]+)\. « (.+?) » n’a pas ce son\.$/u, (mot, lettres, autre) => {
    const son = ` ${SON_DES_LETTRES[lettres ?? ''] ?? '?'} `;
    return (mot ?? '').includes(lettres ?? '?') && sonsDe(mot ?? '').includes(son) && !sonsDe(autre ?? '').includes(son);
  });
  verifier(/^Lis « (.+?) » et « (.+?) ». La fin n’a pas le même son\.$/u, (a, b) => dernierSon(a ?? '') !== dernierSon(b ?? ''));
  verifier(/^Lis « (.+?) » et « (.+?) ». La fin a le même son\.$/u, (a, b) => a !== b && dernierSon(a ?? '') === dernierSon(b ?? ''));
  verifier(/petit mot « (.+?) ». Il y en a plus d’un\.$/u, (mot) => ['les', 'des'].includes(mot ?? ''));
  verifier(/petit mot « (.+?) ». Il n’y en a pas deux\.$/u, (mot) => ['un', 'une', 'le', 'la'].includes(mot ?? ''));
  verifier(/petit mot « (.+?) ». « (.+?) » ne va pas avec\.$/u, (mot, adjectif) => (mot === 'un' && adjectif === 'Grande') || (mot === 'une' && adjectif === 'Grand'));
  verifier(/début de « (.+?) ». Il n’y a pas de majuscule\.$/u, (mot) => /^\p{Ll}/u.test(mot ?? ''));
  verifier(/début de « (.+?) ». Je vois une majuscule\.$/u, (mot) => /^\p{Lu}/u.test(mot ?? ''));
  verifier(/^Relis « (.+?) ». Ce n’est pas une couleur\.$/u, (mot) => ['pomme', 'poire', 'banane', 'table', 'nappe'].includes(mot ?? ''));
  verifier(/^Relis « (.+?) ». C’est une couleur\.$/u, (mot) => ['rouge', 'bleu', 'jaune', 'vert', 'rose', 'violet', 'orange'].includes(mot ?? ''));
  verifier(/^Relis « (.+?) ». Ce n’est pas un animal\.$/u, (mot) => ['poire', 'prune', 'citron', 'raisin'].includes(mot ?? ''));
  verifier(/^Relis « (.+?) ». Ce n’est pas un fruit\.$/u, (mot) => ['taupe', 'hibou', 'renard', 'chèvre'].includes(mot ?? ''));
  verifier(/^Relis « (.+?) ». Ce n’est pas le nom d’un objet\.$/u, (mot) => ['passer', 'voir', 'dire', 'chaud', 'gros', 'petit'].includes(mot ?? ''));
  return vues;
}

/** Une question ne peut pas être fausse ; ces phrases-là se vérifient cas par cas dans leur moteur. */
const estUneQuestion = (texte: string): boolean => texte.endsWith('?');

function verifierLesPhrases(cas: readonly Cas[]): void {
  const horsListe = new Map<string, string>();
  for (const { ou, texte, secret, exercice } of cas) {
    expect(texte.length, `${ou} : ${texte}`).toBeLessThanOrEqual(60);
    expect(texte, ou).toMatch(/^[\p{Lu}«].*[.?]$/u);
    expect(texte, ou).not.toMatch(/undefined|null|\bfau(?:x|sse)\b|erreur|raté|mauvais|perdu/iu);
    // Le contenu mêle ' et ’ ; la phrase n'emploie que l'apostrophe typographique.
    expect(texte, ou).not.toContain("'");
    for (const mot of secret) expect(texte.toLocaleLowerCase('fr-FR'), `${ou} donne la réponse`).not.toContain(mot.toLocaleLowerCase('fr-FR'));
    const permis = new Set(exercice.toLocaleLowerCase('fr-FR').match(/\p{L}+/gu) ?? []);
    // Un mot cité entre guillemets, ou les lettres que Gobi montre (« je lis ain »), ne sont pas ses mots.
    for (const mot of texte.replace(/«[^»]*»/gu, ' ').replace(/[Jj]e lis [a-z]+/gu, ' ').replace(/, pas (?:eau|o)\./u, ' ').replace(/\b\p{L}{1,2}’/giu, ' ').match(/\p{L}{2,}/gu) ?? []) {
      if (!estAuLexique(mot) && !estUnNomDuMonde(mot) && !MOTS_DE_GOBI.includes(mot.toLowerCase()) && !permis.has(mot.toLowerCase())) {
        horsListe.set(mot.toLowerCase(), texte);
      }
    }
  }
  expect([...horsListe], 'mots hors de la liste CE1').toEqual([]);
}

const contexteNeuf = (graine = 1): ContexteMoteur => ({ alea: graine === 1 ? aleaDeTest() : creerAlea(graine), horloge: horlogeDeTest() });

// ---------------------------------------------------------------------------------------------- tri

describe('T81 — tri', () => {
  const cas: (Cas & { readonly allumees: readonly (readonly [number, number])[]; readonly mot: string })[] = [];
  for (const { nom, contenu } of exercices<ContenuTri>('tri')) {
    const contexte = contexteNeuf();
    const depart = moteurTri.creerEtat({ contenu, habillage, ...contexte });
    for (const element of contenu.elements) for (const receptacle of contenu.receptacles) {
      if (receptacle.id === element.receptacleAttendu) continue;
      const etat = moteurTri.reduire(depart, { type: 'deposer', element: element.id, receptacle: receptacle.id }, contexte);
      const explication = expliquerRefusTri(etat);
      if (explication === null) throw new Error(`${nom} : ${element.libelle} sans phrase`);
      const bon = contenu.receptacles.find((r) => r.id === element.receptacleAttendu);
      cas.push({
        ou: `${nom} : « ${element.libelle} » dans « ${receptacle.critere} »`,
        texte: explication.texte, allumees: explication.allumees, mot: element.libelle,
        secret: [bon?.libelle ?? '', ...(bon !== undefined && bon.critere.length > 6 ? [bon.critere] : [])],
        exercice: JSON.stringify(contenu),
      });
    }
  }

  it('dit une phrase courte, aux mots permis, sans donner le bon panier, pour chaque mot et chaque panier', () => {
    expect(cas.length).toBeGreaterThan(250);
    verifierLesPhrases(cas);
  });

  it('chaque phrase est une question ou une affirmation vraie de ce mot', () => {
    for (const { ou, texte } of cas) {
      if (estUneQuestion(texte)) continue;
      // Les phrases sur une phrase entière : une question a un mot qui interroge, l'autre n'en a pas.
      if (/On cherche une réponse\.$/u.test(texte)) expect(ou, ou).toMatch(/« (?:Où|Qui|Quand|Est-ce que) .*» dans « pas une question/u);
      else if (/Il n’y en a pas\.$/u.test(texte)) expect(ou, ou).not.toMatch(/: « (?:Où|Qui|Quand|Est-ce que) /u);
      else expect(affirmationsVraies(texte), `${ou} : affirmation non vérifiée « ${texte} »`).toBeGreaterThan(0);
    }
  });

  it('pour le temps d’un verbe, la phrase se relit avec le mot choisi et la fin du verbe s’allume', () => {
    const du = (ou: string) => cas.find((c) => c.ou.endsWith(ou))!;
    const lu = (ou: string): readonly [string, readonly string[]] => { const c = du(ou); return [c.texte, c.allumees.map(([a, b]) => c.mot.slice(a, b))]; };
    expect(lu('« tu marchais » dans « demain »')).toEqual(['« Demain, tu marchais ». Est-ce que cela va ?', ['ais']]);
    expect(lu('« nous jouerons » dans « hier »')).toEqual(['« Hier, nous jouerons ». Est-ce que cela va ?', ['erons']]);
    expect(lu('« ils dansent » dans « hier »')[1]).toEqual(['ent']);
    // Être et avoir changent tout entiers : le verbe s'allume en entier, sans le petit mot.
    expect(lu('« j’étais petit » dans « demain »')[1]).toEqual(['étais']);
    expect(lu('« je serai à l’école » dans « hier »')[1]).toEqual(['serai']);
  });

  it('aucun exercice livré ne tombe sur la phrase de secours', () => {
    expect(cas.filter(({ texte }) => /ici \?$|^Relis bien|lettre par lettre\.$/u.test(texte)).map(({ ou }) => ou)).toEqual([]);
  });

  it('les lettres allumées sont dans le mot, et ce sont celles que la phrase nomme', () => {
    for (const { ou, mot, texte, allumees } of cas) {
      const lues = allumees.map(([debut, fin]) => mot.slice(debut, fin));
      expect(lues.every((l) => l !== ''), ou).toBe(true);
      const nommee = /[Jj]e lis (?:un )?([a-z]+)/u.exec(texte)?.[1];
      if (nommee !== undefined) expect(new Set(lues), ou).toEqual(new Set([nommee]));
    }
  });

  it('une règle inconnue reçoit une phrase simple, jamais une affirmation devinée', () => {
    const contenu = lireJson<Exercice>('contenu/exercices/clairiere/paniers-voyelles-01.json').jeu.contenu as ContenuTri;
    const inconnu: ContenuTri = { ...contenu, receptacles: contenu.receptacles.map((r) => ({ ...r, critere: `règle ${r.id}` })) };
    const contexte = contexteNeuf();
    const etat = moteurTri.reduire(moteurTri.creerEtat({ contenu: inconnu, habillage, ...contexte }),
      { type: 'deposer', element: 'mot-midi', receptacle: 'panier-du-a' }, contexte);
    expect(expliquerRefusTri(etat)).toEqual({ texte: 'Relis « midi ». Que cherche-t-on ici ?', allumees: [] });
  });
});

// ------------------------------------------------------------------------------------------- éclair

describe('T81 — éclair', () => {
  const cas: Cas[] = [];
  for (const { nom, contenu } of exercices<ContenuEclair>('eclair')) {
    const contexte = contexteNeuf();
    let etat = moteurEclair.creerEtat({ contenu, habillage, ...contexte });
    for (const consigne of contenu.consignes) {
      for (const option of consigne.options.filter((id) => id !== consigne.reponse)) {
        const refuse = moteurEclair.reduire(etat, { type: 'repondre', option }, contexte);
        const explication = expliquerRefusEclair(contenu, refuse);
        if (explication === null) throw new Error(`${nom} : ${option} sans phrase`);
        const libelle = contenu.options.find((o) => o.id === option)?.libelle ?? '';
        const bon = contenu.options.find((o) => o.id === consigne.reponse)?.libelle ?? '';
        cas.push({
          ou: `${nom} : ${consigne.mot}, ${libelle}`, texte: explication.texte, exercice: JSON.stringify(contenu),
          secret: bon === consigne.mot ? [`« ${bon} »`] : [`pas de ${bon}.`],
        });
        if (/^Dans/u.test(explication.texte)) {
          expect(affirmationsVraies(explication.texte)).toBeGreaterThan(0);
          expect(explication.comparaison).toBeNull();
          continue;
        }
        // Les deux mots, et les lettres qui changent : hors d'elles, ils sont identiques.
        const { lu, touche } = explication.comparaison ?? { lu: null, touche: null };
        expect([lu?.mot, touche?.mot]).toEqual([consigne.mot, libelle]);
        const autour = (m: NonNullable<typeof lu>): string => `${m.mot.slice(0, m.allume[0])}|${m.mot.slice(m.allume[1])}`;
        if (lu !== null && touche !== null) expect(autour(lu)).toBe(autour(touche));
        if (/le début des deux mots/u.test(explication.texte)) expect(libelle.at(0)).not.toBe(consigne.mot.at(0));
        else if (/la fin des deux mots/u.test(explication.texte)) expect(libelle.at(-1)).not.toBe(consigne.mot.at(-1));
        else expect(explication.texte).toMatch(/Regarde bien chaque lettre\.$/u);
      }
      etat = moteurEclair.reduire(etat, { type: 'repondre', option: consigne.reponse }, contexte);
      // T88 — un mot déjà trouvé reste dans le noir : touché, il reçoit une vraie phrase lui aussi.
      const suivante = contenu.consignes[etat.indexEtape];
      const libelleTrouve = contenu.options.find((o) => o.id === consigne.reponse)?.libelle ?? '';
      const chercheUnMot = contenu.options.find((o) => o.id === suivante?.reponse)?.libelle === suivante?.mot;
      if (suivante !== undefined && chercheUnMot && libelleTrouve !== suivante.mot) {
        const retouche = moteurEclair.reduire(etat, { type: 'repondre', option: consigne.reponse }, contexte);
        const phrase = expliquerRefusEclair(contenu, retouche);
        expect(phrase?.texte).toContain(`Ce n’est pas « ${libelleTrouve} ». Regarde`);
        expect(phrase?.comparaison?.touche.mot).toBe(libelleTrouve);
      }
    }
  }

  it('dit une phrase courte et vraie pour chaque mauvaise réponse, sans redire le bon mot', () => {
    expect(cas.length).toBeGreaterThan(60);
    verifierLesPhrases(cas);
  });
});

// ------------------------------------------------------------------------------------------- chrono

describe('T81 — chrono', () => {
  /** Qui agit dans chaque image attendue, noté à la main. Absente : personne, donc la phrase simple. */
  const QUI: Readonly<Record<string, string>> = {
    'echo-2': 'Bulle', 'echo-3': 'Bulle', 'echo-5': 'Bulle',
    'corde-2': 'Gobi', 'corde-3': 'Roc', 'corde-4': 'Gobi', 'corde-5': 'Roc',
    'vignette-seau': 'Gobi', 'vignette-montre': 'Gobi', 'vignette-caillou': 'Plume', 'vignette-danse': 'Plume',
    'vignette-cahier-ouvert': 'Gobi', 'vignette-papa-aide': 'Papa', 'vignette-troisieme-cube': 'Papa', 'vignette-trois-cubes': 'Gobi',
    'vignette-cahier-range': 'Gobi', 'vignette-lit': 'Gobi', 'vignette-fleur-arrosee': 'Gobi',
    'livre-2': 'Filou', 'livre-3': 'Filou', 'livre-4': 'Filou', 'livre-5': 'Filou',
    'lettre-2': 'Plume', 'lettre-3': 'Plume', 'lettre-5': 'Gobi',
    'vignette-bol-range': 'Gobi', 'vignette-panier-porte': 'Gobi', 'vignette-pot-feu': 'Gobi',
    'vignette-balle-lancee': 'la dame', 'vignette-balle-rapportee': 'le chien',
    'soupe-2': 'Roc', 'soupe-3': 'Roc', 'soupe-5': 'Roc', 'carte-2': 'Filou', 'carte-3': 'Filou',
    'vignette-cochon-court': 'le cochon', 'vignette-pierre-soulevee': 'Gobi',
    'train-3': 'Gobi', 'train-5': 'Gobi', 'fer-2': 'Roc', 'fer-4': 'Roc',
    'velo-3': 'Filou', 'velo-4': 'Roc', 'velo-5': 'Filou', 'avion-2': 'Plume', 'avion-3': 'Plume',
  };
  const cas: Cas[] = [];
  for (const { nom, contenu } of exercices<ContenuChrono>('chrono')) {
    const contexte = contexteNeuf();
    let etat = moteurChrono.creerEtat({ contenu, habillage, ...contexte });
    for (const consigne of contenu.consignes) for (const [rang, attendue] of consigne.ordre.entries()) {
      for (const vignette of consigne.ordre.slice(rang + 1)) {
        const texte = expliquerRefusChrono(contenu, moteurChrono.reduire(etat, { type: 'numeroter', vignette }, contexte));
        if (texte === null) throw new Error(`${nom} : ${vignette} sans phrase`);
        const libelle = (id: string): string => contenu.vignettes.find((v) => v.id === id)?.libelle ?? '';
        cas.push({ ou: `${nom} : ${vignette} avant ${attendue}`, texte, secret: [libelle(attendue)], exercice: JSON.stringify(contenu) });
        const deLaFille = nom.includes('fresque-chrono-01') && attendue === 'vignette-balle-lancee';
        const qui = deLaFille ? 'la fille' : QUI[attendue];
        if (rang === 0) expect(texte).toBe('L’histoire ne commence pas là. Cherche le début.');
        else if (qui !== undefined) expect(texte, `${nom} : ${libelle(attendue)}`).toMatch(new RegExp(`Avant cela, que fait ${qui} \\?$`, 'u'));
        else expect(texte, `${nom} : ${libelle(attendue)}`).toMatch(/Avant cela, il y a une autre (?:image|phrase)\.$/u);
        expect(texte.startsWith('Le soir vient après.'), texte).toBe(rang > 0 && libelle(vignette).startsWith('Le soir'));
      }
      etat = moteurChrono.reduire(etat, { type: 'numeroter', vignette: attendue }, contexte);
    }
  }

  it('dit ce qui manque avant, avec celui qui agit vraiment à ce moment-là', () => {
    expect(cas.length).toBeGreaterThan(140);
    verifierLesPhrases(cas);
  });
});

// ------------------------------------------------------------------------------------------- chemin

describe('T81 — chemin', () => {
  const cas: Cas[] = [];
  const bienMaisPlusTard = new Set<string>();
  // Les mots changent de case à chaque partie (T77) : plusieurs parties, pour rencontrer les voisins.
  for (const { nom, contenu } of exercices<ContenuChemin>('chemin')) for (let graine = 1; graine <= 40; graine += 1) {
    const contexte = contexteNeuf(graine);
    let etat = moteurChemin.creerEtat({ contenu, habillage, ...contexte });
    const partie = { ...contenu, cases: etat.cases };
    for (const [index, consigne] of contenu.consignes.entries()) for (const attendue of consigne.parcours) {
      const affichees = preparerPlateauChemin(partie, index).cases;
      for (const { id, libelle } of affichees) {
        if (id === attendue || etat.visiteesEtape.includes(id) || id === etat.position) continue;
        const refuse = moteurChemin.reduire(etat, { type: 'avancer', caseVisee: id }, contexte);
        const texte = expliquerRefusChemin(partie, refuse);
        if (texte === null) throw new Error(`${nom} : ${libelle} sans phrase`);
        const bonne = contenu.cases.find((c) => c.id === attendue)?.libelle ?? '';
        cas.push({ ou: `${nom} : ${consigne.texte} → ${libelle}`, texte, secret: [`« ${bonne} »`], exercice: JSON.stringify(contenu) });
        const voisine = etat.cases.find((c) => c.id === etat.position)?.voisines.includes(id) === true;
        expect(texte === 'Va d’abord sur une case jaune.', `${nom} : ${libelle}`).toBe(!voisine);
        if (!voisine) continue;
        const duChemin = consigne.parcours.includes(id);
        if (/va bien\./u.test(texte)) { expect(duChemin).toBe(true); bienMaisPlusTard.add(nom); }
        else if (/^Avant cela/u.test(texte)) expect(duChemin).toBe(true);
        else if (/^C’est une autre histoire/u.test(texte)) expect(duChemin).toBe(false);
        else if (/tout haut\. Écoute bien la fin\.$/u.test(texte)) expect(libelle).toBe('fille');
        else expect(affirmationsVraies(texte), `${nom} : ${libelle} : « ${texte} »`).toBeGreaterThan(0);
      }
      etat = moteurChemin.reduire(etat, { type: 'avancer', caseVisee: attendue }, contexte);
    }
  }

  it('dit une phrase courte et vraie pour chaque case touchée à tort', () => {
    // T88 : un mot qui suit la règle n'est plus jamais refusé, dans aucune partie de ces quarante-là.
    expect([...bienMaisPlusTard]).toEqual([]);
    expect(cas.length).toBeGreaterThan(1000);
    // « case » n'est pas dans la liste CE1 : c'est le mot du parent (« Va d'abord sur une case jaune. »).
    verifierLesPhrases(cas.map((un) => ({ ...un, exercice: `${un.exercice} case` })));
  });
});

// -------------------------------------------------------------------------------------------- grave

describe('T81 — grave', () => {
  const cas: Cas[] = [];
  for (const { nom, contenu } of exercices<ContenuGrave>('grave')) {
    const contexte = contexteNeuf();
    let etat = moteurGrave.creerEtat({ contenu, habillage, ...contexte });
    for (const consigne of contenu.consignes) for (const trou of consigne.trous) {
      for (const lettre of contenu.clavier.filter((l) => l !== trou.attendu)) {
        const explication = expliquerRefusGrave(contenu, moteurGrave.reduire(etat, { type: 'graver', lettre }, contexte));
        if (explication === null) throw new Error(`${nom} : ${lettre} sans phrase`);
        const { texte } = explication;
        cas.push({ ou: `${nom} : ${consigne.mot}, ${lettre}`, texte, secret: [`« ${consigne.mot} »`], exercice: JSON.stringify(contenu) });
        expect(explication.trou).toBe(trou.id);
        const avant = consigne.mot.slice(0, trou.position);
        const apres = consigne.mot.slice(trou.position + trou.attendu.length);
        expect(texte).toContain(`Cela fait « ${avant}${lettre}${apres} ».`);
        expect(/pas le bon début/u.test(texte)).toBe(avant === '');
        expect(/pas la bonne fin/u.test(texte)).toBe(apres === '');
      }
      etat = moteurGrave.reduire(etat, { type: 'graver', lettre: trou.attendu }, contexte);
    }
  }

  it('montre le mot obtenu et dit où regarder, pour chaque mauvaise lettre', () => {
    expect(cas.length).toBeGreaterThan(50);
    verifierLesPhrases(cas);
  });
});

it('sans refus, Gobi ne dit rien', () => {
  const contexte = contexteNeuf();
  const contenu = exercices<ContenuTri>('tri')[0]?.contenu as ContenuTri;
  expect(expliquerRefusTri(moteurTri.creerEtat({ contenu, habillage, ...contexte }))).toBeNull();
});
