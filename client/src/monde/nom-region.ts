/**
 * Le nom d'une région dans une phrase (T40, parent, 19 déc. 2026 : « les Galeries est rallumée,
 * c'est pas très français »). L'article du nom donne l'accord : « Les » est ici toujours féminin.
 */
export function regionRallumee(libelle: string): string {
  if (libelle.startsWith('Les ')) return `${libelle} sont rallumées !`;
  return `${libelle} est ${libelle.startsWith('Le ') ? 'rallumé' : 'rallumée'} !`;
}

/** « Les Galeries » au milieu d'une phrase : « les Galeries ». */
export function regionDansLaPhrase(libelle: string): string {
  return libelle.replace(/^(?:Les|Le|La)(?= )/u, (article) => article.toLowerCase());
}
