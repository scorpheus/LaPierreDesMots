/**
 * LE PETIT TOUR DE GOBI (parent, 1er janv. 2027) : une fois les six lieux finis, trois exercices pris dans
 * tout le pays. D'abord ceux où il manque des étoiles, puis ceux dont une question est à revoir, puis ceux
 * qu'on n'a pas vus depuis longtemps. Trois, et c'est fini : rien ne compte les jours.
 *
 * Le choix se fait PAR EXERCICE et se recalcule depuis la progression ; il n'écrit rien.
 */
import type { CodeRegion, EtatRegion, IdNoeud, ProgressionNoeud } from '@pierre/partage';
import type { ItemLeitner, PlanSortie } from '@pierre/partage/pedagogie';

export const TAILLE_DU_TOUR = 3;

export interface EtapeDuTour { readonly noeud: IdNoeud; readonly region: CodeRegion; readonly etoiles: number }

/** L'exercice d'une question à revoir : la clé est « exercice/question » (`cleRevision`). */
const noeudDe = (item: string): string => item.slice(0, Math.max(0, item.lastIndexOf('/')));

export function choisirLePetitTour(regions: readonly EtatRegion[], progression: readonly ProgressionNoeud[],
  dues: readonly ItemLeitner[], maintenant: string): readonly EtapeDuTour[] {
  const regionDe = new Map(regions.filter((region) => region.ouverte).flatMap((region) => region.noeuds.map((noeud) => [String(noeud), region.region] as const)));
  // La première boîte : la dernière réponse était fausse, ou trouvée avec de l'aide.
  const aRevoir = new Set(dues.filter((item) => item.boite === 1).map((item) => noeudDe(item.item)));
  const aujourdhui = maintenant.slice(0, 10);
  const candidats = progression.flatMap((ligne) => {
    const region = regionDe.get(String(ligne.noeud)), etoiles = Number(ligne.etoiles);
    if (region === undefined || etoiles <= 0) return [];
    // Joué aujourd'hui, un exercice laisse passer les autres.
    const rang = (String(ligne.dernierLe).slice(0, 10) === aujourdhui ? 10 : 0) + (etoiles < 3 ? etoiles : aRevoir.has(String(ligne.noeud)) ? 3 : 4);
    return [{ noeud: ligne.noeud, region, etoiles, rang, vuLe: String(ligne.dernierLe) }];
  }).sort((a, b) => a.rang - b.rang || (a.vuLe < b.vuLe ? -1 : a.vuLe > b.vuLe ? 1 : String(a.noeud) < String(b.noeud) ? -1 : 1));
  // À rang égal, on change de lieu.
  const tour: typeof candidats = [];
  while (tour.length < TAILLE_DU_TOUR) {
    const reste = candidats.filter((candidat) => !tour.includes(candidat)), premier = reste[0];
    if (premier === undefined) break;
    tour.push(reste.find((candidat) => candidat.rang === premier.rang && !tour.some((deja) => deja.region === candidat.region)) ?? premier);
  }
  return tour.map(({ noeud, region, etoiles }) => ({ noeud, region, etoiles }));
}

/** Une sortie faite seulement de révisions : le sélecteur, lui, n'en met jamais plus d'une. */
export const estLePetitTour = (sortie: PlanSortie | null): boolean => sortie !== null && sortie.etapes.length > 0 && sortie.etapes.every((etape) => etape.role === 'revision');
