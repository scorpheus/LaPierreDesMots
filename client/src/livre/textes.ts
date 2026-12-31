/** Les mots du livre, pour l'enfant. Les histoires, elles, sont dans `contenu/livre/`. */
export const TEXTES_LIVRE = {
  titre: 'Le livre des histoires',
  choisir: 'Quelle histoire veux-tu lire ?',
  aucune: 'Finis un lieu de la carte, et son histoire s’ouvre ici !',
  panneLecture: 'Le livre ne s’ouvre pas.',
  panneEcriture: 'Ta page n’est pas gardée.',
  plusBas: 'La suite est plus bas',
  plein: 'Ton sac est plein !',
  laisser: 'Que laisses-tu ici ?',
  pause: 'Bravo, tu as lu beaucoup de pages !',
  pauseTexte: 'Ton marque-page est posé. Tu continues, ou tu gardes la suite pour demain ?',
} as const;
export const NIVEAUX = { 1: 'Je choisis', 2: 'Je remplis mon sac', 3: 'Je mène l’enquête' } as const;
/** Une longue histoire propose une pause ici, une seule fois. */
export const PAGE_DE_PAUSE = 28;
export const majuscule = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** « 1 fin trouvée sur 7 ». */
export const compteFins = (n: number, total: number): string =>
  n === 0 ? `${String(total)} fins à trouver` : `${String(n)} fin${n > 1 ? 's' : ''} trouvée${n > 1 ? 's' : ''} sur ${String(total)}`;
