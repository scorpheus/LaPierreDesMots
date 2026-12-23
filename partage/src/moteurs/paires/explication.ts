/**
 * Pourquoi deux cartes vont ensemble, ou pas. T81 et T85 (Docs/francais-t80-t85-2026-12-23.md),
 * 23 décembre 2026.
 *
 * Trois choses, toutes calculées depuis le contenu, hors de l'état et du journal :
 *   - `lienDeLaPaire` : la phrase écrite quand une paire est trouvée ;
 *   - `explicationPaires` : ce que Gobi dit quand deux cartes ne vont pas ensemble ;
 *   - `partieAllumee` : les lettres à allumer dans le mot.
 *
 * « finit par » parle des LETTRES : « tapis » finit par « is », même si le s ne s'entend pas.
 */
import type { CartePaires, ContenuPaires, EtatPaires, IdPaire } from './types.js';

const LONGUEUR_MAX = 60;

/** La fin qui rime, en lettres : le dernier groupe de voyelles et ce qui le suit, e muet compris. */
export function finDuMot(mot: string): string {
  const V = 'aeiouyàâäéèêëîïôöùûüœ';
  return (new RegExp(`[${V}]+[^${V}]+e$`, 'iu').exec(mot) ?? new RegExp(`[${V}]+[^${V}]*$`, 'iu').exec(mot))?.[0] ?? mot;
}

/** Où commence le nom, après son petit mot : « mes chats » → 4, « l’arbre » → 2, « lapin » → 0. */
function debutDuNom(libelle: string): number {
  return Math.max(libelle.lastIndexOf(' '), libelle.lastIndexOf('’'), libelle.lastIndexOf('\'')) + 1;
}

function lettresCommunes(a: string, b: string): number {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n += 1;
  return n;
}

const estUnePhrase = (carte: CartePaires): boolean => /[.!?]$/u.test(carte.libelle);

/** La première carte écrite dans l'exercice : le groupe (« fleur ») ou l'habitant (« oiseau »). */
function estLaPremiere(contenu: ContenuPaires, carte: CartePaires): boolean {
  return contenu.cartes.find((c) => c.paire === carte.paire)?.id === carte.id;
}

function phraseDe(contenu: ContenuPaires, paire: IdPaire): string | null {
  return contenu.lien?.phrases?.find((p) => p.paire === paire)?.phrase ?? null;
}

/** Les lettres à allumer dans `carte`, posée à côté de `autre` : `[debut, fin)`, ou rien. */
export function partieAllumee(
  contenu: ContenuPaires,
  carte: CartePaires,
  autre: CartePaires,
): readonly [number, number] | null {
  const mot = carte.libelle;
  const ensemble = carte.paire === autre.paire;
  const laFin = [mot.length - finDuMot(mot).length, mot.length] as const;
  switch (contenu.lien?.sorte) {
    case 'rime':
      return laFin;
    case 'lettre':
      // « bain, pain » : ce qui suit la lettre jumelle. « bain, bas » : la lettre, deux fois la même.
      if (ensemble) return [1, 1 + lettresCommunes(mot.slice(1), autre.libelle.slice(1))];
      return mot[0] === autre.libelle[0] ? [0, 1] : laFin;
    case 'feminin':
      return ensemble ? [0, lettresCommunes(mot, autre.libelle)] : null;
    case 'pluriel': {
      if (!ensemble) return null;
      const debut = debutDuNom(mot);
      return [debut, debut + lettresCommunes(mot.slice(debut), autre.libelle.slice(debutDuNom(autre.libelle)))];
    }
    default:
      return null;
  }
}

/** La phrase écrite sous le plateau quand la paire est trouvée. */
export function lienDeLaPaire(contenu: ContenuPaires, paire: IdPaire): string {
  const [a, b] = contenu.cartes.filter((carte) => carte.paire === paire);
  if (a === undefined || b === undefined) return '';
  const ecrite = phraseDe(contenu, paire);
  if (ecrite !== null) return ecrite;
  const deux = `${a.libelle}, ${b.libelle}`;
  switch (contenu.lien?.sorte) {
    case 'rime': return `${deux} : la même fin, ${finDuMot(a.libelle)}.`;
    case 'lettre': return `${deux} : un ${a.libelle.charAt(0)}, un ${b.libelle.charAt(0)}.`;
    case 'feminin': return `${deux} : avec un e à la fin.`;
    case 'pluriel': return `${deux} : le même mot.`;
    default: break;
  }
  const texte = [a, b].find((carte) => carte.face === 'mot');
  if (texte === undefined || a.face === b.face) return `${deux} : ils vont ensemble.`;
  return estUnePhrase(texte) ? 'La phrase va avec son image.' : `« ${texte.libelle} » : c’est la bonne image.`;
}

/** « La rose est une fleur. » → « La rose » et « une fleur ». */
function sujetEtGroupe(phrase: string): readonly [string, string] | null {
  const morceaux = /^(.+?) est (.+)\.$/u.exec(phrase);
  return morceaux?.[1] === undefined || morceaux[2] === undefined ? null : [morceaux[1], morceaux[2]];
}

