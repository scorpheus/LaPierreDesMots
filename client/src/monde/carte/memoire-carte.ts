/**
 * Ce que la carte retient LE TEMPS DE LA SESSION, et rien de plus : les Éclats déjà vus, le dernier
 * lieu choisi, la part de couleur déjà montrée. Aucune donnée enregistrée (T70) : tout se recalcule
 * depuis le monde, et une session neuve repart de ce qui est acquis.
 *
 * Les Éclats « déjà vus » sont ceux du PREMIER monde lu dans la session. Une sauvegarde avancée montre
 * donc tout de suite ses lieux en couleurs, sans rejouer six fêtes ; seul un Éclat gagné depuis en a une.
 */
import type { QueryClient } from '@tanstack/react-query';
import type { CodeRegion, EtatMonde } from '@pierre/partage';

export interface MemoireCarte {
  eclatsVus: ReadonlySet<string> | null;
  lieuChoisi: CodeRegion | null;
  /** Part coloriée déjà montrée, par région : la couleur repart de là et gagne le reste. */
  readonly partsMontrees: Map<string, number>;
}

/** Rangée par magasin (une session de jeu), puis par joueur. */
const memoires = new WeakMap<object, Map<string, MemoireCarte>>();

export function memoireDeCarte(session: object, profil: string): MemoireCarte {
  const parProfil = memoires.get(session) ?? new Map<string, MemoireCarte>();
  memoires.set(session, parProfil);
  const memoire = parProfil.get(profil) ?? { eclatsVus: null, lieuChoisi: null, partsMontrees: new Map<string, number>() };
  parProfil.set(profil, memoire);
  return memoire;
}

export function eclatsDuMonde(monde: EtatMonde): readonly CodeRegion[] {
  return [...monde.carte.regions]
    .sort((a, b) => a.ordre - b.ordre)
    .filter((region) => region.eclatObtenuLe !== null)
    .map((region) => region.region);
}

/** Les Éclats gagnés depuis le premier monde lu. Le premier appel n'en rend donc aucun. */
export function eclatsNouveaux(memoire: MemoireCarte, monde: EtatMonde): readonly CodeRegion[] {
  const presents = eclatsDuMonde(monde);
  const vus = memoire.eclatsVus;
  // Une partie remise à zéro perd ses Éclats : regagnés, ils se fêtent à nouveau.
  memoire.eclatsVus = new Set(vus === null ? presents.map(String) : presents.map(String).filter((code) => vus.has(code)));
  return vus === null ? [] : presents.filter((code) => !vus.has(String(code)));
}

export function marquerEclatsVus(memoire: MemoireCarte, codes: readonly CodeRegion[]): void {
  memoire.eclatsVus = new Set([...(memoire.eclatsVus ?? []), ...codes.map(String)]);
}

/**
 * Note les Éclats dès qu'un écran, quel qu'il soit, lit le monde du joueur. Sans cela, un enfant qui
 * part jouer sans passer par la carte y trouverait son Éclat déjà posé, sans fête.
 */
export function suivreLesEclats(file: QueryClient, session: object): () => void {
  const noter = (cle: readonly unknown[], donnees: unknown): void => {
    const profil = cle[1];
    if (cle[0] !== 'monde' || typeof profil !== 'string' || !estUnMonde(donnees)) return;
    eclatsNouveaux(memoireDeCarte(session, profil), donnees);
  };
  const cache = file.getQueryCache();
  for (const requete of cache.getAll()) noter(requete.queryKey, requete.state.data);
  return cache.subscribe(({ query }) => { noter(query.queryKey, query.state.data); });
}

/** `['monde', 'stades']` et `['monde', 'regions']` partagent la racine de clé sans être un monde. */
function estUnMonde(donnees: unknown): donnees is EtatMonde {
  return typeof donnees === 'object' && donnees !== null
    && Array.isArray((donnees as { carte?: { regions?: unknown } }).carte?.regions);
}
