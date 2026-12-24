/**
 * LA FIN D'UN EXERCICE SE REGARDE — T88, 24 décembre 2026.
 *
 * Le magasin conserve le résultat et demande l'écran de récompense dans le geste même qui termine. Affichée
 * aussitôt, elle cachait la fin du jeu : le pont passé, le film monté, le dernier dessin réveillé. L'écran
 * de l'exercice reste donc affiché un instant. Rien n'attend côté données : résultat et reprise sont écrits.
 *
 * Un moteur qui a plus à montrer pose `data-finale="en-cours"` sur un de ses éléments et le retire à la fin.
 * Un toucher ou une touche passe à la suite : l'enfant n'attend jamais malgré lui.
 */
export const DUREE_FINALE_MS = 1100;
/** Au-delà, la récompense vient quoi qu'il arrive : aucun écran ne reste sans issue. */
export const FINALE_AU_PLUS_MS = 25_000;
/** Le doigt qui vient de finir ne compte pas comme un « passe à la suite ». */
export const GESTE_IGNORE_MS = 450;
const PAS_MS = 100;

/** Appelle `suite` une fois, quand la fin a été vue. Rend de quoi tout annuler. */
export function laisserVoirLaFin(suite: () => void, racine: Document = document): () => void {
  let ecoule = 0;
  let fini = false;
  const arreter = (): void => {
    fini = true;
    clearInterval(minuterie);
    racine.removeEventListener('pointerdown', passer, true);
    racine.removeEventListener('keydown', passer, true);
  };
  const terminer = (): void => {
    if (fini) return;
    arreter();
    suite();
  };
  const passer = (): void => { if (ecoule >= GESTE_IGNORE_MS) terminer(); };
  const minuterie = setInterval(() => {
    ecoule += PAS_MS;
    const enCours = racine.querySelector('[data-finale="en-cours"]') !== null;
    if (ecoule >= FINALE_AU_PLUS_MS || (ecoule >= DUREE_FINALE_MS && !enCours)) terminer();
  }, PAS_MS);
  racine.addEventListener('pointerdown', passer, true);
  racine.addEventListener('keydown', passer, true);
  return arreter;
}
