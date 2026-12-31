/**
 * Prend d'avance les images du jeu, en fond et par petits lots : un lieu s'ouvre alors sans attendre le réseau,
 * même à sa première visite, et tout le jeu illustré reste disponible hors connexion.
 *
 * Le service worker sait lesquelles manquent et les demande une par une. La page donne la cadence : elle attend
 * un moment calme, et se tait quand le jeu est caché ou que la connexion est économe.
 */
const LOT = 4;

interface Connexion { readonly saveData?: boolean; readonly type?: string }

export function connexionGenereuse(connexion: Connexion | undefined): boolean {
  return connexion?.saveData !== true && connexion?.type !== 'cellular';
}

function momentCalme(): Promise<void> {
  return new Promise((resoudre) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => { resoudre(); }, { timeout: 5_000 });
    else setTimeout(resoudre, 200);
  });
}

function demanderUnLot(travailleur: ServiceWorker): Promise<number | null> {
  return new Promise((resoudre) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = ({ data }: MessageEvent<{ ok?: boolean; restantes?: number } | null>) => {
      canal.port1.close();
      resoudre(data?.ok === true && typeof data.restantes === 'number' ? data.restantes : null);
    };
    travailleur.postMessage({ type: 'pierre:images', lot: LOT }, [canal.port2]);
  });
}

let enCours = false;

/** Sans effet si un passage est déjà en cours ; un échec attend le prochain retour de la page ou du réseau. */
export async function prendreLesImagesDAvance(inscription: ServiceWorkerRegistration): Promise<void> {
  if (enCours) return;
  enCours = true;
  try {
    for (;;) {
      await momentCalme();
      const connexion = (navigator as Navigator & { connection?: Connexion }).connection;
      if (inscription.active === null || document.visibilityState !== 'visible' || !navigator.onLine || !connexionGenereuse(connexion)) return;
      const restantes = await demanderUnLot(inscription.active);
      if (restantes === null || restantes === 0) return;
    }
  } finally {
    enCours = false;
  }
}
