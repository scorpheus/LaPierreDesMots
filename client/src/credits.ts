// L'auteur et la licence du jeu (T92, 26 décembre 2026). Un seul endroit pour les écrans ;
// `tests/unitaires/licence-et-credits.test.ts` le tient d'accord avec LICENSE, package.json et le README.
export const AUTEUR = 'Thomas Simonnet';
export const PSEUDO = 'Scorpheus';

export const LICENCE = {
  nom: 'PolyForm Noncommercial 1.0.0',
  adresse: 'https://polyformproject.org/licenses/noncommercial/1.0.0'
} as const;

/** Les demandes passent par GitHub : aucune adresse électronique n'est affichée. */
export const CONTACT = 'https://github.com/scorpheus/LaPierreDesMots/issues';

export const POLICES_CREDITEES = [
  { famille: 'Andika', auteur: 'SIL International' },
  { famille: 'OpenDyslexic', auteur: 'Abbie Gonzalez' },
  { famille: 'Atkinson Hyperlegible', auteur: 'Braille Institute of America' },
  { famille: 'Fredoka', auteur: 'The Fredoka Project Authors' }
] as const;
