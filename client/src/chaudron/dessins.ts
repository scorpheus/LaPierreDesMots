/** Les dessins au trait du chaudron (T91), et la mémoire de ce que chaque joueur y a peint. */
import type { CheminAsset, CouleurColoriage } from '@pierre/partage';
import { NUANCIER } from '@pierre/partage';

export interface Dessin {
  readonly id: string;
  readonly titre: string;
  readonly image: string;
}

const dessin = (id: string, titre: string): Dessin => ({ id, titre, image: `assets/coloriages/${id}.webp` as CheminAsset });

/** Du plus simple au plus fourni. */
export const DESSINS: readonly Dessin[] = [
  dessin('chaudron', 'Le chaudron'),
  dessin('clairiere', 'L’école'),
  dessin('foret', 'La forêt'),
  dessin('marais', 'Le lac'),
  dessin('volcan', 'La forge'),
  dessin('cite', 'Le mur des histoires'),
];

export const LARGEUR_DESSIN = 1536;
export const HAUTEUR_DESSIN = 1024;

/** La couleur numéro n est la n-ième de cette liste. Ne pas la réordonner : les dessins gardés y renvoient. */
export const COULEURS: readonly CouleurColoriage[] = Object.keys(NUANCIER) as CouleurColoriage[];

export interface DessinPeint {
  readonly peinture: Uint8Array;
  /** Une petite image du dessin peint, pour le mur des dessins. */
  readonly apercu: string;
}

/**
 * Les dessins restent sur l'appareil, hors du journal : ce n'est ni une réponse ni une progression. IndexedDB
 * et non `localStorage` : un dessin pèse un million et demi d'octets.
 */
const BASE = 'pierre-chaudron';
const RANGEMENT = 'dessins';
const cleDe = (profil: string, id: string): string => `${profil}/${id}`;

function ouvrir(): Promise<IDBDatabase | null> {
  return new Promise((resoudre) => {
    try {
      const demande = globalThis.indexedDB.open(BASE, 1);
      demande.onupgradeneeded = () => { demande.result.createObjectStore(RANGEMENT); };
      demande.onsuccess = () => { resoudre(demande.result); };
      demande.onerror = () => { resoudre(null); };
      demande.onblocked = () => { resoudre(null); };
    } catch {
      // Sans rangement (navigation privée), on peint quand même : le dessin vaut pour cette fois.
      resoudre(null);
    }
  });
}

function estDessinPeint(valeur: unknown): valeur is DessinPeint {
  const lu = valeur as Partial<DessinPeint> | null | undefined;
  return lu?.peinture instanceof Uint8Array && lu.peinture.length === LARGEUR_DESSIN * HAUTEUR_DESSIN
    && typeof lu.apercu === 'string';
}

export async function lireDessin(profil: string, id: string): Promise<DessinPeint | null> {
  const base = await ouvrir();
  if (base === null) return null;
  return new Promise((resoudre) => {
    const demande = base.transaction(RANGEMENT).objectStore(RANGEMENT).get(cleDe(profil, id));
    demande.onsuccess = () => { base.close(); resoudre(estDessinPeint(demande.result) ? demande.result : null); };
    demande.onerror = () => { base.close(); resoudre(null); };
  });
}

export async function garderDessin(profil: string, id: string, peint: DessinPeint): Promise<void> {
  const base = await ouvrir();
  if (base === null) return;
  await new Promise<void>((resoudre) => {
    const echange = base.transaction(RANGEMENT, 'readwrite');
    echange.objectStore(RANGEMENT).put(peint, cleDe(profil, id));
    echange.oncomplete = () => { base.close(); resoudre(); };
    echange.onerror = () => { base.close(); resoudre(); };
    echange.onabort = () => { base.close(); resoudre(); };
  });
}
