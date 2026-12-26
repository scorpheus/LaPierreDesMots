/** Le chantier : couper une longueur, finir un rectangle, équilibrer la balance. */
import type { ReactElement } from 'react';
import { BOUT_PLANCHE, COLONNES_CLOUS, RANGEES_CLOUS, textePoids } from '@pierre/partage/mathematiques';
import { BLEU, BLEU_CLAIR, Dessin, Etiquette, OR, PECHE, Panneau, Poids, TRAIT, Touchable, Txt, VERT, dernier, useEtroit, serie, somme, variables, ZonePosee, type ProprietesScene } from '../dessins.js';

export function SceneScie({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'scie'>): ReactElement {
  // Au téléphone, la même scène tourne d'un quart : la règle se lit de haut en bas, les nombres restent droits.
  const etroit = useEtroit(), X = 28, u = etroit ? 78 : 64, L = 10 * u + 60;
  const droit = (x: number, y: number, contenu: ReactElement): ReactElement => (etroit ? <g transform={`rotate(-90 ${String(x)} ${String(y)})`}>{contenu}</g> : contenu);
  const coupe = dernier(essai) ?? (reussi ? poses[0]! : null), parLaDroite = reussi && coupe !== null && coupe !== e.debut + e.longueur;
  // Le morceau qui part vers le trou : celui de gauche, ou celui de droite quand c'est lui qui a la bonne longueur (T76).
  const depart = coupe !== null && parLaDroite ? coupe : e.debut, long = coupe === null ? 0 : (parLaDroite ? BOUT_PLANCHE : coupe) - depart;
  const bois = (x: number, y: number, l: number): ReactElement => <><rect x={x} y={y} width={l} height="72" rx="6" fill="#e0a55a" stroke="#6b431c" strokeWidth="6" />
    <path d={`M${String(x + 14)} ${String(y + 24)}H${String(x + l - 14)}M${String(x + 14)} ${String(y + 48)}H${String(x + l - 14)}`} stroke="#c4853d" strokeWidth="5" /></>;
  return (
    <Dessin l={etroit ? 430 : L} h={etroit ? L : 430} haut={etroit} nom="Un mur à boucher, une planche et une règle">
      <g transform={etroit ? 'translate(430 0) rotate(90)' : undefined}>
      <rect x="4" y="4" width={L - 8} height="150" rx="14" fill="#c9bfae" stroke={TRAIT} strokeWidth="6" /><path d={`M8 32H${String(L - 8)}M8 126H${String(L - 8)}`} stroke="#9f937f" strokeWidth="6" />
      {serie(12, (i) => <path key={i} d={`M${String(40 + i * (L - 28) / 12)} ${i % 2 === 0 ? '128' : '8'}v22`} stroke="#9f937f" strokeWidth="6" />)}
      <rect x={X} y="42" width={e.longueur * u} height="76" rx="6" fill="#4b4438" stroke="#fff" strokeWidth="6" strokeDasharray="14 10" />
      {long > 0 ? <g className={reussi ? 'chemin-morceau' : long < e.longueur ? 'chemin-morceau chemin-morceau--court' : 'chemin-morceau chemin-morceau--long'} style={variables({ '--dx': `${String(depart * u)}px` })}>{bois(X, 44, long * u)}</g> : null}
      {droit(X + e.longueur * u / 2, 80, <Etiquette x={X + e.longueur * u / 2} y={80} l={etroit ? 136 : 150} h={56} t={42}>{`${String(e.longueur)} cm`}</Etiquette>)}
      {coupe === null ? bois(X + e.debut * u, 232, (BOUT_PLANCHE - e.debut) * u) : long <= 0 ? null
        : <g data-reste={parLaDroite ? 'gauche' : 'droite'}>{parLaDroite ? bois(X + e.debut * u, 232, (coupe - e.debut) * u - 6) : bois(X + coupe * u + 6, 232, (BOUT_PLANCHE - coupe) * u - 6)}</g>}
      <rect x="8" y="312" width={L - 16} height="108" rx="12" fill="#fff3c4" stroke={TRAIT} strokeWidth="6" />
      {serie(101, (i) => <line key={i} x1={X + i * u / 10} x2={X + i * u / 10} y1="315" y2={i % 10 === 0 ? 346 : i % 5 === 0 ? 332 : 325} stroke={TRAIT} strokeWidth={i % 10 === 0 ? 5 : 2} />)}
      {serie(11, (i) => <g key={i}>{droit(X + i * u, 378, <Txt x={X + i * u} y={378} t={44}>{i}</Txt>)}</g>)}
      {coupe === null ? serie(9, (i) => i + 1).filter((n) => n > e.debut).map((n) => <Touchable key={n} valeur={n} nom={`Couper à ${String(n)}`} cible={cible} toucher={toucher}>
        <rect x={X + n * u - u / 2 + 1} y="206" width={u - 2} height="214" fill="#fff0" /><path d={`M${String(X + n * u)} 212V304`} stroke={OR} strokeWidth="5" strokeDasharray="10 9" /></Touchable>)
        : <path d={`M${String(X + coupe * u)} 200V320`} stroke="#e8740c" strokeWidth="8" />}
      {aide === 0 ? null : <g pointerEvents="none">{serie(e.longueur, (i) => { const x = X + (e.debut + i) * u; return <g key={i}><path d={`M${String(x)} 226Q${String(x + u / 2)} 178 ${String(x + u)} 226`} fill="none" stroke={BLEU} strokeWidth="6" /><circle cx={x + u / 2} cy="186" r="19" fill={BLEU_CLAIR} />{droit(x + u / 2, 186, <Txt x={x + u / 2} y={187} t={28}>{i + 1}</Txt>)}</g>; })}</g>}
      </g>
    </Dessin>
  );
}

type Point = readonly [number, number];
type Placer = (p: Point) => Point;
const couchee: Placer = ([x, y]) => [50 + x * 100, 56 + y * 100];
/** Au téléphone, la même planche se dresse : cinq clous de large, sept de haut. Les angles droits le restent. */
const dressee: Placer = ([x, y]) => [70 + y * 140, 72 + x * 126];
const tracer = (place: Placer, points: readonly Point[]): string => `M${points.map((p) => place(p).join(' ')).join('L')}`;
/** Les angles droits et le sens des deux côtés qui manquent. */
function AngleDroit({ place, poses }: { readonly place: Placer; readonly poses: readonly [Point, Point, Point] }): ReactElement {
  const [a, b, c] = [place(poses[0]), place(poses[1]), place(poses[2])];
  const vers = (p: Point): Point => { const x = p[0] - b[0], y = p[1] - b[1], l = Math.hypot(x, y); return [x / l * 38, y / l * 38]; };
  const u = vers(a), w = vers(c);
  return <g fill="none" stroke={BLEU} strokeWidth="9" pointerEvents="none"><path d={`M${String(b[0] + u[0])} ${String(b[1] + u[1])}l${String(w[0])} ${String(w[1])}L${String(b[0] + w[0])} ${String(b[1] + w[1])}`} />
    <path d={`M${String(a[0])} ${String(a[1])}l${String(w[0] * 2.6)} ${String(w[1] * 2.6)}M${String(c[0])} ${String(c[1])}l${String(u[0] * 2.6)} ${String(u[1] * 2.6)}`} strokeDasharray="13 11" /></g>;
}
export function SceneClous({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'clous'>): ReactElement {
  const etroit = useEtroit(), place = etroit ? dressee : couchee, h = etroit ? 900 : 512;
  const v = dernier(essai) ?? (reussi ? poses[0]! : null), coin: Point | null = v === null ? null : [v % COLONNES_CLOUS, Math.floor(v / COLONNES_CLOUS)];
  return (
    <Dessin l={700} h={h} nom="Une planche à clous">
      <rect x="4" y="4" width="692" height={h - 8} rx="28" fill="#d9b077" stroke={TRAIT} strokeWidth="6" />
      {coin === null ? <path d={tracer(place, e.poses)} fill="none" stroke="#7a4bb0" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
        : <path d={`${tracer(place, [...e.poses, coin])}Z`} fill={reussi ? VERT : PECHE} stroke={reussi ? '#1c9c66' : '#e8740c'} strokeWidth="11" strokeLinejoin="round" />}
      {aide > 0 && coin === null ? <AngleDroit place={place} poses={e.poses} /> : null}
      {serie(COLONNES_CLOUS * RANGEES_CLOUS, (i) => { const x = i % COLONNES_CLOUS, y = Math.floor(i / COLONNES_CLOUS), [X, Y] = place([x, y]);
        return e.poses.some((p) => p[0] === x && p[1] === y) ? <circle key={i} cx={X} cy={Y} r="21" fill="#7a4bb0" stroke={TRAIT} strokeWidth="6" />
          : <Touchable key={i} valeur={i} nom={`Clou ${String(x + 1)}, ${String(y + 1)}`} cible={cible} toucher={toucher}><circle cx={X} cy={Y} r={etroit ? 62 : 46} fill="#fff0" /><circle cx={X} cy={Y} r="17" fill="#fff" stroke={TRAIT} strokeWidth="5" /></Touchable>; })}
    </Dessin>
  );
}

export function SceneBalance({ e, poses, essai, aide, reussi, enlever, vientDePoser }: ProprietesScene<'balance'>): ReactElement {
  const L = essai ?? poses, t = somme(L), ecart = t - e.cible, angle = Math.max(-13, Math.min(13, ecart / e.cible * 13 + Math.sign(ecart) * 1.5));
  const dy = Math.sin(angle * Math.PI / 180) * 215, co = Math.max(2, Math.ceil(L.length / 2)), s = Math.min(1, 210 / co / 108);
  const plateau = (x: number): ReactElement => <><path d={`M${String(x)} 74L${String(x - 100)} 262M${String(x)} 74L${String(x + 100)} 262`} stroke={TRAIT} strokeWidth="4" />
    <path d={`M${String(x - 118)} 262H${String(x + 118)}Q${String(x + 90)} 298 ${String(x)} 298Q${String(x - 90)} 298 ${String(x - 118)} 262Z`} fill="#ffc93c" stroke={TRAIT} strokeWidth="6" /></>;
  return (
    <Dessin l={700} h={420} nom={`Une balance, ${textePoids(e.cible)} à gauche`}>
      <Panneau h={420} /><path d="M350 74V372M260 380H440" stroke={TRAIT} strokeWidth="16" strokeLinecap="round" />
      <g className="chemin-bascule" style={{ transform: `rotate(${String(angle)}deg)`, transformOrigin: '350px 74px' }}><path d="M135 74H565" stroke="#8a5a2b" strokeWidth="18" strokeLinecap="round" /></g>
      <circle cx="350" cy="74" r="17" fill="#ffc93c" stroke={TRAIT} strokeWidth="6" />
      <g className="chemin-bascule" style={{ transform: `translateY(${String(-dy)}px)` }}>{plateau(135)}<path d="M70 262V196Q70 178 88 178H182Q200 178 200 196V262Z" fill="#b9a68c" stroke={TRAIT} strokeWidth="6" /><Txt x={135} y={222} t={textePoids(e.cible).length > 4 ? 38 : 46}>{textePoids(e.cible)}</Txt></g>
      <g className="chemin-bascule" style={{ transform: `translateY(${String(dy)}px)` }}>{plateau(565)}
        <ZonePosee x={447} y={84} l={236} h={214} actif={poses.length > 0 && !reussi} enlever={enlever}>{L.map((g, i) => <g key={i} {...(i < poses.length ? { 'data-enlever': i } : {})} transform={`translate(${String(565 + (i % co - (co - 1) / 2) * 108 * s)} ${String(262 - 46 * s - Math.floor(i / co) * 80 * s)}) scale(${String(s)})`}><g className={i < L.length - 1 ? undefined : essai !== null ? 'chemin-attend-puis-tombe' : vientDePoser ? 'chemin-arrive' : undefined}><Poids g={g} /></g></g>)}</ZonePosee></g>
      {aide === 0 ? null : <><Etiquette x={565} y={372} l={200} h={58} t={38} fond={BLEU_CLAIR}>{`${String(t)} g`}</Etiquette>{e.cible % 1000 === 0 ? <Etiquette x={150} y={372} l={262} h={58} t={30} fond={BLEU_CLAIR}>{`${String(e.cible / 1000)} kg = ${String(e.cible / 1000)} 000 g`}</Etiquette> : null}</>}
    </Dessin>
  );
}
