/**
 * LES DEUX RIVES — T88. Une corde va d'un bord à l'autre : chaque paire a donc une carte de chaque côté.
 *
 * Le mot est à gauche et son image à droite. Quand les deux cartes sont des mots, celle que l'exercice
 * écrit en premier est à gauche (« petit » et « petite », « fleur » et « rose ») : la rive a un sens, et ce
 * sens est le même pour toutes les paires. L'ordre de chaque rive reste le mélange tiré par `Alea`.
 */
export interface Rives<T> {
  readonly gauche: readonly T[];
  readonly droite: readonly T[];
}

interface CarteAPlacer {
  readonly id: string;
  readonly face: string;
  readonly asset: unknown;
  readonly paire: string;
}

/** `cartes` : ce que l'écran montre, dans l'ordre mélangé. `ecrites` : l'exercice, dans l'ordre du fichier. */
export function composerRives<T extends CarteAPlacer>(cartes: readonly T[], ecrites: readonly CarteAPlacer[]): Rives<T> {
  const estImage = (carte: CarteAPlacer): boolean => carte.face === 'image' && carte.asset !== null;
  const aGauche = (carte: CarteAPlacer): boolean => {
    const paire = ecrites.filter((c) => c.paire === carte.paire);
    if (paire.filter(estImage).length === 1) return !estImage(carte);
    return paire[0]?.id === carte.id;
  };
  const gauche = cartes.filter(aGauche);
  const droite = cartes.filter((carte) => !aGauche(carte));
  // T77 : la réponse n'est jamais juste en face. Une paire n'apparaît qu'une fois par rive, donc cet
  // échange en répare une sans en créer une autre. À deux paires, l'interdire donnerait la réponse.
  if (gauche.length === droite.length && droite.length >= 3) {
    for (let i = 0; i < droite.length; i += 1) {
      const [ici, suivante] = [droite[i], droite[(i + 1) % droite.length]];
      if (ici === undefined || suivante === undefined || ici.paire !== gauche[i]?.paire) continue;
      droite[i] = suivante;
      droite[(i + 1) % droite.length] = ici;
    }
  }
  return { gauche, droite };
}
