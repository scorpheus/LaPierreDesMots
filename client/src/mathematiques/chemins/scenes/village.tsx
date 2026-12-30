/** Le village : se repérer, suivre un trajet, lire un tableau et un graphique, compter ce qui est caché. */
import { useEffect, useState, type ReactElement } from 'react';
import {
  COLONNES_PLAN, COMMENT, DEPART_PROGRAMME, EN_ROUTE, ORDRES_MAX, QUI_VIENT, RANGEES_PLAN, chiffresDe, estUnMur, placeDeLaMaison, plusCourtProgramme, suivreProgramme,
  type ExerciceDe, type LieuDuPlan,
} from '@pierre/partage/mathematiques';
import { useEtatJeu } from '../../../etat/services.js';
import { BLEU, BLEU_CLAIR, Cellules, Dessin, Etiquette, GobiSurgit, Image, PARCHEMIN, PECHE, Panneau, TRAIT, Touchable, Txt, VERT, dernier, imageChemin, serie, useEtroit, type ProprietesScene } from '../dessins.js';
import { BoutonReponse, type ProprietesReserve } from '../reserves.js';

const plein = { stroke: TRAIT, strokeWidth: 5, strokeLinejoin: 'round' as const };
function Maison({ toit = '#e4342b', allumee = false }: { readonly toit?: string; readonly allumee?: boolean }): ReactElement {
  return <><path d="M-32 34V-6H32V34Z" fill="#fff6e3" {...plein} /><path d="M-42 -4L0 -38L42 -4Z" fill={toit} {...plein} /><rect x="-9" y="10" width="18" height="24" fill={allumee ? '#ffc93c' : '#7a5230'} /></>;
}
const LIEUX: Readonly<Record<LieuDuPlan, readonly [nom: string, dessin: ReactElement]>> = {
  arbre: ['L’arbre', <><rect x="-9" y="8" width="18" height="34" fill="#7a5230" {...plein} /><circle cy="-14" r="34" fill="#2fae4e" {...plein} /></>],
  école: ['L’école', <><path d="M-52 40V-8H52V40Z" fill="#ffd9b0" {...plein} /><path d="M-60 -8L0 -40L60 -8Z" fill="#1c7fc0" {...plein} /><path d="M0 -40V-58H24L16 -51L24 -44H0" fill="#e4342b" {...plein} /><rect x="-10" y="12" width="20" height="28" fill="#7a5230" /><path d="M-38 6h14v14h-14zM24 6h14v14H24z" fill="#cfeafa" stroke={TRAIT} strokeWidth="3" /></>],
  pont: ['Le pont', <><path d="M-60 30Q-30 16 0 30T60 30V44H-60Z" fill="#6ec3d8" {...plein} /><path d="M-58 14V-8Q0 -56 58 -8V14H36Q30 -14 0 -16Q-30 -14 -36 14Z" fill="#aab4be" {...plein} /></>],
  moulin: ['Le moulin', <><path d="M-24 42L-16 -16H16L24 42Z" fill="#fff6e3" {...plein} /><path d="M-20 -16L0 -34L20 -16Z" fill="#8b5cf6" {...plein} /><path d="M-34 -48L34 12M34 -48L-34 12" stroke="#7a5230" strokeWidth="8" strokeLinecap="round" /><circle cy="-18" r="6" fill={TRAIT} /></>],
};
const TOITS = ['#ff5d8f', '#f5821f', '#8b5cf6', '#e4342b', '#3ddc97', '#2fa8e0', '#ffc93c', '#c8583a', '#5d6b7a'] as const;

