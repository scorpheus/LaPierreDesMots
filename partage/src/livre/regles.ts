/** La mécanique des histoires. Aucun hasard, aucun effet de bord : les mêmes pas donnent toujours la même page. */
import type { ChoixLivre, Condition, EnigmeLivre, EtatLecture, EtatLivre, GainDePage, GarderPage, GenreMemoire, HistoireLivre, LigneLivre, PageLivre, PasLivre } from './types.js';

export const LIVRE_VIDE: EtatLivre = { fins: {}, marquePages: {} };
export const PAS_MAX = 400;

/** « a&!b » : a et pas b. « a|b » : l'un ou l'autre. « vu:page » : page déjà lue. « laisse:lampe » : objet laissé en route. */
export function vrai(si: Condition | undefined, e: EtatLecture): boolean {
  return si === undefined || si === '' || si.split('|').some((groupe) => groupe.split('&').every((brut) => {
    const non = brut.trim().startsWith('!'), nom = brut.trim().replace('!', '');
    return (nom.startsWith('vu:') ? e.vu.has(nom.slice(3)) : e.m.has(nom)) !== non;
  }));
}
export function pageDe(h: HistoireLivre, code: string): PageLivre {
  const page = h.pages.find((p) => p.code === code);
  if (page === undefined) throw new Error(`Page absente de « ${h.code} » : ${code}`);
  return page;
}
export const lignesDe = (h: HistoireLivre, e: EtatLecture): readonly string[] =>
  pageDe(h, e.page).texte.map((l): LigneLivre => (typeof l === 'string' ? { t: l } : l)).filter((l) => vrai(l.si, e)).map((l) => l.t);
export const debutDe = (h: HistoireLivre): EtatLecture => ({ page: h.depart, m: new Set(), vu: new Set() });
export const chosesDe = (h: HistoireLivre, e: EtatLecture, genre: GenreMemoire): readonly string[] => [...e.m].filter((x) => h.memoire[x]?.genre === genre);

export interface ChoixPossible { readonly pas: PasLivre; readonly choix: ChoixLivre }
export const choixDe = (h: HistoireLivre, e: EtatLecture): readonly ChoixPossible[] =>
  (pageDe(h, e.page).choix ?? []).map((choix, rang) => ({ pas: String(rang), choix })).filter(({ choix }) => vrai(choix.si, e));
export function enigmeDe(h: HistoireLivre, e: EtatLecture): EnigmeLivre | null {
  const { enigme } = pageDe(h, e.page);
  return enigme !== undefined && vrai(enigme.si, e) ? enigme : null;
}

/** `plein` : le sac déborde, il faut d'abord dire quel objet reste ici. */
export type Suite = { readonly etat: EtatLecture } | { readonly plein: readonly string[] };

function appliquer(h: HistoireLivre, e: EtatLecture, gain: GainDePage, laisse: string | null): Suite {
  const m = new Set(e.m);
  for (const x of gain.perd ?? []) m.delete(x);
  for (const x of gain.gagne ?? []) { m.add(x); m.delete(`laisse:${x}`); }
  const etat = { page: gain.vers, m, vu: new Set([...e.vu, e.page]) };
  const objets = chosesDe(h, etat, 'objet');
  if (objets.length <= (h.sac ?? Infinity)) return { etat };
  if (laisse === null || !objets.includes(laisse)) return { plein: objets };
  m.delete(laisse);
  m.add(`laisse:${laisse}`);
  return { etat };
}

/** `null` : ce pas n'existe pas sur cette page. */
export function suivre(h: HistoireLivre, e: EtatLecture, pas: PasLivre): Suite | null {
  const coupe = pas.indexOf('-'), geste = coupe < 0 ? pas : pas.slice(0, coupe), laisse = coupe < 0 ? null : pas.slice(coupe + 1);
  const gain = geste === 'e' ? enigmeDe(h, e) : choixDe(h, e).find((c) => c.pas === geste)?.choix ?? null;
  return gain === null ? null : appliquer(h, e, gain, laisse);
}
/** Tous les pas complets possibles depuis une page, objet laissé compris. */
export function suitesDe(h: HistoireLivre, e: EtatLecture): readonly { readonly pas: PasLivre; readonly etat: EtatLecture }[] {
  return [...choixDe(h, e).map((c) => c.pas), ...(enigmeDe(h, e) === null ? [] : ['e'])].flatMap((pas) => {
    const suite = suivre(h, e, pas);
    if (suite === null) return [];
    if ('etat' in suite) return [{ pas, etat: suite.etat }];
    return suite.plein.flatMap((objet) => {
      const apres = suivre(h, e, `${pas}-${objet}`);
      return apres !== null && 'etat' in apres ? [{ pas: `${pas}-${objet}`, etat: apres.etat }] : [];
    });
  });
}

