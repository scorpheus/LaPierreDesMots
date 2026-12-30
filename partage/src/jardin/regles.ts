/**
 * Règles du jardin (T48), sans horloge ni base : l'état se rejoue depuis le journal des gestes.
 * Contrat : Docs/jardin-construction-2026-12-23.md.
 */
import { creerHorlogeFigee } from '../horloge.js';
import {
  CODES_ESPECES, NOMBRE_PARCELLES,
  type CodeEspece, type CodeGesteJardin, type EtatJardin, type EtatParcelle, type GesteJardin, type StadePlante,
} from './types.js';

/** Minutes entre un arrosage et le stade suivant. */
export const DUREE_STADE_MIN: Readonly<Record<CodeEspece, number>> = {
  radis: 5, tulipe: 5, carotte: 10, marguerite: 10, salade: 20, tournesol: 20, tomate: 40, citrouille: 40,
};

const ESPECES_AU_DEPART = 4;
const RECOLTES_PAR_ESPECE = 2;
const MURE: StadePlante = 3;

interface Parcelle {
  terre: EtatParcelle['terre'];
  espece: CodeEspece | null;
  stade: StadePlante;
  /** ISO de l'arrosage en cours, `null` quand la plante a soif ou qu'elle est mûre. */
  arroseeLe: string | null;
}

/**
 * Donne le stade gagné depuis l'arrosage, un seul au plus. L'écart se prend en valeur absolue :
 * un arrosage daté loin dans le futur vient d'une horloge remise à l'heure, et la plante ne doit
 * pas l'attendre. Une date illisible fait grandir aussi, jamais bloquer.
 */
function grandir(parcelle: Parcelle, instantIso: string): void {
  if (parcelle.arroseeLe === null || parcelle.espece === null) return;
  const ecart = Math.abs(Date.parse(instantIso) - Date.parse(parcelle.arroseeLe));
  if (ecart < DUREE_STADE_MIN[parcelle.espece] * 60_000) return;
  parcelle.stade = Math.min(parcelle.stade + 1, MURE) as StadePlante;
  parcelle.arroseeLe = null;
}

const aSoif = (p: Parcelle): boolean => p.terre === 'plantee' && p.stade < MURE && p.arroseeLe === null;

function prochainStade(p: Parcelle): string | null {
  if (p.arroseeLe === null || p.espece === null) return null;
  const horloge = creerHorlogeFigee(p.arroseeLe);
  horloge.avancer({ minutes: DUREE_STADE_MIN[p.espece] });
  return String(horloge.maintenant());
}

const especesOuvertes = (recoltes: number): readonly CodeEspece[] =>
  CODES_ESPECES.slice(0, ESPECES_AU_DEPART + Math.floor(recoltes / RECOLTES_PAR_ESPECE));

/**
 * Rejoue le journal, dans son ordre. Un geste réémis ou impossible est ignoré. Les graines ne
 * sont pas vérifiées ici : si le total gagné baisse, ce qui est déjà planté reste planté.
 * `cuisinees` : ce que le chaudron a déjà pris.
 */
export function etatDuJardin(gestes: readonly GesteJardin[], grainesGagnees: number, maintenantIso: string,
  cuisinees: Readonly<Partial<Record<CodeEspece, number>>> = {}): EtatJardin {
  const parcelles = Array.from({ length: NOMBRE_PARCELLES },
    (): Parcelle => ({ terre: 'herbe', espece: null, stade: 0, arroseeLe: null }));
  const recoltes: Partial<Record<CodeEspece, number>> = {};
  const vues = new Set<string>();
  let plantees = 0;
  let recoltees = 0;

  for (const { cleGeste, parcelle: rang, geste, espece, faitLe } of gestes) {
    const parcelle = parcelles[rang];
    if (parcelle === undefined || vues.has(cleGeste)) continue;
    vues.add(cleGeste);
    grandir(parcelle, faitLe);
    if (geste === 'becher' && parcelle.terre === 'herbe') {
      parcelle.terre = 'bechee';
    } else if (geste === 'planter' && parcelle.terre === 'bechee' && espece !== null && especesOuvertes(recoltees).includes(espece)) {
      Object.assign(parcelle, { terre: 'plantee', espece, stade: 0, arroseeLe: null } satisfies Parcelle);
      plantees += 1;
    } else if (geste === 'arroser' && aSoif(parcelle)) {
      parcelle.arroseeLe = faitLe;
    } else if (geste === 'recolter' && parcelle.espece !== null && parcelle.stade === MURE) {
      recoltes[parcelle.espece] = (recoltes[parcelle.espece] ?? 0) + 1;
      recoltees += 1;
      Object.assign(parcelle, { terre: 'bechee', espece: null, stade: 0, arroseeLe: null } satisfies Parcelle);
    }
  }

  return {
    parcelles: parcelles.map((p, parcelle) => {
      grandir(p, maintenantIso);
      return { parcelle, terre: p.terre, espece: p.espece, stade: p.stade, soif: aSoif(p), prochainStadeLe: prochainStade(p) };
    }),
    graines: Math.max(0, grainesGagnees - plantees),
    recoltes,
    panier: Object.fromEntries(CODES_ESPECES.flatMap((espece) => {
      const reste = (recoltes[espece] ?? 0) - (cuisinees[espece] ?? 0);
      return reste > 0 ? [[espece, reste]] : [];
    })),
    especesOuvertes: especesOuvertes(recoltees),
  };
}

/** Vrai quand le geste change quelque chose maintenant. Une graine est nécessaire pour planter. */
export function gestePossible(etat: EtatJardin, geste: CodeGesteJardin, parcelle: number, espece: CodeEspece | null): boolean {
  const cible = etat.parcelles[parcelle];
  if (cible === undefined) return false;
  switch (geste) {
    case 'becher': return cible.terre === 'herbe';
    case 'planter': return cible.terre === 'bechee' && etat.graines > 0 && espece !== null && etat.especesOuvertes.includes(espece);
    case 'arroser': return cible.soif;
    case 'recolter': return cible.stade === MURE;
  }
}
