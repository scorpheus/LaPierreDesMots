/** Les histoires du livre, dans l'ordre des lieux. Ce module ne se charge qu'avec l'écran du livre. */
import type { EtatMonde } from '@pierre/partage';
import { pageDe, type HistoireLivre, type PageLivre } from '@pierre/partage/livre';
import { LIEUX_CARTE } from '../monde/carte/modele.js';

const BRUTES = import.meta.glob<HistoireLivre>('../../../contenu/livre/*.json', { eager: true, import: 'default' });
const rangDuLieu = (lieu: string): number => LIEUX_CARTE.findIndex(({ code }) => String(code) === lieu);

export const HISTOIRES: readonly HistoireLivre[] = Object.values(BRUTES).sort((a, b) => rangDuLieu(a.lieu) - rangDuLieu(b.lieu));
export const nomDuLieu = (h: HistoireLivre): string => LIEUX_CARTE[rangDuLieu(h.lieu)]?.libelle ?? h.lieu;
export const finsDe = (h: HistoireLivre): readonly PageLivre[] => h.pages.filter((p) => p.fin !== undefined);
export const couvertureDe = (h: HistoireLivre): PageLivre => pageDe(h, h.depart);
/** Un lieu fini donne son histoire, et ne la reprend jamais. */
export const estOuverte = (h: HistoireLivre, monde: EtatMonde | null): boolean =>
  monde?.carte.regions.some((r) => String(r.region) === h.lieu && r.eclatObtenuLe !== null) === true;
