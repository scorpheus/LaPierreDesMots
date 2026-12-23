/**
 * Ce que Gobi dit après un dessin mal placé — T81 et T84, 23 décembre 2026.
 *
 * L'erreur s'explique toute seule : Gobi lit ce que l'enfant vient de faire (« Ici, le lapin est sur
 * la pierre. Relis. »). La phrase est vraie par construction, et ne dit jamais où le dessin devait
 * aller. Calculée, jamais gardée : ni l'état ni le journal ne la portent.
 */
import type { ContenuPlace, RefusPlace, RelationSpatiale } from './types.js';
import { REFUS_PLACE_COMPTE_ERREUR } from './validation.js';

const RELATIONS: Readonly<Record<RelationSpatiale, string>> = {
  dans: 'dans',
  sur: 'sur',
  sous: 'sous',
  'a-cote-de': 'à côté de',
  devant: 'devant',
  derriere: 'derrière',
  entre: 'entre',
  'au-dessus': 'au-dessus de',
  'en-dessous': 'en dessous de',
};

/**
 * « sur la pierre », « à côté du banc ». Le libellé d'une zone porte parfois déjà sa relation
 * (« à côté du banc ») : elle ne se répète pas.
 */
export function lieuDeZone(zone: { readonly relation: RelationSpatiale; readonly libelle: string }): string {
  const mots = RELATIONS[zone.relation];
  return zone.libelle.startsWith(mots.replace(/ de$/u, ' d')) ? zone.libelle : `${mots} ${zone.libelle}`;
}

/** « un soleil » devient « le soleil » : Gobi parle du dessin que l'enfant tient déjà. */
function avecArticleDefini(libelle: string): string {
  const article = /^(un|une)\s+/u.exec(libelle);
  if (article === null) return libelle;
  const nom = libelle.slice(article[0].length);
  if (/^[aeiouyéèêâîô]/iu.test(nom)) return `l’${nom}`;
  return `${article[1] === 'une' ? 'la' : 'le'} ${nom}`;
}

/** `null` : le geste n'était pas une erreur de lecture, il n'y a rien à expliquer. */
export function expliquerRefusPlace(
  contenu: Pick<ContenuPlace, 'zones' | 'reserve'>,
  refus: RefusPlace | null,
): string | null {
  if (refus === null || !REFUS_PLACE_COMPTE_ERREUR[refus.motif]) return null;
  const element = contenu.reserve.find((candidat) => candidat.id === refus.element);
  const zone = contenu.zones.find((candidate) => candidate.id === refus.zone);
  if (element === undefined || zone === undefined) return null;
  return `Ici, ${avecArticleDefini(element.libelle)} est ${lieuDeZone(zone)}. Relis.`;
}