/** Les maisons sont toutes différentes, mais leur couleur ne dit rien : seule la place compte. */
export function SceneMaison({ e, poses, essai, aide, reussi, cible, toucher, gobi }: ProprietesScene<'maison'>): ReactElement {
  const centre = (p: number): readonly [number, number] => [126 + p % 3 * 224, 92 + Math.floor(p / 3) * 164], faux = dernier(essai), bonne = placeDeLaMaison(e);
  const [x1, y1] = centre(e.relation === 'entre' ? e.lieux[0]![0] : e.lieux[e.de]![0]), [x2, y2] = centre(e.relation === 'entre' ? e.lieux[1]![0] : bonne);
  return (
    <Dessin l={700} h={512} nom="Le plan du village">
      <rect x="4" y="4" width="692" height="504" rx="28" fill="#a8d98a" stroke={TRAIT} strokeWidth="6" />
      <path d="M238 10V502M462 10V502M10 174H690M10 338H690" stroke="#f3e6c4" strokeWidth="20" />
      {serie(9, (p) => {
        const [x, y] = centre(p), lieu = e.lieux.find(([place]) => place === p);
        if (lieu !== undefined) return <g key={p} transform={`translate(${String(x)} ${String(y - 12)})`}><rect x="-98" y="-62" width="196" height="150" rx="18" fill={PARCHEMIN} stroke={TRAIT} strokeWidth="4" />{LIEUX[lieu[1]][1]}<Txt x={0} y={68} t={30}>{LIEUX[lieu[1]][0]}</Txt></g>;
        const choisie = reussi && poses[0] === p;
        return <Touchable key={p} valeur={p} nom={`Maison ${String(p + 1)}`} cible={cible} toucher={toucher}><rect x={x - 98} y={y - 74} width="196" height="150" rx="18" fill={choisie ? VERT : faux === p ? PECHE : '#c4e8a9'} />
          <g transform={`translate(${String(x)} ${String(y + 4)}) scale(1.35)`}><Maison toit={TOITS[p]!} allumee={choisie} /></g></Touchable>;
      })}
      {aide === 0 ? null : <g pointerEvents="none"><path d={`M${String(x1)} ${String(y1)}L${String(x2)} ${String(y2)}`} stroke={BLEU} strokeWidth="12" strokeDasharray="4 20" strokeLinecap="round" /><circle cx={x1} cy={y1} r="16" fill={BLEU} stroke="#fff" strokeWidth="5" /></g>}
      {reussi ? <image className="chemin-arrive" href={gobi} x={centre(bonne)[0] - 46} y={centre(bonne)[1] - 12} width="92" height="92" pointerEvents="none" /> : null}
    </Dessin>
  );
}

// ── Guider Gobi ─────────────────────────────────────────────────────────────────────────────
/** Le temps d'un ordre : la scène, le refus et la fête suivent le même pas. */
export const PAS_GOBI_MS = 340;
const CASE = 96, X0 = 62, Y0 = 20;
const place = (x: number, y: number): readonly [number, number] => [X0 + x * CASE + CASE / 2, Y0 + y * CASE + CASE / 2];

