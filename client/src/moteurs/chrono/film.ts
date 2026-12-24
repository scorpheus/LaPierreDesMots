/**
 * LE MONTAGE — ce que l'enfant a posé et que le moteur ne juge pas encore (T88).
 *
 * La règle pure n'a pas bougé : `numeroter` accepte l'image suivante du récit et refuse les autres.
 * Ici, les images se posent librement ; c'est la projection qui les présente au moteur, l'une après
 * l'autre. Les images déjà acquises tiennent le début du film et n'en bougent plus.
 */

/** Où l'enfant a mis chaque image : son identifiant, et le rang de sa case en base 0. */
export type Places = Readonly<Record<string, number>>;
export type Film = readonly (string | null)[];

export interface Montage {
  readonly ordre: readonly string[];
  readonly acquis: Readonly<Record<string, string>>;
  readonly places: Places;
}

/** Combien d'images du début sont acquises. L'ordre est imposé : les acquis sont toujours le début. */
export function nombreAcquis({ ordre, acquis }: Pick<Montage, 'ordre' | 'acquis'>): number {
  const suivante = ordre.findIndex((id) => acquis[id] === undefined);
  return suivante < 0 ? ordre.length : suivante;
}

export function composerFilm(montage: Montage): Film {
  const debut = nombreAcquis(montage);
  return montage.ordre.map((id, rang) => rang < debut ? id
    : montage.ordre.find((autre) => montage.acquis[autre] === undefined && montage.places[autre] === rang) ?? null);
}

/** Pose une image dans une case, ou dans la première case vide. Celle qui s'y trouvait revient à la réserve. */
export function poserDansLeFilm(montage: Montage, id: string, rang?: number): Places {
  const film = composerFilm(montage);
  // Un second toucher sur une carte déjà partie ne la déplace pas.
  if (rang === undefined && film.includes(id)) return montage.places;
  const vise = rang ?? film.indexOf(null);
  if (vise < nombreAcquis(montage) || vise >= film.length || montage.acquis[id] !== undefined) return montage.places;
  return { ...retirerDuFilm(montage.places, film[vise] ?? ''), [id]: vise };
}

export function retirerDuFilm(places: Places, id: string): Places {
  return Object.fromEntries(Object.entries(places).filter(([autre]) => autre !== id));
}

/** Ce qui reste monté après une coupure : seulement ce qui précède la coupure. */
export function garderLeDebut(places: Places, rang: number): Places {
  return Object.fromEntries(Object.entries(places).filter(([, place]) => place < rang));
}
