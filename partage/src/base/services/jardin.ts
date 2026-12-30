/** Le jardin du campement (T48) : un journal de gestes, et l'état qui s'en déduit. */
import type { Base } from '../contrat.js';
import type { Horloge } from '../../horloge.js';
import {
  CODES_ESPECES, NOMBRE_PARCELLES, etatDuJardin, gestePossible,
  type CodeEspece, type EtatJardin, type GesteJardin, type PortApiJardin, type PoserGesteJardin,
} from '../../jardin/index.js';
import { profilExiste } from '../depots/profils.js';

const GRAINES_OFFERTES = 3;
const GESTES: readonly string[] = ['becher', 'planter', 'arroser', 'recolter'];

export type CodeErreurJardin = 'introuvable' | 'conflit' | 'invalide';

/** Correspondance commune aux deux ports. */
export const STATUT_HTTP_JARDIN: Readonly<Record<CodeErreurJardin, number>> = {
  introuvable: 404, conflit: 409, invalide: 400,
};

export class ErreurJardin extends Error {
  constructor(readonly code: CodeErreurJardin, message: string) {
    super(message);
    this.name = 'ErreurJardin';
  }
}

/**
 * Trois graines offertes, une par exercice de français réussi et une par pierre de maths finie,
 * reprises comprises. « Réussi » est le `reussi = 1` du journal, comme pour la cascade.
 */
async function grainesGagnees(base: Base, profilId: string): Promise<number> {
  const compte = await base.uneLigne<{ readonly n: number }>(
    `SELECT (SELECT COUNT(*) FROM tentatives WHERE profil_id = ? AND reussi = 1)
          + (SELECT COUNT(*) FROM pierres_chemins_maths WHERE profil_id = ?) AS n`, [profilId, profilId]);
  return GRAINES_OFFERTES + Number(compte?.n ?? 0);
}

async function lireGestes(base: Base, profilId: string): Promise<readonly GesteJardin[]> {
  const lignes = await base.lignes<GesteJardin>(
    `SELECT cle_geste AS cleGeste, parcelle, geste, espece, fait_le AS faitLe
     FROM gestes_jardin WHERE profil_id = ? ORDER BY rang`, [profilId]);
  return lignes.map((l) => ({ ...l, parcelle: Number(l.parcelle) }));
}

/** Ce que le chaudron a déjà pris au panier. */
async function lireCuisinees(base: Base, profilId: string): Promise<Readonly<Partial<Record<CodeEspece, number>>>> {
  const lignes = await base.lignes<{ readonly espece: CodeEspece; readonly n: number }>(
    `SELECT espece, COUNT(*) AS n FROM (
       SELECT premier AS espece FROM gestes_cuisine WHERE profil_id = ? AND geste = 'cuisiner'
       UNION ALL SELECT second FROM gestes_cuisine WHERE profil_id = ? AND geste = 'cuisiner') GROUP BY espece`, [profilId, profilId]);
  return Object.fromEntries(lignes.map(({ espece, n }) => [espece, Number(n)]));
}

async function exigerProfil(base: Base, profilId: string): Promise<void> {
  if (!(await profilExiste(base, profilId))) throw new ErreurJardin('introuvable', 'Profil introuvable.');
}

export async function lireJardin(base: Base, horloge: Horloge, profilId: string): Promise<EtatJardin> {
  await exigerProfil(base, profilId);
  return etatDuJardin(await lireGestes(base, profilId), await grainesGagnees(base, profilId), String(horloge.maintenant()), await lireCuisinees(base, profilId));
}

function bienDecrit({ cleGeste, parcelle, geste, espece }: PoserGesteJardin): boolean {
  return typeof cleGeste === 'string' && cleGeste.trim() !== '' &&
    Number.isSafeInteger(parcelle) && parcelle >= 0 && parcelle < NOMBRE_PARCELLES && GESTES.includes(geste) &&
    (geste === 'planter' ? espece !== null && CODES_ESPECES.includes(espece) : espece === null);
}

/**
 * Inscrit un geste. Réémettre la même clé rend l'état courant, sans seconde ligne. Un geste
 * impossible n'est pas inscrit : le rejeu ignore les graines et le ferait compter après coup.
 */
export async function poserGesteJardin(base: Base, horloge: Horloge, commande: PoserGesteJardin): Promise<EtatJardin> {
  if (!bienDecrit(commande)) throw new ErreurJardin('invalide', 'Ce geste du jardin est mal décrit.');
  const { profilId, cleGeste, parcelle, geste, espece } = commande;
  return base.transaction(async (transaction) => {
    await exigerProfil(transaction, profilId);
    const gestes = await lireGestes(transaction, profilId);
    const graines = await grainesGagnees(transaction, profilId);
    const cuisinees = await lireCuisinees(transaction, profilId);
    const faitLe = String(horloge.maintenant());
    const etat = etatDuJardin(gestes, graines, faitLe, cuisinees);
    const deja = gestes.find((g) => g.cleGeste === cleGeste);
    if (deja !== undefined) {
      if (deja.parcelle !== parcelle || deja.geste !== geste || deja.espece !== espece) {
        throw new ErreurJardin('conflit', 'La clé désigne un autre geste.');
      }
      return etat;
    }
    if (!gestePossible(etat, geste, parcelle, espece)) return etat;
    await transaction.lancer(
      `INSERT INTO gestes_jardin (profil_id, cle_geste, rang, parcelle, geste, espece, fait_le)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [profilId, cleGeste, gestes.length, parcelle, geste, espece, faitLe]);
    return etatDuJardin([...gestes, { cleGeste, parcelle, geste, espece, faitLe }], graines, faitLe, cuisinees);
  });
}

/** Le même port pour le serveur et pour la tablette. `base` peut s'ouvrir au premier appel. */
export function creerApiJardin(base: () => Promise<Base>, horloge: Horloge): PortApiJardin {
  return {
    lireJardin: async (profilId) => lireJardin(await base(), horloge, profilId),
    poserGesteJardin: async (commande) => poserGesteJardin(await base(), horloge, commande),
  };
}