export function SceneGuider({ e, poses, essai, aide, reussi, gobi }: ProprietesScene<'guider'>): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const ordres = essai ?? (reussi ? poses : null), trajet = suivreProgramme(e, ordres ?? []), fin = trajet.positions.length - 1;
  const [pas, avancer] = useState(0), enRoute = ordres !== null;
  // Gobi suit les flèches une à une ; animations coupées, il est déjà au bout.
  useEffect(() => {
    avancer(0);
    if (!enRoute || calme) return undefined;
    const marche = window.setInterval(() => { avancer((n) => n + 1); }, PAS_GOBI_MS);
    return () => { window.clearInterval(marche); };
  }, [enRoute, calme]);
  const rang = !enRoute ? 0 : calme ? fin : Math.min(pas, fin), [x, y] = trajet.positions[rang]!, [cx, cy] = place(x, y);
  // L'angle s'ajoute : un quart de tour reste un quart de tour, jamais trois dans l'autre sens.
  const angle = e.depart[2] * 90 + (ordres ?? []).slice(0, rang).reduce((s, o) => s + (o === 1 ? -90 : o === 2 ? 90 : 0), 0);
  const bute = enRoute && trajet.issue === 'mur' && rang === fin && (calme || pas > fin), sens = trajet.positions[fin]![2];
  const devant = place(x + [1, 0, -1, 0][sens]! * 0.62, y + [0, 1, 0, -1][sens]! * 0.62);
  const voie = aide === 0 ? [] : suivreProgramme(e, plusCourtProgramme(e) ?? []).positions, but = place(e.but[0], e.but[1]);
  return (
    <Dessin l={700} h={520} nom="Le plan du village">
      <rect x="42" y="4" width="616" height="512" rx="26" fill="#a8d98a" stroke={TRAIT} strokeWidth="6" />
      {serie(COLONNES_PLAN * RANGEES_PLAN, (i) => { const a = i % COLONNES_PLAN, b = Math.floor(i / COLONNES_PLAN), mur = estUnMur(e.murs, a, b), px = X0 + a * CASE, py = Y0 + b * CASE;
        return <g key={i}><rect x={px + 3} y={py + 3} width={CASE - 6} height={CASE - 6} rx="14" fill={mur ? '#4f9a4a' : '#f3e6c4'} />
          {mur ? <g fill="#2f7a3a"><circle cx={px + 32} cy={py + 40} r="19" /><circle cx={px + 62} cy={py + 36} r="21" /><circle cx={px + 48} cy={py + 62} r="21" /></g> : null}</g>; })}
      {voie.length === 0 ? null : <path d={`M${voie.map(([a, b]) => place(a, b).join(' ')).join('L')}`} fill="none" stroke={BLEU} strokeWidth="10" strokeDasharray="4 18" strokeLinecap="round" />}
      <g transform={`translate(${String(but[0])} ${String(but[1])})`}><Maison allumee={reussi && rang === fin} /></g>
      <g className="chemin-marcheur" style={{ transform: `translate(${String(cx)}px, ${String(cy)}px)` }}>
        <g className="chemin-marcheur" style={{ transform: `rotate(${String(angle)}deg)` }}><circle r="40" fill="#ffc93c" stroke={TRAIT} strokeWidth="5" /><path d="M34 -20L60 0L34 20Z" fill="#c22f4c" {...plein} /></g>
        <image href={reussi && rang === fin ? imageChemin('gobi-joie') : gobi} x="-36" y="-38" width="72" height="74" />
      </g>
      {bute ? <path transform={`translate(${String(devant[0])} ${String(devant[1])})`} d="M0 -30L8 -10L28 -14L14 2L26 20L6 14L0 32L-6 14L-26 20L-14 2L-28 -14L-8 -10Z" fill="#ff9f45" {...plein} /> : null}
    </Dessin>
  );
}

const ORDRES = [
  ['Avance', 'M32 54V12M14 30l18-18 18 18'],
  ['À gauche', 'M50 54V34a12 12 0 0 0-12-12H14M28 8 14 22l14 14'],
  ['À droite', 'M14 54V34a12 12 0 0 1 12-12h24M36 8l14 14-14 14'],
] as const;
const Fleche = ({ rang }: { readonly rang: number }): ReactElement =>
  <svg viewBox="0 0 64 64" fill="none" stroke={TRAIT} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ORDRES[rang]![1]} /></svg>;