export interface Lecture { readonly pas: readonly PasLivre[]; readonly etats: readonly [EtatLecture, ...EtatLecture[]] }
export const derniere = (l: Lecture): EtatLecture => l.etats.at(-1)!;
/** Rejoue une lecture. Si l'histoire a été corrigée depuis, elle s'arrête à la dernière page encore atteignable. */
export function rejouer(h: HistoireLivre, pas: readonly PasLivre[]): Lecture {
  const etats: [EtatLecture, ...EtatLecture[]] = [debutDe(h)], tenus: PasLivre[] = [];
  for (const un of pas) {
    const suite = suivre(h, etats.at(-1)!, un);
    if (suite === null || !('etat' in suite)) break;
    etats.push(suite.etat);
    tenus.push(un);
  }
  return { pas: tenus, etats };
}
export const reculer = (h: HistoireLivre, l: Lecture): Lecture => rejouer(h, l.pas.slice(0, -1));
/** Revient à la dernière page où l'enfant avait vraiment le choix. */
export function dernierChoix(h: HistoireLivre, l: Lecture): Lecture {
  let rang = l.pas.length - 1;
  while (rang > 0 && choixDe(h, l.etats[rang]!).length + (enigmeDe(h, l.etats[rang]!) === null ? 0 : 1) < 2) rang -= 1;
  return rejouer(h, l.pas.slice(0, Math.max(0, rang)));
}

/** Le plus court chemin vers chaque page, pour l'ouvrir directement dans la page des parents. */
export function cheminsVersPages(h: HistoireLivre): ReadonlyMap<string, readonly PasLivre[]> {
  // Seul compte ce qu'une condition regarde un jour : sinon, l'enquête aurait des millions d'états différents.
  const suivis = new Set(h.pages.flatMap((p) => [...p.texte, ...(p.choix ?? []), ...(p.enigme === undefined ? [] : [p.enigme])])
    .flatMap((x) => (typeof x === 'string' ? [] : x.si?.split(/[|&]/u) ?? [])).map((c) => c.trim().replace('!', '')));
  const cle = (e: EtatLecture): string => [e.page, ...[...e.m].filter((x) => suivis.has(x) || h.memoire[x]?.genre === 'objet').sort(), ...[...e.vu].filter((x) => suivis.has(`vu:${x}`)).sort()].join('|');
  const trouves = new Map<string, readonly PasLivre[]>([[h.depart, []]]);
  const file: { readonly e: EtatLecture; readonly pas: readonly PasLivre[] }[] = [{ e: debutDe(h), pas: [] }], deja = new Set([cle(file[0]!.e)]);
  for (let i = 0; i < file.length && trouves.size < h.pages.length && i < 250_000; i += 1) {
    const { e, pas } = file[i]!;
    for (const suite of suitesDe(h, e)) {
      const k = cle(suite.etat);
      if (deja.has(k)) continue;
      deja.add(k);
      const chemin = [...pas, suite.pas];
      if (!trouves.has(suite.etat.page)) trouves.set(suite.etat.page, chemin);
      file.push({ e: suite.etat, pas: chemin });
    }
  }
  return trouves;
}

/** L'effet d'une page gardée, le même en mémoire et en base. */
export function garder(etat: EtatLivre, { histoire, pas, fin }: Omit<GarderPage, 'profilId'>): EtatLivre {
  const trouvees = etat.fins[histoire] ?? [];
  const { [histoire]: _ancien, ...autres } = etat.marquePages;
  return {
    fins: fin === null || trouvees.includes(fin) ? etat.fins : { ...etat.fins, [histoire]: [...trouvees, fin] },
    marquePages: fin !== null || pas.length === 0 ? autres : { ...autres, [histoire]: [...pas] },
  };
}
