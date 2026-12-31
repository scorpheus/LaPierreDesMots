/** Le livre dont l'enfant est le héros : une histoire est un fichier de `contenu/livre/`, ces types en disent la forme. */

/** « a&!b|vu:page|laisse:objet ». Voir `vrai`. */
export type Condition = string;
export type GenreMemoire = 'objet' | 'ami' | 'indice' | 'souvenir';
export type CodeHistoire = string;

export interface ChoseRetenue {
  readonly genre: GenreMemoire;
  readonly nom: string;
  readonly image?: string;
  /** La phrase écrite dans le carnet, pour un indice. */
  readonly note?: string;
}
export interface LigneLivre { readonly si?: Condition; readonly t: string }
export interface GainDePage { readonly vers: string; readonly gagne?: readonly string[]; readonly perd?: readonly string[] }
export interface ChoixLivre extends GainDePage { readonly texte: string; readonly si?: Condition }
export interface EnigmeLivre extends GainDePage {
  readonly si?: Condition;
  readonly question: string;
  readonly reponses: readonly string[];
  readonly bonne: string;
  /** Dit après une première réponse à côté, puis l'aide de Gobi. Se tromper ne ferme rien. */
  readonly rate: string;
  readonly aide: string;
}
export interface ImageLivre {
  readonly decor: string;
  /** Un tableau dont les bords comptent : il se voit en entier, sur son propre reflet flou, au lieu de remplir la page. */
  readonly entier?: true;
  readonly voile?: 'nuit' | 'soir' | 'pluie';
  readonly decoupes?: readonly string[];
  /** Quand l'histoire dit « tout petit », « très grand » ou « loin sur la mer » : hauteur, levée et plus grande largeur, en part de la place des amis. */
  readonly poses?: readonly ({ readonly h?: number; readonly y?: number; readonly l?: number } | null)[];
}
export interface FinLivre { readonly nom: string; readonly genre: string; readonly cachee?: boolean }
export interface PageLivre {
  readonly numero: number;
  readonly code: string;
  readonly titre: string;
  readonly texte: readonly (string | LigneLivre)[];
  readonly image: ImageLivre;
  readonly choix?: readonly ChoixLivre[];
  readonly enigme?: EnigmeLivre;
  readonly fin?: FinLivre;
}
export interface HistoireLivre {
  readonly code: CodeHistoire;
  readonly niveau: 1 | 2 | 3;
  /** Le nombre de places du sac. Absent : le sac ne se remplit jamais. */
  readonly sac?: number;
  readonly titre: string;
  readonly accroche: string;
  /** La région dont l'Éclat ouvre l'histoire. */
  readonly lieu: string;
  /** Ce qui s'est vraiment passé : pour le parent, jamais montré à l'enfant. */
  readonly verite: string;
  readonly depart: string;
  readonly memoire: Readonly<Record<string, ChoseRetenue>>;
  readonly pages: readonly PageLivre[];
}

/** L'état d'une lecture. Il se recalcule toujours depuis les pas. */
export interface EtatLecture { readonly page: string; readonly m: ReadonlySet<string>; readonly vu: ReadonlySet<string> }
/** Un pas : le rang du choix dans sa page, ou « e » pour l'énigme, puis l'objet laissé si le sac débordait (« 1-lampe »). */
export type PasLivre = string;

export interface EtatLivre {
  /** Les fins déjà trouvées, par histoire. Une fin trouvée le reste. */
  readonly fins: Readonly<Record<CodeHistoire, readonly string[]>>;
  /** La lecture en cours, par histoire. */
  readonly marquePages: Readonly<Record<CodeHistoire, readonly PasLivre[]>>;
}
export interface GarderPage {
  readonly profilId: string;
  readonly histoire: CodeHistoire;
  readonly pas: readonly PasLivre[];
  /** La page de fin atteinte. Elle rejoint les fins trouvées, et le marque-page s'enlève. */
  readonly fin: string | null;
}
export interface PortApiLivre {
  readonly lireLivre: (profilId: string) => Promise<EtatLivre>;
  readonly garderPage: (commande: GarderPage) => Promise<EtatLivre>;
}
