/** Tout ce que l'enfant lit au jardin, et ce que chaque parcelle attend de lui. */
import type { CodeEspece, CodeGesteJardin, EtatJardin, EtatParcelle } from '@pierre/partage/jardin';

export type ConsigneJardin = CodeGesteJardin | 'jouer' | 'pousser';

export const CONSIGNES_JARDIN: Readonly<Record<ConsigneJardin, string>> = {
  recolter: 'Ta plante est mûre. Ramasse-la !',
  arroser: 'Ta plante a soif. Arrose-la !',
  planter: 'Touche la terre et choisis tes graines.',
  becher: 'Touche l’herbe pour bêcher la terre.',
  jouer: 'Joue pour gagner des graines.',
  pousser: 'Tes plantes poussent. Joue, puis reviens !',
};
export const TEXTES_JARDIN = {
  choix: 'Choisis tes graines.',
  panier: 'Mes récoltes',
  nouvelle: 'Bravo ! Tu as une plante de plus.',
  panneLecture: 'Le jardin ne s’ouvre pas encore.',
  panneEcriture: 'La sauvegarde attend encore.',
} as const;

export const NOMS_ESPECES: Readonly<Record<CodeEspece, string>> = {
  radis: 'radis', tulipe: 'tulipe', carotte: 'carotte', marguerite: 'marguerite',
  salade: 'salade', tournesol: 'tournesol', tomate: 'tomate', citrouille: 'citrouille',
};

/** Le geste que fait un toucher sur cette parcelle, ou `null` quand la plante pousse seule. */
export function gesteAttendu(p: EtatParcelle): CodeGesteJardin | null {
  if (p.terre === 'herbe') return 'becher';
  if (p.terre === 'bechee') return 'planter';
  if (p.stade === 3) return 'recolter';
  return p.soif ? 'arroser' : null;
}

/** Une seule consigne à la fois : ce qui est mûr, puis ce qui a soif, puis ce qui se plante. */
export function consigneJardin(etat: EtatJardin): ConsigneJardin {
  const attendus = new Set(etat.parcelles.map(gesteAttendu));
  if (attendus.has('recolter')) return 'recolter';
  if (attendus.has('arroser')) return 'arroser';
  if (!attendus.has('planter') && !attendus.has('becher')) return 'pousser';
  if (etat.graines === 0) return 'jouer';
  return attendus.has('planter') ? 'planter' : 'becher';
}

/** Le nom d'une parcelle pour un lecteur d'écran. */
export function nomParcelle(p: EtatParcelle): string {
  const debut = `Parcelle ${String(p.parcelle + 1)}`;
  if (p.terre === 'herbe') return `${debut}, herbe à bêcher`;
  if (p.terre === 'bechee' || p.espece === null) return `${debut}, terre prête à planter`;
  const suite = p.stade === 3 ? 'à récolter' : p.soif ? 'à arroser' : 'qui pousse';
  return `${debut}, ${NOMS_ESPECES[p.espece]} ${suite}`;
}
