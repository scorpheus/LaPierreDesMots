/**
 * Les dessins communs aux scènes des chemins. Tout est en SVG : une scène s'agrandit d'un
 * bloc, sans déborder, debout comme couchée. Unités : 700 de large.
 */
import { useId, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import type { CodeChemin, ExerciceDe, TypeExerciceChemin } from '@pierre/partage/mathematiques';
import { lieuDuChemin, textePoids } from '@pierre/partage/mathematiques';
import { urlAsset } from '../../api/client.js';

export const TRAIT = 'var(--trait, #1b2440)';
export const PARCHEMIN = 'var(--parchemin, #fff6e3)';
export const JAUNE = '#ffe9a8';
export const OR = '#e79a00';
export const VERT = '#8be3bb';
export const PECHE = '#ffd0a8';
export const BLEU = '#1c7fc0';
export const BLEU_CLAIR = '#d3ecfa';
/** Le bord d'une place à remplir. */
export const TIRET = { stroke: OR, strokeWidth: 7, strokeDasharray: '16 11' } as const;

/** Ce qu'une scène reçoit : l'exercice et ce qu'il faut montrer. Elle ne décide de rien. */
export interface ProprietesScene<T extends TypeExerciceChemin> {
  readonly e: ExerciceDe<T>;
  /** Les gestes acceptés. */
  readonly poses: readonly number[];
  /** Le geste refusé et ce qui était posé avec lui, le temps de le montrer. */
  readonly essai: readonly number[] | null;
  readonly aide: 0 | 1 | 2;
  readonly reussi: boolean;
  /** Le geste à entourer de bleu, au deuxième appui sur l'aide. */
  readonly cible: number | null;
  readonly toucher: (valeur: number) => void;
  /** Reprendre ce qui est posé à cette place (T93). */
  readonly enlever: (rang: number) => void;
  /** Le dernier geste a posé quelque chose : lui seul arrive en bougeant. */
  readonly vientDePoser: boolean;
  /** Le dessin de Gobi à son stade, et celui de Gobi content. */
  readonly gobi: string;
}
export const dernier = (valeurs: readonly number[] | null): number | null => valeurs?.[valeurs.length - 1] ?? null;
export const somme = (valeurs: readonly number[]): number => valeurs.reduce((s, v) => s + v, 0);
export const serie = <T,>(n: number, f: (rang: number) => T): T[] => Array.from({ length: Math.max(0, n) }, (_, i) => f(i));
/** Une variable CSS lue par les animations de `chemins.css`. */
export const variables = (v: Readonly<Record<`--${string}`, string>>): CSSProperties => v as CSSProperties;

export const imageChemin = (nom: string): string => urlAsset(`assets/mathematiques/chemins/${nom}.webp`);
/** Le train peint du jeu de lecture : la locomotive regarde à gauche. */
export const imageTrain = (nom: 'locomotive' | 'wagon'): string => urlAsset(`assets/decoupes/${nom}.webp`);
export const cheminDuPaysage = (chemin: CodeChemin): string => `assets/mathematiques/chemins/${lieuDuChemin(chemin)}.webp`;
export const imagePaysage = (chemin: CodeChemin): string => urlAsset(cheminDuPaysage(chemin));
const OBJETS = ['bille', 'carotte', 'cartable', 'citron', 'pain', 'pomme-panier', 'quille', 'raisin', 'salade', 'tomate'] as const;
/** Les objets peints des scènes (31 déc. 2026). */
const PEINTS = ['pierre-grise', 'pierre-claire', 'eau', 'berge', 'haie', 'porte-fermee', 'porte-ouverte', 'bourse', 'cadran', 'gare', 'pancarte', 'terre', 'sac-etiquette',
  'caisse-etiquette', 'graine', 'sac', 'sac-bleu', 'charrette', 'tarte', 'assiette', 'piece-centimes', 'piece-un', 'piece-deux', 'billet-5', 'billet-10', 'billet-20', 'billet-50', 'poids',
  'balance-pied', 'balance-plateau', 'balance-fleau', 'planche-clous', 'mur', 'herbe', 'planche', 'maison-rouge', 'maison-bleue', 'maison-jaune', 'maison-verte', 'maison-orange',
  'maison-rose', 'maison-violette', 'maison-grise', 'arbre', 'ecole'] as const;
export type ObjetPeint = (typeof PEINTS)[number];
/** Demande d'avance les petites images des exercices : elles sont là quand la pierre s'ouvre. */
export function prechargerImagesChemins(): void {
  for (const nom of [...OBJETS.map((objet) => `objet-${objet}`), 'filou', 'gobi-joie', ...PEINTS]) new window.Image().src = imageChemin(nom);
}

/**
 * Téléphone debout : une scène de 700 unités y fait moins de 400 px. Les scènes où l'on touche de petites
 * cases se rangent alors autrement, pour garder des cibles de 64 px (R16).
 */
const ETROIT = '(max-width: 479px)';
const ecouterLargeur = (prevenir: () => void): (() => void) => {
  if (typeof globalThis.matchMedia !== 'function') return () => undefined;
  const requete = globalThis.matchMedia(ETROIT);
  requete.addEventListener('change', prevenir);
  return () => { requete.removeEventListener('change', prevenir); };
};
export const useEtroit = (): boolean =>
  useSyncExternalStore(ecouterLargeur, () => typeof globalThis.matchMedia === 'function' && globalThis.matchMedia(ETROIT).matches);

export function Dessin({ l, h, nom, haut = false, children }: { readonly l: number; readonly h: number; readonly nom: string; /** Plus haut que l'écran du téléphone : la page défile. */ readonly haut?: boolean; readonly children: ReactNode }): ReactElement {
  return <svg className={haut ? 'chemin-dessin chemin-dessin--haut' : 'chemin-dessin'} viewBox={`0 0 ${String(l)} ${String(h)}`} role="group" aria-label={nom}>{children}</svg>;
}
export function Txt({ x, y, t = 40, fond = TRAIT, children }: { readonly x: number; readonly y: number; readonly t?: number; readonly fond?: string; readonly children: ReactNode }): ReactElement {
  return <text x={x} y={y} fontSize={t} fill={fond} textAnchor="middle" dominantBaseline="central">{children}</text>;
}
export function Boite({ x, y, l, h, r = 16, fond = PARCHEMIN }: { readonly x: number; readonly y: number; readonly l: number; readonly h: number; readonly r?: number; readonly fond?: string }): ReactElement {
  return <rect x={x} y={y} width={l} height={h} rx={r} fill={fond} stroke={TRAIT} strokeWidth="5" />;
}
/** Une étiquette centrée sur x, y. */
export function Etiquette({ x, y, l, h, t = 44, fond = PARCHEMIN, children }: { readonly x: number; readonly y: number; readonly l: number; readonly h: number; readonly t?: number; readonly fond?: string; readonly children?: ReactNode }): ReactElement {
  return <g><Boite x={x - l / 2} y={y - h / 2} l={l} h={h} fond={fond} />{children === undefined ? null : <Txt x={x} y={y + 2} t={t}>{children}</Txt>}</g>;
}
export function PlaceVide({ x, y, l, h, r = 16 }: { readonly x: number; readonly y: number; readonly l: number; readonly h: number; readonly r?: number }): ReactElement {
  return <rect x={x} y={y} width={l} height={h} rx={r} fill={JAUNE} {...TIRET} />;
}
export function Panneau({ h }: { readonly h: number }): ReactElement {
  return <rect x="4" y="4" width="692" height={h - 8} rx="28" fill={PARCHEMIN} stroke={TRAIT} strokeWidth="6" />;
}
export function Image({ nom, x, y, t }: { readonly nom: string; readonly x: number; readonly y: number; readonly t: number }): ReactElement {
  return <image href={imageChemin(nom)} x={x} y={y} width={t} height={t} />;
}

/** Un objet peint, étiré à la place exacte que la scène lui donne : ce qui se mesure reste juste. `coupe` : il la remplit sans se déformer. */
export function Peint({ nom, x, y, l, h, coupe = false }: { readonly nom: ObjetPeint; readonly x: number; readonly y: number; readonly l: number; readonly h: number; readonly coupe?: boolean }): ReactElement {
  return <image href={imageChemin(nom)} x={x} y={y} width={l} height={h} preserveAspectRatio={coupe ? 'xMidYMin slice' : 'none'} />;
}
/** Une planche de bois : sa longueur est celle qu'on mesure. */
export function Bois({ x, y, l, h }: { readonly x: number; readonly y: number; readonly l: number; readonly h: number }): ReactElement {
  return <><Peint nom="planche" x={x} y={y} l={l} h={h} /><rect x={x} y={y} width={l} height={h} rx="5" fill="none" stroke="#6b431c" strokeWidth="5" /></>;
}

/** Gobi content surgit dans la scène quand l'exercice est réussi. Il ne se touche pas. */
export function GobiSurgit({ x, y, t = 180 }: { readonly x: number; readonly y: number; readonly t?: number }): ReactElement {
  return <g transform={`translate(${String(x)} ${String(y)})`} pointerEvents="none"><g className="chemin-gobi-surgit"><image href={imageChemin('gobi-joie')} x={-t / 2} y={-t / 2} width={t} height={t} /></g></g>;
}

/** La couronne des dix-huit étoiles : dorée quand elle est gagnée, vide tant qu'il en reste à prendre. */
export function Couronne({ gagnee, classe = '' }: { readonly gagnee: boolean; readonly classe?: string }): ReactElement {
  return (
    <svg className={`chemin-couronne ${classe}`.trim()} viewBox="0 0 96 72" data-couronne={gagnee ? 'oui' : 'non'} aria-hidden="true">
      <path d="M12 60 5 20l24 17L48 7l19 30 24-17-7 40Z" fill={gagnee ? 'var(--soleil)' : '#ffffffcc'} stroke={TRAIT} strokeWidth="6" strokeLinejoin="round" {...(gagnee ? {} : { strokeDasharray: '9 9' })} />
      {gagnee ? <><circle cx="28" cy="50" r="5" fill="var(--lagon)" /><circle cx="48" cy="48" r="6.5" fill="var(--framboise)" /><circle cx="68" cy="50" r="5" fill="var(--lagon)" /></> : null}
    </svg>
  );
}

/** Une zone de la scène qu'on touche, à la souris, au doigt ou au clavier. */
export function Touchable({ valeur, nom, cible, toucher, children }: {
  readonly valeur: number; readonly nom: string; readonly cible: number | null; readonly toucher: (v: number) => void; readonly children: ReactNode;
}): ReactElement {
  const surTouche = (evenement: KeyboardEvent): void => {
    if (evenement.key !== 'Enter' && evenement.key !== ' ') return;
    evenement.preventDefault();
    toucher(valeur);
  };
  return (
    <g role="button" tabIndex={0} aria-label={nom} data-valeur={String(valeur)}
      className={cible === valeur ? 'chemin-touchable chemin-touchable--cible' : 'chemin-touchable'}
      onClick={() => { toucher(valeur); }} onKeyDown={surTouche}>
      {children}
    </g>
  );
}

/**
 * L'endroit où les choses se posent (T93). C'est une seule grande cible (R16) : le doigt reprend ce qu'il touche,
 * ou ce qui est posé au plus près, même une pièce de 1 € étroite. Chaque chose posée porte `data-enlever`, son rang.
 */
export function ZonePosee({ x, y, l, h, actif, enlever, children }: {
  readonly x: number; readonly y: number; readonly l: number; readonly h: number;
  /** Rien de posé, ou exercice réussi : la zone se regarde, sans se toucher. */
  readonly actif: boolean; readonly enlever: (rang: number) => void; readonly children: ReactNode;
}): ReactElement {
  if (!actif) return <g><rect x={x} y={y} width={l} height={h} fill="none" />{children}</g>;
  const posees = (zone: Element): Element[] => [...zone.querySelectorAll('[data-enlever]')];
  const rangDe = (posee: Element | null | undefined): number => Number(posee?.getAttribute('data-enlever') ?? -1);
  const surClic = (evenement: MouseEvent<SVGGElement>): void => {
    const touchee = (evenement.target as Element).closest('[data-enlever]');
    if (touchee !== null) { enlever(rangDe(touchee)); return; }
    const ecart = (posee: Element): number => {
      const r = posee.getBoundingClientRect();
      return Math.hypot(r.left + r.width / 2 - evenement.clientX, r.top + r.height / 2 - evenement.clientY);
    };
    enlever(rangDe(posees(evenement.currentTarget).sort((a, b) => ecart(a) - ecart(b))[0]));
  };
  // Au clavier, on reprend la dernière chose posée.
  const surTouche = (evenement: KeyboardEvent<SVGGElement>): void => {
    if (evenement.key !== 'Enter' && evenement.key !== ' ') return;
    evenement.preventDefault();
    enlever(rangDe(posees(evenement.currentTarget).at(-1)));
  };
  return (
    <g role="button" tabIndex={0} aria-label="Enlever ce qui est posé" data-zone-posee="oui" className="chemin-touchable" onClick={surClic} onKeyDown={surTouche}>
      <rect x={x} y={y} width={l} height={h} fill="#fff0" />
      {children}
    </g>
  );
}

/** Une case à écrire : la courante est jaune, la remplie verte. */
export function Cellule({ x, y, etat, l = 78, h = 88, children }: { readonly x: number; readonly y: number; readonly etat: 'vide' | 'ici' | 'ok'; readonly l?: number; readonly h?: number; readonly children?: ReactNode }): ReactElement {
  const [fond, bord] = etat === 'ici' ? [JAUNE, OR] : etat === 'ok' ? ['#d5f7e7', '#1c9c66'] : ['#fff', '#8e97a8'];
  return (
    <g data-case={etat}>
      <rect x={x - l / 2} y={y - h / 2} width={l} height={h} rx="14" fill={fond} stroke={bord} strokeWidth={etat === 'ici' ? 8 : 5}
        {...(etat === 'vide' ? { strokeDasharray: '10 8' } : {})} />
      {children === undefined ? null : <Txt x={x} y={y + 2} t={62}>{children}</Txt>}
    </g>
  );
}
/** Un nombre écrit chiffre par chiffre, de gauche à droite. */
export function Cellules({ x, y, taille, poses }: { readonly x: number; readonly y: number; readonly taille: number; readonly poses: readonly number[] }): ReactElement {
  return <>{serie(taille, (i) => <Cellule key={i} x={x + i * 90} y={y} etat={i < poses.length ? 'ok' : i === poses.length ? 'ici' : 'vide'}>{poses[i]}</Cellule>)}</>;
}

// ── Pièces, billets et poids, centrés sur 0,0 ──
export const imageBillet = (c: number): ObjetPeint => (c === 500 ? 'billet-5' : c === 1000 ? 'billet-10' : c === 2000 ? 'billet-20' : 'billet-50');
export function Piece({ c }: { readonly c: number }): ReactElement {
  if (c >= 500) {
    return <g><Peint nom={imageBillet(c)} x={-78} y={-46} l={156} h={92} /><text className="chemin-sur-image" x={-8} y={2} fontSize={46} fill={TRAIT} textAnchor="middle" dominantBaseline="central">{`${String(c / 100)} €`}</text></g>;
  }
  return <g><Peint nom={c === 200 ? 'piece-deux' : c === 100 ? 'piece-un' : 'piece-centimes'} x={-48} y={-48} l={96} h={96} />
    <Txt x={0} y={2} t={c >= 100 ? 32 : 27}>{c >= 100 ? `${String(c / 100)} €` : `${String(c)} c`}</Txt></g>;
}
export function Poids({ g }: { readonly g: number }): ReactElement {
  return <g><Peint nom="poids" x={-54} y={-50} l={108} h={96} /><Txt x={0} y={15} t={g < 1000 ? 30 : 34} fond="#fff">{textePoids(g)}</Txt></g>;
}
/** Bleu, pour se détacher du bois des charrettes : beige sur beige, on ne les comptait pas (parent, 31 déc. 2026). `sac.webp` reteint. */
export function Sac({ x, y, t = 1 }: { readonly x: number; readonly y: number; readonly t?: number }): ReactElement {
  return <Peint nom="sac-bleu" x={x - 18.5 * t} y={y - 24 * t} l={37 * t} h={47 * t} />;
}

// ── Cadrans, centrés sur 0,0, rayon 226 ; angles en degrés depuis midi ──
export const surCercle = (angle: number, rayon: number): readonly [number, number] =>
  [rayon * Math.sin(angle * Math.PI / 180), -rayon * Math.cos(angle * Math.PI / 180)];
export function Aiguille({ angle, longueur, epaisseur, couleur }: { readonly angle: number; readonly longueur: number; readonly epaisseur: number; readonly couleur: string }): ReactElement {
  return <line y1="26" y2={-longueur} stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round" transform={`rotate(${String(angle)})`} />;
}
export function Aiguilles({ instant, couleur }: { readonly instant: number; readonly couleur?: string }): ReactElement {
  return <><Aiguille angle={instant / 2} longueur={104} epaisseur={20} couleur={couleur ?? TRAIT} />
    <Aiguille angle={(instant % 60) * 6} longueur={158} epaisseur={11} couleur={couleur ?? BLEU} /></>;
}
export function Cadran({ children, nombre }: { readonly children?: ReactNode; readonly nombre?: (n: number, x: number, y: number) => ReactElement }): ReactElement {
  return (
    <g>
      <circle r="228" fill="#fffdf6" /><Peint nom="cadran" x={-240} y={-240} l={480} h={480} />
      {serie(60, (i) => <line key={i} y1="-219" y2={i % 5 === 0 ? -204 : -212} stroke={TRAIT} strokeWidth={i % 5 === 0 ? 5 : 2} transform={`rotate(${String(i * 6)})`} />)}
      {serie(12, (i) => { const [x, y] = surCercle((i + 1) * 30, 176); return <g key={i}>{nombre === undefined ? <Txt x={x} y={y} t={46}>{i + 1}</Txt> : nombre(i + 1, x, y)}</g>; })}
      {children}
      <circle r="13" fill={TRAIT} />
    </g>
  );
}
export function Secteur({ de, a, rayon, fond, bord }: { readonly de: number; readonly a: number; readonly rayon: number; readonly fond: string; readonly bord?: string }): ReactElement {
  const trait = bord === undefined ? {} : { stroke: bord, strokeWidth: 5, strokeLinejoin: 'round' as const };
  if (a - de >= 360) return <circle r={rayon} fill={fond} {...trait} />;
  const [x, y] = surCercle(de, rayon), [u, v] = surCercle(a, rayon);
  return <path d={`M0 0L${String(x)} ${String(y)}A${String(rayon)} ${String(rayon)} 0 ${a - de > 180 ? '1' : '0'} 1 ${String(u)} ${String(v)}Z`} fill={fond} {...trait} />;
}
/** Une tarte dans son assiette : `part` dit si la part est là, et la teinte qui la distingue d'une autre. */
export function Tarte({ total, part }: { readonly total: number; readonly part: (rang: number) => boolean | string }): ReactElement {
  const id = useId(), angles = (i: number): { readonly de: number; readonly a: number } => ({ de: i * 360 / total, a: (i + 1) * 360 / total });
  return <><Peint nom="assiette" x={-106} y={-106} l={212} h={212} />
    <clipPath id={id}>{serie(total, (i) => (part(i) === false ? null : <Secteur key={i} {...angles(i)} rayon={99} fond="#000" />))}</clipPath>
    <g clipPath={`url(#${id})`}><Peint nom="tarte" x={-99} y={-99} l={198} h={198} /></g>
    {serie(total, (i) => { const p = part(i); return <g key={i}>{typeof p === 'string' ? <g opacity=".5"><Secteur {...angles(i)} rayon={99} fond={p} /></g> : null}<Secteur {...angles(i)} rayon={99} fond="none" bord={TRAIT} /></g>; })}</>;
}
export function Fraction({ x, y, haut, bas, t = 40 }: { readonly x: number; readonly y: number; readonly haut: number; readonly bas: number; readonly t?: number }): ReactElement {
  return <g><Txt x={x} y={y - t * 0.62} t={t}>{haut}</Txt><line x1={x - t / 2} x2={x + t / 2} y1={y} y2={y} stroke={TRAIT} strokeWidth={t / 9} strokeLinecap="round" /><Txt x={x} y={y + t * 0.66} t={t}>{bas}</Txt></g>;
}
/** Dix ronds en deux rangées de cinq : la forme de la dizaine, partout la même. */
export function CadresDeDix({ x, y, t, marques }: { readonly x: number; readonly y: number; readonly t: number; readonly marques: readonly ('a' | 'b' | 'c' | 'x')[] }): ReactElement {
  const couleur = { a: '#ffc93c', b: '#2fa8e0', c: '#ff9f45', x: '#fff' };
  const l = 5 * t + 16;
  return <g transform={`translate(${String(x)} ${String(y)})`}>{serie(Math.max(1, Math.ceil(marques.length / 10)), (k) => (
    <g key={k} transform={`translate(${String(k * (l + 16))} 0)`}><Boite x={0} y={0} l={l} h={2 * t + 16} r={12} fond="#fff" />
      {serie(10, (i) => { const m = marques[k * 10 + i]; return <circle key={i} cx={8 + t * (i % 5 + 0.5)} cy={8 + t * (Math.floor(i / 5) + 0.5)} r={t * 0.4}
        fill={m === undefined ? '#fff' : couleur[m]} stroke={m === undefined ? '#c9ced6' : m === 'x' ? '#8e97a8' : TRAIT} strokeWidth="3" {...(m === 'x' ? { strokeDasharray: '6 5' } : {})} />; })}
    </g>))}</g>;
}
