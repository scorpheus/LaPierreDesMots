/**
 * LES PETITS PROBLÈMES (30 déc. 2026). L'enfant lit, choisit le dessin qui va avec l'histoire, puis
 * écrit le nombre. Les familles sont celles du programme de CE1 : ajouter ou enlever, comparer,
 * faire des paquets, partager, puis deux calculs.
 *
 * Un schéma en barres par famille. Le geste vaut `20 + rang` pour ne jamais se confondre avec un chiffre.
 */
import type { ExerciceDe, ModeleHistoire } from './types.js';

type Histoire = ExerciceDe<'histoire'>;
export type Schema = 'ajoute' | 'enleve' | 'ecart' | 'plus' | 'paquets' | 'partage' | 'enleve-deux' | 'ajoute-deux';
export const SCHEMAS: readonly Schema[] = ['ajoute', 'enleve', 'ecart', 'plus', 'paquets', 'partage', 'enleve-deux', 'ajoute-deux'];
export const PREMIER_SCHEMA = 20;

interface Recit {
  readonly schema: Schema;
  /** L'autre dessin proposé : celui de l'erreur qu'on travaille. */
  readonly autre: Schema;
  /** Deux ou trois lignes courtes, puis la question. */
  readonly lignes: (a: number, b: number, c: number) => readonly string[];
  /** Les mots que l'aide met en bleu. */
  readonly cles: readonly string[];
}
const RECITS: Readonly<Record<ModeleHistoire, Recit>> = {
  'billes-donne': { schema: 'ajoute', autre: 'enleve', cles: ['à Gobi', 'en tout'],
    lignes: (a, b) => [`Gobi a ${String(a)} billes.`, `Filou donne ${String(b)} billes à Gobi.`, 'Combien de billes en tout ?'] },
  'billes-enleve': { schema: 'enleve', autre: 'ajoute', cles: ['à Filou', 'reste'],
    lignes: (a, b) => [`Gobi a ${String(a)} billes.`, `Il donne ${String(b)} billes à Filou.`, 'Combien de billes reste-t-il ?'] },
  'bus-monte': { schema: 'ajoute', autre: 'enleve', cles: ['montent', 'en tout'],
    lignes: (a, b) => [`Il y a ${String(a)} enfants dans le bus.`, `${String(b)} enfants montent.`, 'Combien d’enfants en tout ?'] },
  'pommes-enleve': { schema: 'enleve', autre: 'ajoute', cles: ['donne', 'reste'],
    lignes: (a, b) => [`Il y a ${String(a)} pommes dans le sac.`, `Gobi donne ${String(b)} pommes.`, 'Combien de pommes reste-t-il ?'] },
  'images-ecart': { schema: 'ecart', autre: 'plus', cles: ['de plus'],
    lignes: (a, b) => [`Gobi a ${String(a)} images.`, `Filou a ${String(b)} images.`, 'Combien Gobi en a-t-il de plus ?'] },
  'perles-plus': { schema: 'plus', autre: 'ecart', cles: ['de plus'],
    lignes: (a, b) => [`Gobi a ${String(a)} perles.`, `Filou a ${String(b)} perles de plus.`, 'Combien de perles a Filou ?'] },
  sacs: { schema: 'paquets', autre: 'ajoute', cles: ['chaque', 'en tout'],
    lignes: (a, b) => [`Il y a ${String(a)} sacs.`, `Dans chaque sac, il y a ${String(b)} pommes.`, 'Combien de pommes en tout ?'] },
  tables: { schema: 'paquets', autre: 'ajoute', cles: ['chaque', 'en tout'],
    lignes: (a, b) => [`Il y a ${String(a)} tables.`, `À chaque table, il y a ${String(b)} enfants.`, 'Combien d’enfants en tout ?'] },
  boites: { schema: 'partage', autre: 'enleve', cles: ['par boîte'],
    lignes: (a, b) => [`Il y a ${String(a)} billes.`, `On range ${String(b)} billes par boîte.`, 'Combien de boîtes faut-il ?'] },
  places: { schema: 'partage', autre: 'enleve', cles: ['par table'],
    lignes: (a, b) => [`Il y a ${String(a)} enfants.`, `Il y a ${String(b)} enfants par table.`, 'Combien de tables faut-il ?'] },
  'billes-deux': { schema: 'enleve-deux', autre: 'ajoute-deux', cles: ['donne', 'reste'],
    lignes: (a, b, c) => [`Gobi a ${String(a)} billes. Il donne`, `${String(b)} billes, puis encore ${String(c)} billes.`, 'Combien de billes reste-t-il ?'] },
  'fleurs-deux': { schema: 'ajoute-deux', autre: 'enleve-deux', cles: ['et', 'en tout'],
    lignes: (a, b, c) => [`Il y a ${String(a)} fleurs rouges,`, `${String(b)} fleurs jaunes et ${String(c)} fleurs bleues.`, 'Combien de fleurs en tout ?'] },
  achat: { schema: 'ajoute', autre: 'enleve', cles: ['et', 'en tout'],
    lignes: (a, b) => [`Il y a un livre à ${String(a)} €`, `et un ballon à ${String(b)} €.`, 'Combien faut-il en tout ?'] },
  rendu: { schema: 'enleve', autre: 'ajoute', cles: ['paie', 'reste'],
    lignes: (a, b) => [`Gobi a ${String(a)} €.`, `Il paie un jeu à ${String(b)} €.`, 'Combien reste-t-il à Gobi ?'] },
  'achat-deux': { schema: 'enleve-deux', autre: 'ajoute-deux', cles: ['paie', 'reste'],
    lignes: (a, b, c) => [`Gobi a ${String(a)} €. Il paie`, `un pain à ${String(b)} € et un jeu à ${String(c)} €.`, 'Combien reste-t-il à Gobi ?'] },
};

