/** Règles de la cuisine, sans horloge ni base : l'état se rejoue depuis le journal des gestes. */
import type { CodeEspece } from '../jardin/types.js';
import { creerHorlogeFigee } from '../horloge.js';
import { PLAT_PREFERE, ingredientsPour, recetteDe, recetteDuCode } from './recettes.js';
import type { CodeConvive, EtatCuisine, GesteCuisine, PouvoirActif, SorteRecette } from './types.js';

/** Un beau pouvoir tient la journée, une farce s'arrête avant de lasser. */
export const DUREE_POUVOIR_MIN: Readonly<Partial<Record<SorteRecette, number>>> = { pouvoir: 12 * 60, farce: 10 };

type Panier = Partial<Record<CodeEspece, number>>;

/** Une clé réémise ne compte qu'une fois ; ce qui est donné n'est jamais plus que ce qui est prêt. */
export function etatDeLaCuisine(gestes: readonly GesteCuisine[], recoltes: Readonly<Panier>, maintenantIso: string): EtatCuisine {
  const panier: Panier = { ...recoltes };
  const etagere: Record<string, number> = {};
  const connues: string[] = [];
  const preferesTrouves: CodeConvive[] = [];
  const pouvoirs = new Map<CodeConvive, PouvoirActif>();
  const vues = new Set<string>();

  for (const g of gestes) {
    if (vues.has(g.cleGeste)) continue;
    vues.add(g.cleGeste);
    if (g.geste === 'cuisiner') {
      // Le jardin peut avoir été remis à zéro : le panier s'arrête à zéro, le plat reste acquis.
      for (const espece of [g.premier, g.second]) panier[espece] = Math.max(0, (panier[espece] ?? 0) - 1);
      const { code } = recetteDe(g.premier, g.second);
      etagere[code] = (etagere[code] ?? 0) + 1;
      if (!connues.includes(code)) connues.push(code);
      continue;
    }
    const recette = recetteDuCode(g.recette), reste = etagere[g.recette] ?? 0;
    if (recette === null || reste === 0) continue;
    if (reste === 1) delete etagere[g.recette]; else etagere[g.recette] = reste - 1;
    if (PLAT_PREFERE[g.convive] === g.recette && !preferesTrouves.includes(g.convive)) preferesTrouves.push(g.convive);
    const minutes = DUREE_POUVOIR_MIN[recette.sorte];
    if (recette.effet === null || minutes === undefined) continue;
    // L'écart se prend en valeur absolue : une horloge remise à l'heure ne fige pas un pouvoir pour toujours.
    if (Math.abs(Date.parse(maintenantIso) - Date.parse(g.faitLe)) >= minutes * 60_000) { pouvoirs.delete(g.convive); continue; }
    const fin = creerHorlogeFigee(g.faitLe);
    fin.avancer({ minutes });
    pouvoirs.set(g.convive, { convive: g.convive, effet: recette.effet, jusquA: String(fin.maintenant()) });
  }
  return { panier, etagere, connues, preferesTrouves, pouvoirs: [...pouvoirs.values()] };
}

type Voulu = Pick<Extract<GesteCuisine, { geste: 'cuisiner' }>, 'geste' | 'premier' | 'second'>
  | Pick<Extract<GesteCuisine, { geste: 'donner' }>, 'geste' | 'recette' | 'convive'>;

/** Vrai quand le geste change quelque chose maintenant. */
export function gesteCuisinePossible(etat: EtatCuisine, voulu: Voulu): boolean {
  if (voulu.geste === 'donner') return (etat.etagere[voulu.recette] ?? 0) > 0;
  const { premier, second } = voulu;
  return ingredientsPour({ code: '', sorte: 'plat', premier, second, effet: null }, etat.panier) !== null;
}
