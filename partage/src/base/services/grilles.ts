/** Les mots croisés : les étoiles gagnées et les grilles commencées. Le même service pour le serveur et pour la tablette. */
import type { Base } from '../contrat.js';
import type { Horloge } from '../../horloge.js';
import { GRILLES_VIDES, garderGrille as appliquer, type EtatGrilles, type GarderGrille, type GrilleEnCours, type PortApiGrilles } from '../../mots-croises/index.js';
import { ErreurJardin } from './jardin.js';

const CODE = /^[a-z][a-z0-9-]{0,59}$/u;
const MOT = /^\p{Ll}{1,30}$/u;
const MOTS_MAX = 20;

interface Ligne { grille: string; etoiles: number | null; trouves: string | null; erreurs: number; aide_utilisee: number }

export async function lireGrilles(base: Base, profilId: string): Promise<EtatGrilles> {
  if ((await base.lignes('SELECT 1 FROM profils WHERE id = ?', [profilId])).length === 0) throw new ErreurJardin('introuvable', 'Profil introuvable.');
  const lignes = await base.lignes<Ligne>('SELECT grille, etoiles, trouves, erreurs, aide_utilisee FROM grilles_mots WHERE profil_id = ? ORDER BY rang_fin, grille', [profilId]);
  const enCours: Record<string, GrilleEnCours> = {};
  for (const l of lignes) if (l.trouves !== null) enCours[l.grille] = { trouves: l.trouves === '' ? [] : l.trouves.split(' '), erreurs: l.erreurs, aideUtilisee: l.aide_utilisee === 1 };
  return { ...GRILLES_VIDES, finies: lignes.flatMap(({ grille, etoiles }) => (etoiles === null ? [] : [{ grille, etoiles }])), enCours };
}
function bienDecrite({ grille, trouves, erreurs, aideUtilisee, finie }: GarderGrille): boolean {
  return typeof grille === 'string' && CODE.test(grille) && Array.isArray(trouves) && trouves.length <= MOTS_MAX && trouves.every((m) => typeof m === 'string' && MOT.test(m))
    && Number.isSafeInteger(erreurs) && erreurs >= 0 && typeof aideUtilisee === 'boolean' && typeof finie === 'boolean';
}
/** La règle est celle de l'écran (`garderGrille`). Garder deux fois la même chose ne change rien. */
export async function garderGrille(base: Base, horloge: Horloge, commande: GarderGrille): Promise<EtatGrilles> {
  if (!bienDecrite(commande)) throw new ErreurJardin('invalide', 'Cette grille est mal décrite.');
  const { profilId, grille } = commande;
  return base.transaction(async (transaction) => {
    const apres = appliquer(await lireGrilles(transaction, profilId), commande);
    const encours = apres.enCours[grille], etoiles = apres.finies.find((f) => f.grille === grille)?.etoiles ?? null;
    await transaction.lancer(
      `INSERT INTO grilles_mots (profil_id, grille, etoiles, finie_le, trouves, erreurs, aide_utilisee, rang_fin)
       VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT coalesce(max(rang_fin), 0) + 1 FROM grilles_mots WHERE profil_id = ?))
       ON CONFLICT (profil_id, grille) DO UPDATE SET etoiles = excluded.etoiles, trouves = excluded.trouves, erreurs = excluded.erreurs, aide_utilisee = excluded.aide_utilisee,
         finie_le = coalesce(excluded.finie_le, finie_le), rang_fin = CASE WHEN excluded.finie_le IS NULL THEN rang_fin ELSE excluded.rang_fin END`,
      [profilId, grille, etoiles, commande.finie ? String(horloge.maintenant()) : null, encours?.trouves.join(' ') ?? null, encours?.erreurs ?? 0, encours?.aideUtilisee === true ? 1 : 0, profilId]);
    return lireGrilles(transaction, profilId);
  });
}
export function creerApiGrilles(base: () => Promise<Base>, horloge: Horloge): PortApiGrilles {
  return {
    lireGrilles: async (profilId) => lireGrilles(await base(), profilId),
    garderGrille: async (commande) => garderGrille(await base(), horloge, commande),
  };
}