export const schemaDe = (modele: ModeleHistoire): number => PREMIER_SCHEMA + SCHEMAS.indexOf(RECITS[modele].schema);
/** Les deux dessins proposés ; leur ordre dépend des nombres, pas du hasard. */
export function schemasProposes(e: Histoire): readonly number[] {
  const deux = [schemaDe(e.modele), PREMIER_SCHEMA + SCHEMAS.indexOf(RECITS[e.modele].autre)];
  return (e.a + e.b) % 2 === 0 ? deux : deux.reverse();
}
export const schemaChoisi = (geste: number): Schema | null => SCHEMAS[geste - PREMIER_SCHEMA] ?? null;
export const lignesHistoire = (e: Histoire): readonly string[] => RECITS[e.modele].lignes(e.a, e.b, e.c ?? 0);
export const motsClesHistoire = (e: Histoire): readonly string[] => RECITS[e.modele].cles;

/** Le calcul de l'histoire : ce que l'aide écrit en bleu, et son résultat. */
export function calculHistoire(e: Histoire): string {
  const [a, b, c] = [e.a, e.b, e.c ?? 0].map(String) as [string, string, string];
  switch (RECITS[e.modele].schema) {
    case 'ajoute': case 'plus': return `${a} + ${b}`;
    case 'enleve': case 'ecart': return `${a} − ${b}`;
    case 'paquets': return `${a} × ${b}`;
    case 'partage': return `? × ${b} = ${a}`;
    case 'enleve-deux': return `${a} − ${b} − ${c}`;
    case 'ajoute-deux': return `${a} + ${b} + ${c}`;
  }
}
export function resultatHistoire(e: Histoire): number {
  const c = e.c ?? 0;
  switch (RECITS[e.modele].schema) {
    case 'ajoute': case 'plus': return e.a + e.b;
    case 'enleve': case 'ecart': return e.a - e.b;
    case 'paquets': return e.a * e.b;
    case 'partage': return e.a / e.b;
    case 'enleve-deux': return e.a - e.b - c;
    case 'ajoute-deux': return e.a + e.b + c;
  }
}
