// Résolution de l'aide Gobi, côté coquille.
//
// Une consigne et un conseil sont deux messages différents. La consigne est audible grâce à
// son clip narrateur ; l'aide donne une stratégie par `CodeAideGobi` et ne détourne jamais ce
// clip. Les cinq stratégies génériques possèdent leur propre clip Gobi.
import type { AideProposee, CleAudio, CodeAideGobi, CodeMoteur } from '@pierre/partage';
import aidesGobi from './aides-gobi.json' with { type: 'json' };

/** L'étape telle que `EcranNoeud` la présente : un identifiant et un texte lisible. */
export interface EtapeLisible {
  readonly id: string;
  readonly texte: string;
}

/**
 * D'où vient le texte que la bulle montre. **Publié dans le DOM** (`data-aide-source`).
 *
 * `manquant` est la seule valeur qui ne doit jamais apparaître : elle nomme l'état où une
 * aide est proposée et où personne n'a su dire quoi. Elle existe pour être COMPTÉE — un état
 * qui n'a pas de nom ne peut pas être mesuré, et c'est faute de nom que celui-ci a vécu.
 */
export type SourceTexteAide = 'strategie' | 'manquant';

export interface AideResolue {
  /** Ce que la bulle affiche. `null` seulement si aucune aide. */
  readonly texte: string | null;
  /** La clé de manifeste du clip qui dit `texte`. `null` : D42 masque le bouton. */
  readonly cle: CleAudio | null;
  readonly source: SourceTexteAide | null;
}

const AUCUNE: AideResolue = { texte: null, cle: null, source: null };

/**
 * Une aide ne réénonce jamais la consigne. Ces cinq phrases donnent une façon de chercher,
 * tandis que la consigne, elle, conserve son clip narrateur dans la barre du haut.
 *
 * Les cinq clips Gobi correspondants portent la même clé stable que leur code d'aide.
 */
export const STRATEGIE_PAR_CODE: Readonly<Record<CodeAideGobi, string>> = {
  ...aidesGobi
};

function strategieParticuliere(aide: AideProposee): string {
  if (aide.texte === null || aide.texte === '') {
    return STRATEGIE_PAR_CODE[aide.code];
  }

  // `trace` fournit seulement « la grande barre » : en faire une phrase donne une action
  // faisable. `libre`, lui, fournit déjà sa phrase d'autorisation complète.
  if (aide.texte.startsWith('Ici,')) {
    return aide.texte;
  }
  // Certains moteurs, notamment `place`, fournissent déjà un vrai conseil en deux phrases.
  // Le préfixer produisait « Commence par Cherche… .. » : majuscule interne et double point.
  if (/[.!?…]$/.test(aide.texte.trim())) {
    return aide.texte.trim();
  }
  return aide.code === 'montre-cible'
    ? `Je te montre ${aide.texte}.`
    : `Commence par ${aide.texte}.`;
}

/**
 * Résout l'aide du moteur en (texte affiché, clip qui le dit).
 *
 * TROIS CAS, ET AUCUN REPLI SILENCIEUX :
 *
 *   1. le moteur a un repère particulier (`trace`, `libre`) → il devient une phrase d'action ;
 *   2. sinon, le `CodeAideGobi` choisit une stratégie globale ;
 *   3. le clip de la consigne n'est jamais réutilisé : il prononce la consigne, pas l'aide.
 *
 * `etape` et `idExercice` restent dans la signature afin que la coquille transporte toujours
 * le contexte nécessaire le jour où le lot voix ajoutera des clés d'aide validées.
 */
/**
 * Ce que l'aide MONTRE dans chaque jeu (T42, parent, 19 déc. 2026 : « c'est plus une répétition de
 * ce qu'il y a, ça apporte absolument aucune aide »). La phrase nomme le repère bleu posé à l'écran.
 * `trace` et `libre` n'y sont pas : ils disent déjà leur propre repère.
 */
const AIDE_PAR_MOTEUR: Readonly<Partial<Record<CodeMoteur, { readonly indice: string; readonly demonstration: string }>>> = {
  assemble: memeAide('Prends l’étiquette bleue.'),
  attrape: memeAide('Attrape le mot entouré de bleu.'),
  chemin: memeAide('Va sur la case entourée de bleu.'),
  chrono: memeAide('Prends la carte entourée de bleu.'),
  colorie: { indice: 'Relis la couleur. Touche encore, je te montre où.', demonstration: 'Colorie la partie qui brille.' },
  eclair: memeAide('Le bon mot est entouré de bleu.'),
  grave: memeAide('La bonne lettre est entourée de bleu.'),
  histoire: memeAide('La bonne réponse est entourée de bleu.'),
  paires: memeAide('Les deux cartes bleues vont ensemble.'),
  phrase: memeAide('Prends le mot entouré de bleu.'),
  place: { indice: 'Lis la phrase jaune. Touche encore, je te montre où.', demonstration: 'Pose le dessin là où ça brille.' },
  tri: memeAide('Mets le mot bleu dans le panier bleu.'),
};

function memeAide(texte: string): { readonly indice: string; readonly demonstration: string } {
  return { indice: texte, demonstration: texte };
}

export function resoudreAideDeGobi(
  aide: AideProposee | null,
  _etape: EtapeLisible | null,
  _idExercice: string | null,
  moteur: CodeMoteur | null = null,
): AideResolue {
  if (aide === null) {
    return AUCUNE;
  }
  const duJeu = moteur === null || (aide.texte !== null && aide.texte !== '') ? undefined : AIDE_PAR_MOTEUR[moteur];
  if (duJeu !== undefined) {
    // Aucun clip ne dit cette phrase : en associer un autre ferait mentir la voix.
    return { texte: aide.niveau === 'demonstration' ? duJeu.demonstration : duJeu.indice, cle: null, source: 'strategie' };
  }
  return {
    texte: strategieParticuliere(aide),
    cle: aide.texte === null || aide.texte === '' ? `aide-gobi/${aide.code}` : null,
    source: 'strategie'
  };
}
