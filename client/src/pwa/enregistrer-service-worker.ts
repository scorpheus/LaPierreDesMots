/** Enregistrement du service worker, strictement reserve au build `--mode pwa`. */
import { prendreLesImagesDAvance } from './images-d-avance.js';
import { signalerErreurMiseAJour, suivreInscriptionPwa, verifierMiseAJour } from './mise-a-jour.js';

declare global {
  interface WindowEventMap {
    'pierre:pwa-prete': CustomEvent<{ readonly portee: string }>;
    'pierre:pwa-erreur': CustomEvent<{ readonly message: string }>;
  }
}

const PATIENCE_MS = 8_000;

/** L'installation demande 400 fichiers : à la première visite, elle passe après la base, donc après les joueurs. */
async function laisserPasserLeDepart(): Promise<void> {
  const base = import('../base/adaptateur-sqlite-wasm.js').then(({ ouvrirBaseNavigateur }) => ouvrirBaseNavigateur());
  await Promise.race([base.catch(() => undefined), new Promise((resoudre) => { setTimeout(resoudre, PATIENCE_MS); })]);
}

async function enregistrer(): Promise<void> {
  if (import.meta.env.MODE !== 'pwa' || !('serviceWorker' in navigator)) return;

  try {
    if (navigator.serviceWorker.controller === null) await laisserPasserLeDepart();
    const inscription = await navigator.serviceWorker.register(
      `${import.meta.env.BASE_URL}service-worker.js`,
      {
        scope: import.meta.env.BASE_URL,
        updateViaCache: 'none'
      }
    );
    await suivreInscriptionPwa(inscription);
    const verifierAuRetour = (): void => {
      if (document.visibilityState !== 'visible') return;
      void verifierMiseAJour();
      void prendreLesImagesDAvance(inscription);
    };
    window.addEventListener('online', verifierAuRetour);
    window.addEventListener('focus', verifierAuRetour);
    document.addEventListener('visibilitychange', verifierAuRetour);
    void verifierMiseAJour();
    await navigator.serviceWorker.ready;
    window.dispatchEvent(
      new CustomEvent('pierre:pwa-prete', { detail: { portee: inscription.scope } })
    );
    void prendreLesImagesDAvance(inscription);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    console.warn('[pwa] service worker indisponible :', cause);
    signalerErreurMiseAJour(cause);
    window.dispatchEvent(new CustomEvent('pierre:pwa-erreur', { detail: { message } }));
  }
}

if (document.readyState === 'complete') {
  void enregistrer();
} else {
  window.addEventListener('load', () => void enregistrer(), { once: true });
}

export {};
