/** Le livre : les fins trouvées et le marque-page. Le même service pour le serveur et pour la tablette. */
import type { Base } from '../contrat.js';
import type { Horloge } from '../../horloge.js';
import { PAS_MAX, type EtatLivre, type GarderPage, type PortApiLivre } from '../../livre/index.js';
import { ErreurJardin } from './jardin.js';

const CODE = /^[a-z0-9][a-z0-9-]{0,59}$/u;
const PAS = /^(?:e|\d{1,2})(?:-[\w-]{1,40})?$/u;

async function exigerProfil(base: Base, profilId: string): Promise<void> {
  if ((await base.lignes('SELECT 1 FROM profils WHERE id = ?', [profilId])).length === 0) throw new ErreurJardin('introuvable', 'Profil introuvable.');
}
export async function lireLivre(base: Base, profilId: string): Promise<EtatLivre> {
  await exigerProfil(base, profilId);
  const fins: Record<string, string[]> = {}, marquePages: Record<string, readonly string[]> = {};
  for (const l of await base.lignes<{ histoire: string; fin: string }>('SELECT histoire, fin FROM fins_livre WHERE profil_id = ? ORDER BY histoire, rang', [profilId])) (fins[l.histoire] ??= []).push(l.fin);
  for (const l of await base.lignes<{ histoire: string; pas: string }>('SELECT histoire, pas FROM marque_pages_livre WHERE profil_id = ?', [profilId])) marquePages[l.histoire] = l.pas.split(' ');
  return { fins, marquePages };
}
function bienDecrite({ histoire, pas, fin }: GarderPage): boolean {
  return typeof histoire === 'string' && CODE.test(histoire) && Array.isArray(pas) && pas.length <= PAS_MAX
    && pas.every((p) => typeof p === 'string' && PAS.test(p)) && (fin === null || (typeof fin === 'string' && CODE.test(fin)));
}
/** Garder deux fois la même page ne change rien : aucune clé d'idempotence n'est nécessaire. */
export async function garderPage(base: Base, horloge: Horloge, commande: GarderPage): Promise<EtatLivre> {
  if (!bienDecrite(commande)) throw new ErreurJardin('invalide', 'Cette page du livre est mal décrite.');
  const { profilId, histoire, pas, fin } = commande, maintenant = String(horloge.maintenant());
  return base.transaction(async (transaction) => {
    await exigerProfil(transaction, profilId);
    if (fin !== null) {
      await transaction.lancer(
        `INSERT INTO fins_livre (profil_id, histoire, fin, rang, trouvee_le)
         SELECT ?, ?, ?, (SELECT count(*) FROM fins_livre WHERE profil_id = ? AND histoire = ?), ?
         WHERE NOT EXISTS (SELECT 1 FROM fins_livre WHERE profil_id = ? AND histoire = ? AND fin = ?)`,
        [profilId, histoire, fin, profilId, histoire, maintenant, profilId, histoire, fin]);
    }
    if (fin !== null || pas.length === 0) await transaction.lancer('DELETE FROM marque_pages_livre WHERE profil_id = ? AND histoire = ?', [profilId, histoire]);
    else {
      await transaction.lancer(
        `INSERT INTO marque_pages_livre (profil_id, histoire, pas, pose_le) VALUES (?, ?, ?, ?)
         ON CONFLICT (profil_id, histoire) DO UPDATE SET pas = excluded.pas, pose_le = excluded.pose_le`,
        [profilId, histoire, pas.join(' '), maintenant]);
    }
    return lireLivre(transaction, profilId);
  });
}
export function creerApiLivre(base: () => Promise<Base>, horloge: Horloge): PortApiLivre {
  return {
    lireLivre: async (profilId) => lireLivre(await base(), profilId),
    garderPage: async (commande) => garderPage(await base(), horloge, commande),
  };
}
