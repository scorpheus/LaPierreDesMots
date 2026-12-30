/** La cuisine du campement : un journal de gestes, et l'état qui s'en déduit avec celui du jardin. */
import type { Base } from '../contrat.js';
import type { Horloge } from '../../horloge.js';
import {
  CODES_CONVIVES, etatDeLaCuisine, gesteCuisinePossible, recetteDuCode,
  type EtatCuisine, type GesteCuisine, type PortApiCuisine, type PoserGesteCuisine,
} from '../../cuisine/index.js';
import { CODES_ESPECES, type CodeEspece } from '../../jardin/index.js';
import { ErreurJardin, lireJardin } from './jardin.js';

interface Ligne {
  readonly cleGeste: string;
  readonly geste: 'cuisiner' | 'donner';
  readonly premier: CodeEspece | null;
  readonly second: CodeEspece | null;
  readonly recette: string | null;
  readonly convive: string | null;
  readonly faitLe: string;
}

async function lireLignes(base: Base, profilId: string): Promise<readonly Ligne[]> {
  return base.lignes<Ligne>(
    `SELECT cle_geste AS cleGeste, geste, premier, second, recette, convive, fait_le AS faitLe
     FROM gestes_cuisine WHERE profil_id = ? ORDER BY rang`, [profilId]);
}

/** Le journal ne porte que des gestes vérifiés à l'écriture, et le schéma en garantit les colonnes. */
const enGeste = ({ cleGeste, faitLe, geste, premier, second, recette, convive }: Ligne): GesteCuisine =>
  (geste === 'cuisiner' ? { geste, premier, second, cleGeste, faitLe } : { geste, recette, convive, cleGeste, faitLe }) as GesteCuisine;

/** Lève « introuvable » par le jardin quand le profil n'existe pas. */
export async function lireCuisine(base: Base, horloge: Horloge, profilId: string): Promise<EtatCuisine> {
  const { recoltes } = await lireJardin(base, horloge, profilId);
  return etatDeLaCuisine((await lireLignes(base, profilId)).map(enGeste), recoltes, String(horloge.maintenant()));
}

function bienDecrit(c: PoserGesteCuisine): boolean {
  if (typeof c.cleGeste !== 'string' || c.cleGeste.trim() === '') return false;
  if (c.geste === 'cuisiner') return CODES_ESPECES.includes(c.premier) && CODES_ESPECES.includes(c.second);
  return c.geste === 'donner' && recetteDuCode(c.recette) !== null && CODES_CONVIVES.includes(c.convive);
}

/** Réémettre la même clé rend l'état courant, sans seconde ligne. Un geste impossible n'est pas inscrit. */
export async function poserGesteCuisine(base: Base, horloge: Horloge, commande: PoserGesteCuisine): Promise<EtatCuisine> {
  if (!bienDecrit(commande)) throw new ErreurJardin('invalide', 'Ce geste de la cuisine est mal décrit.');
  const { profilId, cleGeste, geste } = commande;
  const valeurs = geste === 'cuisiner' ? [commande.premier, commande.second, null, null] : [null, null, commande.recette, commande.convive];
  return base.transaction(async (transaction) => {
    const etat = await lireCuisine(transaction, horloge, profilId);
    const lignes = await lireLignes(transaction, profilId);
    const deja = lignes.find((l) => l.cleGeste === cleGeste);
    if (deja !== undefined) {
      const memes = deja.geste === geste && [deja.premier, deja.second, deja.recette, deja.convive].every((v, i) => v === valeurs[i]);
      if (!memes) throw new ErreurJardin('conflit', 'La clé désigne un autre geste.');
      return etat;
    }
    if (!gesteCuisinePossible(etat, commande)) return etat;
    await transaction.lancer(
      `INSERT INTO gestes_cuisine (profil_id, cle_geste, rang, geste, premier, second, recette, convive, fait_le)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [profilId, cleGeste, lignes.length, geste, ...valeurs, String(horloge.maintenant())]);
    return lireCuisine(transaction, horloge, profilId);
  });
}

/** Le même port pour le serveur et pour la tablette. */
export function creerApiCuisine(base: () => Promise<Base>, horloge: Horloge): PortApiCuisine {
  return {
    lireCuisine: async (profilId) => lireCuisine(await base(), horloge, profilId),
    poserGesteCuisine: async (commande) => poserGesteCuisine(await base(), horloge, commande),
  };
}
