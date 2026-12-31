/**
 * Tout essayer en avance, sans rien noter dans la partie de l'enfant (T108).
 *
 * Les écrans du jeu reçoivent ici un port en mémoire à la place de la sauvegarde : ils ne savent
 * pas que c'est un essai, et rien n'atteint la base.
 */
import { creerHorlogeFigee } from '@pierre/partage';
import type { Horloge } from '@pierre/partage';
import { CODES_ESPECES, DUREE_STADE_MIN, NOMBRE_PARCELLES, etatDuJardin, gestePossible } from '@pierre/partage/jardin';
import type { CodeEspece, GesteJardin, PortApiJardin } from '@pierre/partage/jardin';
import { etatDeLaCuisine, gesteCuisinePossible } from '@pierre/partage/cuisine';
import type { GesteCuisine, PortApiCuisine } from '@pierre/partage/cuisine';
import { LIVRE_VIDE, garder } from '@pierre/partage/livre';
import type { EtatLivre, PortApiLivre } from '@pierre/partage/livre';
import { GRILLES_VIDES, garderGrille } from '@pierre/partage/mots-croises';
import type { EtatGrilles, PortApiGrilles } from '@pierre/partage/mots-croises';
import { CODES_CHEMINS, PIERRES_PAR_CHEMIN, etoilesChemin } from '@pierre/partage/mathematiques';
import type { PierreFinie, PortApiMaths } from '@pierre/partage/mathematiques';

const DE_CHAQUE = 20;

/** Les quinze chemins ouverts, à n'importe quelle étape. */
export function cheminsDEssai(): Pick<PortApiMaths, 'lireChemins' | 'finirPierre'> {
  let pierres: readonly PierreFinie[] = CODES_CHEMINS.flatMap((chemin) =>
    Array.from({ length: PIERRES_PAR_CHEMIN }, (_, rang) => ({ chemin, rang, etoiles: 1 })));
  const etat = () => ({ ok: true as const, valeur: { generationMaths: 0, pierres } });
  return {
    lireChemins: async () => etat(),
    finirPierre: async ({ chemin, rang, erreurs, aideUtilisee }) => {
      const etoiles = etoilesChemin({ erreurs, aideUtilisee });
      pierres = pierres.map((p) => (p.chemin === chemin && p.rang === rang ? { ...p, etoiles: Math.max(p.etoiles, etoiles) } : p));
      return etat();
    },
  };
}

/** Un jardin déjà cultivé, loin dans le passé : les huit espèces sont ouvertes et six plantes sont mûres. */
function jardinPlein(): GesteJardin[] {
  const gestes: GesteJardin[] = [];
  const horloge = creerHorlogeFigee('2026-01-01T08:00:00.000Z');
  const poser = (parcelle: number, geste: GesteJardin['geste'], espece: GesteJardin['espece'] = null): void => {
    gestes.push({ cleGeste: `essai-${String(gestes.length)}`, parcelle, geste, espece, faitLe: String(horloge.maintenant()) });
  };
  const cultiver = (parcelle: number, espece: CodeEspece, recolter: boolean): void => {
    poser(parcelle, 'planter', espece);
    for (let stade = 0; stade < 3; stade += 1) { poser(parcelle, 'arroser'); horloge.avancer({ minutes: DUREE_STADE_MIN[espece] + 1 }); }
    if (recolter) poser(parcelle, 'recolter');
  };
  for (let parcelle = 0; parcelle < NOMBRE_PARCELLES; parcelle += 1) poser(parcelle, 'becher');
  for (let tour = 0; tour < CODES_ESPECES.length; tour += 1) cultiver(0, 'radis', true);
  CODES_ESPECES.slice(-NOMBRE_PARCELLES).forEach((espece, parcelle) => { cultiver(parcelle, espece, false); });
  return gestes;
}

export function jardinDEssai(horloge: Horloge): PortApiJardin {
  const gestes = jardinPlein();
  const lire = () => etatDuJardin(gestes, gestes.length + DE_CHAQUE, String(horloge.maintenant()));
  return {
    lireJardin: async () => lire(),
    poserGesteJardin: async ({ cleGeste, parcelle, geste, espece }) => {
      if (gestePossible(lire(), geste, parcelle, espece)) gestes.push({ cleGeste, parcelle, geste, espece, faitLe: String(horloge.maintenant()) });
      return lire();
    },
  };
}

/** Le livre se lit comme pour de vrai : les fins et le marque-page tiennent le temps de l'essai. */
export function livreDEssai(): PortApiLivre {
  let etat: EtatLivre = LIVRE_VIDE;
  return {
    lireLivre: async () => etat,
    garderPage: async (page) => { etat = garder(etat, page); return etat; },
  };
}

/** Les mots croisés et l'anglais : les étoiles tiennent le temps de l'essai. */
export function grillesDEssai(): PortApiGrilles {
  let etat: EtatGrilles = GRILLES_VIDES;
  return {
    lireGrilles: async () => etat,
    garderGrille: async (commande) => { etat = garderGrille(etat, commande); return etat; },
  };
}

/** Vingt légumes et fleurs de chaque sorte : toutes les recettes sont à portée. */
export function cuisineDEssai(horloge: Horloge): PortApiCuisine {
  const gestes: GesteCuisine[] = [];
  const recoltes = Object.fromEntries(CODES_ESPECES.map((espece) => [espece, DE_CHAQUE]));
  const lire = () => etatDeLaCuisine(gestes, recoltes, String(horloge.maintenant()));
  return {
    lireCuisine: async () => lire(),
    poserGesteCuisine: async ({ profilId: _profil, ...geste }) => {
      if (gesteCuisinePossible(lire(), geste)) gestes.push({ ...geste, faitLe: String(horloge.maintenant()) } as GesteCuisine);
      return lire();
    },
  };
}