/** Le programme posé, puis les trois flèches et « En route ! ». `refusee` : le dernier trajet qui a buté, jusqu'au geste suivant. */
export function ReserveGuider({ e, poses, refusee, reussi, ...p }: ProprietesReserve & {
  readonly e: ExerciceDe<'guider'>; readonly poses: readonly number[]; readonly refusee: readonly number[] | null; readonly reussi: boolean;
}): ReactElement {
  const trajet = refusee === null ? null : suivreProgramme(e, refusee), faute = trajet?.issue === 'mur' ? trajet.ordres : -1, ordres = poses.filter((o) => o !== EN_ROUTE);
  return (
    <div className="chemin-programme">
      <div className="chemin-programme__bande" role="group" aria-label="Les flèches posées">
        {serie(ORDRES_MAX, (i) => (i >= ordres.length ? <i key={i} /> : reussi ? <b key={i}><Fleche rang={ordres[i]!} /></b>
          : <BoutonReponse key={i} {...p} valeur={DEPART_PROGRAMME + i} nom={`Enlever la flèche ${String(i + 1)}, ${ORDRES[ordres[i]!]![0]}`} classe={`chemin-ordre${i === faute ? ' chemin-ordre--faute' : ''}`}><Fleche rang={ordres[i]!} /></BoutonReponse>))}
      </div>
      <div className="chemin-programme__ordres">
        {ORDRES.map(([nom], i) => <BoutonReponse key={nom} {...p} valeur={i} nom={nom} classe="chemin-tuile"><Fleche rang={i} /></BoutonReponse>)}
        <BoutonReponse {...p} valeur={EN_ROUTE} nom="En route !" classe="chemin-tuile chemin-en-route">En route !</BoutonReponse>
      </div>
    </div>
  );
}

export function SceneCroiser({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'croiser'>): ReactElement {
  const etroit = useEtroit(), pas = etroit ? 146 : 112, hc = etroit ? 128 : 84, h = 144 + 3 * pas, x = [350, 565] as const, y = (l: number): number => 134 + pas * (l + 0.5), faux = dernier(essai);
  const majuscule = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
  return (
    <Dessin l={700} h={h} nom="Le tableau de l’école">
      <Panneau h={h} />
      {aide === 0 ? null : <g fill="#cfeafa"><rect x="24" y={y(e.ligne) - pas / 2 + 4} width="652" height={pas - 8} rx="16" /><rect x={x[e.colonne]! - 100} y="24" width="200" height={h - 44} rx="16" /></g>}
      {QUI_VIENT.map((t, i) => <Txt key={t} x={x[i]!} y={80} t={44}>{majuscule(t)}</Txt>)}
      {e.nombres.map((nombres, l) => <g key={l}><Txt x={132} y={y(l)} t={44}>{majuscule(COMMENT[l]!)}</Txt>
        {nombres.map((n, c) => { const v = l * 2 + c, bon = reussi && poses[0] === v; return <Touchable key={c} valeur={v} nom={`${majuscule(COMMENT[l]!)}, ${QUI_VIENT[c]!}, ${String(n)}`} cible={cible} toucher={toucher}>
          <rect x={x[c]! - 100} y={y(l) - pas / 2} width="200" height={pas} fill="#fff0" /><rect x={x[c]! - 88} y={y(l) - hc / 2} width="176" height={hc} rx="16" fill={bon ? VERT : faux === v ? PECHE : '#fff'} stroke={TRAIT} strokeWidth="5" /><Txt x={x[c]!} y={y(l) + 2} t={54}>{n}</Txt></Touchable>; })}</g>)}
      {reussi ? <GobiSurgit x={132} y={76} t={120} /> : null}
    </Dessin>
  );
}

/** Des cubes en perspective. Chaque tour se voit d'en haut ; ce qui est dessous se devine. */
export function SceneEmpiler({ e, poses, aide, reussi }: ProprietesScene<'empiler'>): ReactElement {
  const cote = e.tours.length, s = cote === 2 ? 92 : 74, total = e.tours.flat().reduce((a, b) => a + b, 0);
  const P = (x: number, y: number, z: number): string => `${String(310 + (x - y) * s * 0.87)} ${String(212 + (x + y) * s * 0.5 - z * s)}`;
  const face = (points: readonly string[], fond: string): ReactElement => <path d={`M${points.join('L')}Z`} fill={fond} {...plein} />;
  const sommet = (x: number, y: number, z: number): readonly [number, number] => [310 + (x - y) * s * 0.87, 212 + (x + y + 1) * s * 0.5 - z * s];
  return (
    <Dessin l={700} h={470} nom="Des cubes empilés">
      <Panneau h={470} />
      {e.tours.map((ligne, y) => ligne.map((n, x) => <g key={`${String(x)}-${String(y)}`}>{serie(n, (z) => <g key={z}>
        {face([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], '#ffe08a')}
        {face([P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x, y + 1, z)], '#ffc93c')}
        {face([P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x + 1, y, z)], '#e0a52a')}</g>)}
        {n > 0 && aide > 0 ? <Txt x={sommet(x, y, n)[0]} y={sommet(x, y, n)[1]} t={40} fond={BLEU}>{n}</Txt> : null}</g>))}
      {reussi ? <GobiSurgit x={310} y={Math.max(70, sommet(0, 0, e.tours[0]![0]!)[1] - 46)} t={120} /> : null}
      <Cellules x={chiffresDe(total).length === 1 ? 610 : 560} y={390} taille={chiffresDe(total).length} poses={poses} />
    </Dessin>
  );
}