const majuscule = (texte: string): string => texte.charAt(0).toUpperCase() + texte.slice(1);
const minuscule = (texte: string): string => texte.charAt(0).toLowerCase() + texte.slice(1);

/** « rose » et « habit » : « La rose n'est pas un habit. », depuis les phrases des deux paires. */
function refusDeGroupe(contenu: ContenuPaires, a: CartePaires, b: CartePaires): string | null {
  const pa = sujetEtGroupe(phraseDe(contenu, a.paire) ?? '');
  const pb = sujetEtGroupe(phraseDe(contenu, b.paire) ?? '');
  if (pa === null || pb === null) return null;
  const aGroupe = estLaPremiere(contenu, a);
  const bGroupe = estLaPremiere(contenu, b);
  if (aGroupe && bGroupe) return `${majuscule(pa[1])} n’est pas ${pb[1]}.`;
  if (!aGroupe && !bGroupe) return `${pa[0]} et ${minuscule(pb[0])} ne vont pas ensemble.`;
  return aGroupe ? `${pb[0]} n’est pas ${pa[1]}.` : `${pa[0]} n’est pas ${pb[1]}.`;
}

function refusDeDeuxCartes(contenu: ContenuPaires, a: CartePaires, b: CartePaires): string | null {
  const avecImages = contenu.cartes.some((carte) => carte.face === 'image');
  if (avecImages) {
    const phrases = contenu.cartes.some((carte) => carte.face === 'mot' && estUnePhrase(carte));
    if (a.face === 'image' && b.face === 'image') return `Ce sont deux images. Cherche ${phrases ? 'une phrase' : 'un mot'}.`;
    if (a.face === 'mot' && b.face === 'mot') return `Ce sont deux ${phrases ? 'phrases' : 'mots'}. Cherche une image.`;
    const texte = a.face === 'mot' ? a : b;
    // Dire ce que montre l'image donnerait le mot qui va avec elle : on renvoie au texte.
    return estUnePhrase(texte) ? 'Cette phrase ne va pas avec cette image. Relis-la.'
      : `« ${texte.libelle} » : ce n’est pas cette image. Relis le mot.`;
  }
  const [ma, mb] = [a.libelle, b.libelle];
  switch (contenu.lien?.sorte) {
    case 'lettre':
      if (ma[0] === mb[0]) {
        const autre = contenu.cartes.map((carte) => carte.libelle.charAt(0)).find((lettre) => lettre !== ma[0]);
        return `« ${ma} » et « ${mb} » : deux mots avec ${ma.charAt(0)}. Cherche un ${autre ?? 'autre'}.`;
      }
      return `« ${ma} » finit par ${finDuMot(ma)}. « ${mb} » finit par ${finDuMot(mb)}.`;
    case 'rime': return `« ${ma} » finit par ${finDuMot(ma)}. « ${mb} » finit par ${finDuMot(mb)}.`;
    case 'feminin': return `« ${ma} » et « ${mb} », ce n’est pas le même mot.`;
    case 'pluriel':
      return `« ${ma.slice(debutDuNom(ma))} » et « ${mb.slice(debutDuNom(mb))} », ce n’est pas le même mot.`;
    case 'contraire': return `« ${ma} » et « ${mb} » ne sont pas des contraires.`;
    case 'groupe': return refusDeGroupe(contenu, a, b);
    case 'place': {
      const [aHabite, bHabite] = [estLaPremiere(contenu, a), estLaPremiere(contenu, b)];
      if (aHabite && bHabite) return `« ${ma} » et « ${mb} » n’ont pas la même place.`;
      if (!aHabite && !bHabite) return `« ${ma} » et « ${mb} » sont deux places.`;
      return aHabite ? `« ${mb} », ce n’est pas la place de « ${ma} ».` : `« ${ma} », ce n’est pas la place de « ${mb} ».`;
    }
    default: return null;
  }
}

/** Ce que Gobi dit de deux cartes qui ne vont pas ensemble, `a` touchée la première. */
export function explicationPaires(contenu: ContenuPaires, a: CartePaires, b: CartePaires): string {
  const phrase = refusDeDeuxCartes(contenu, a, b)
    ?? `« ${a.libelle} » et « ${b.libelle} » ne vont pas ensemble.`;
  return phrase.length <= LONGUEUR_MAX ? phrase : 'Ces deux cartes ne vont pas ensemble. Relis-les.';
}

/**
 * Les deux cartes du dernier refus, dans l'ordre où l'enfant les a touchées. L'état ne garde que la
 * seconde ; la première se retrouve par la confusion que le moteur note déjà.
 */
export function cartesDuRefus(etat: EtatPaires): readonly [CartePaires, CartePaires] | null {
  if (etat.dernierRefus?.motif !== 'paire-fausse') return null;
  const seconde = etat.cartes.find((carte) => carte.id === etat.dernierRefus?.carte);
  const attendu = etat.etapes[etat.indexEtape]?.confusion?.attendu;
  const premiere = etat.cartes.find((carte) => carte.libelle === attendu && carte.paire !== seconde?.paire);
  return premiere === undefined || seconde === undefined ? null : [premiere, seconde];
}
