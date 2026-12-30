/** Tout ce que l'enfant lit à la cuisine, et la mine de chaque recette. */
import type { CodeEspece } from '@pierre/partage/jardin';
import type { CodeEffet, Recette } from '@pierre/partage/cuisine';

export const TEXTES_CUISINE = {
  choisir: 'Mets deux choses dans le chaudron.',
  encoreUne: 'Ajoute encore une chose.',
  vide: 'Ton panier est vide. Va au jardin !',
  manque: 'Il manque une chose. Va au jardin !',
  remuer: 'Tourne la cuillère !',
  encore: 'Tourne encore !',
  panneLecture: 'La cuisine ne s’ouvre pas encore.',
  panneEcriture: 'La sauvegarde attend encore.',
  livre: 'Mon livre de recettes',
  etagere: 'Mon étagère',
  etagereVide: 'Rien n’est prêt. Fais une recette !',
  aTrouver: 'À trouver',
} as const;

export const UN_INGREDIENT: Readonly<Record<CodeEspece, string>> = {
  radis: 'un radis', tulipe: 'une tulipe', carotte: 'une carotte', marguerite: 'une marguerite',
  salade: 'une salade', tournesol: 'un tournesol', tomate: 'une tomate', citrouille: 'une citrouille',
};

/** La couleur que chaque récolte donne au bouillon. */
export const TEINTES: Readonly<Record<CodeEspece, string>> = {
  radis: '#ec6a9c', tulipe: '#f0607a', carotte: '#f39332', marguerite: '#c3e6f4',
  salade: '#86c64c', tournesol: '#ffcd45', tomate: '#e34d38', citrouille: '#eb9d35',
};

export type FormePlat = 'soupe' | 'puree' | 'assiette' | 'gateau';
interface Mine { readonly nom: string; readonly couleur: string; readonly forme?: FormePlat }
/** `forme` : pour les plats. Une potion est toujours dans sa fiole. */
const MINES: Readonly<Record<string, Mine>> = {
  'radis-radis': { nom: 'Les radis qui croquent', couleur: '#f6b9cf', forme: 'assiette' },
  'carotte-carotte': { nom: 'La purée de carottes', couleur: '#f79c3f', forme: 'puree' },
  'tomate-tomate': { nom: 'La soupe de tomates', couleur: '#df4a34', forme: 'soupe' },
  'citrouille-citrouille': { nom: 'Le gâteau de citrouille', couleur: '#e99a38', forme: 'gateau' },
  'radis-carotte': { nom: 'La soupe rose', couleur: '#f39a98', forme: 'soupe' },
  'radis-salade': { nom: 'La salade du jardin', couleur: '#a9d873', forme: 'assiette' },
  'carotte-salade': { nom: 'Le repas du lapin', couleur: '#cfe08a', forme: 'assiette' },
  'carotte-tomate': { nom: 'La soupe du soleil', couleur: '#f6862f', forme: 'soupe' },
  'carotte-citrouille': { nom: 'La crème orange', couleur: '#f8b455', forme: 'puree' },
  'salade-tomate': { nom: 'La salade de tomates', couleur: '#d5e59a', forme: 'assiette' },
  'salade-salade': { nom: 'La bouillie de crapaud', couleur: '#7ea83a', forme: 'puree' },
  'radis-tomate': { nom: 'La sauce qui pique', couleur: '#d92f27', forme: 'soupe' },
  'radis-citrouille': { nom: 'La purée de chaussette', couleur: '#b39a78', forme: 'puree' },
  'salade-citrouille': { nom: 'La soupe de boue', couleur: '#8a7244', forme: 'soupe' },
  'tomate-citrouille': { nom: 'La soupe à bulles', couleur: '#ea7145', forme: 'soupe' },
  'tulipe-tulipe': { nom: 'La potion de fête', couleur: '#ff5f9e' },
  'marguerite-marguerite': { nom: 'La potion de neige', couleur: '#8adcff' },
  'tournesol-tournesol': { nom: 'La potion de lumière', couleur: '#ffdb4d' },
  'marguerite-tournesol': { nom: 'La potion arc-en-ciel', couleur: '#6ea4ff' },
  'tulipe-marguerite': { nom: 'La potion des étoiles', couleur: '#8a62e6' },
  'tulipe-tournesol': { nom: 'La potion d’or', couleur: '#f0b32a' },
  'farce-radis': { nom: 'La potion hic', couleur: '#f58cba' },
  'farce-carotte': { nom: 'La potion mini', couleur: '#f8ab58' },
  'farce-salade': { nom: 'La potion à pois', couleur: '#9bd454' },
  'farce-tomate': { nom: 'La potion ballon', couleur: '#f26c56' },
  'farce-citrouille': { nom: 'La potion à l’envers', couleur: '#dd9444' },
};
export const mineDe = ({ code }: Pick<Recette, 'code'>): Mine => MINES[code] ?? { nom: code, couleur: '#cccccc' };

const GRIMACES: Readonly<Record<string, string>> = {
  'salade-salade': 'Beurk ! Ça colle aux dents !',
  'radis-tomate': 'Oh là là ! Ça pique !',
  'radis-citrouille': 'Pouah ! Ça sent les pieds !',
  'salade-citrouille': 'Beurk ! On dirait de la boue !',
  'tomate-citrouille': 'Burp ! Ça fait des bulles !',
};
const EFFETS: Readonly<Record<CodeEffet, (nom: string) => string>> = {
  fete: (nom) => `C’est la fête autour de ${nom} !`,
  neige: (nom) => `La neige tombe sur ${nom} !`,
  lumiere: (nom) => `${nom} brille comme le soleil !`,
  arc: (nom) => `Un arc-en-ciel brille derrière ${nom} !`,
  etoiles: (nom) => `${nom} porte un ciel plein d’étoiles !`,
  or: (nom) => `${nom} brille comme de l’or !`,
  hic: (nom) => `Hic ! ${nom} a le hoquet !`,
  mini: (nom) => `Oh ! ${nom} est tout mini !`,
  pois: (nom) => `${nom} a des pois partout !`,
  ballon: (nom) => `${nom} gonfle comme un ballon !`,
  envers: (nom) => `${nom} a la tête en bas !`,
};

/** Ce qui arrive à l'ami qui goûte. Jamais un reproche : même un plat raté le fait rire. */
export function phraseDeGout(recette: Recette, nom: string, prefere: boolean): string {
  if (recette.effet !== null) return EFFETS[recette.effet](nom);
  if (prefere) return `C’est le plat préféré de ${nom} !`;
  return recette.sorte === 'drole' ? `${GRIMACES[recette.code] ?? 'Beurk !'} Mais ${nom} en veut encore.` : `Miam ! ${nom} se régale.`;
}
export const questionDeGout = ({ effet }: Recette): string => effet === null ? 'Qui va goûter ?' : 'Qui va boire la potion ?';