/** Le même graphique que « Les récoltes », à lire cette fois. */
export function SceneLireBarres({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'lire-barres'>): ReactElement {
  const montrer = e.question === 'plus' || e.question === 'moins', u = 58, base = 40 + 6 * u, y = (n: number): number => base - n / e.pas * u, x = (i: number): number => 112 + i * 160, h = base + 58, faux = dernier(essai);
  const [i, j] = e.de, valeur = (k: number): number => e.valeurs[k]![1], reponse = e.question === 'ecart' ? valeur(i) - valeur(j) : valeur(i);
  return (
    <Dessin l={700} h={h} nom="Un graphique en barres">
      <Panneau h={h} />
      {serie(7, (n) => <g key={n}><line x1="96" x2="592" y1={base - n * u} y2={base - n * u} stroke={n === 0 ? TRAIT : '#b9c3cc'} strokeWidth={n === 0 ? 7 : 3} /><Txt x={54} y={Math.max(28, base - n * u)} t={34}>{n * e.pas}</Txt></g>)}
      {e.valeurs.map(([objet, v], k) => {
        const barre = <><rect x={x(k)} y={y(v)} width="136" height={base - y(v)} fill={montrer && reussi && poses[0] === k ? VERT : montrer && faux === k ? PECHE : '#ffc93c'} {...plein} /><Image nom={`objet-${objet}`} x={x(k) + 42} y={base + 2} t={50} /></>;
        return montrer ? <Touchable key={objet} valeur={k} nom={`La barre ${String(k + 1)}`} cible={cible} toucher={toucher}><rect x={x(k)} y="14" width="136" height={base + 38} fill="#fff0" />{barre}</Touchable> : <g key={objet}>{barre}</g>;
      })}
      {aide === 0 ? null : e.question === 'combien' ? <path d={`M96 ${String(y(valeur(i)))}H${String(x(i))}`} stroke={BLEU} strokeWidth="9" strokeDasharray="14 10" />
        : e.question === 'ecart' ? <g><rect x={x(i)} y={y(valeur(i))} width="136" height={y(valeur(j)) - y(valeur(i))} fill="#2fa8e0" {...plein} /><path d={`M96 ${String(y(valeur(j)))}H592`} stroke={BLEU} strokeWidth="8" strokeDasharray="14 10" /></g>
        : e.valeurs.map(([objet, v], k) => <path key={objet} d={`M${String(x(k))} ${String(y(v))}h136`} stroke={BLEU} strokeWidth="12" />)}
      {montrer ? (reussi ? <GobiSurgit x={640} y={300} t={110} /> : null) : <g transform="translate(646 0)">{serie(chiffresDe(reponse).length, (r) => { const etat = r < poses.length ? 'ok' : r === poses.length ? 'ici' : 'vide';
        return <Etiquette key={r} x={0} y={150 + r * 100} l={78} h={88} t={62} fond={etat === 'ok' ? '#d5f7e7' : etat === 'ici' ? '#ffe9a8' : BLEU_CLAIR}>{poses[r] ?? ''}</Etiquette>; })}</g>}
    </Dessin>
  );
}
