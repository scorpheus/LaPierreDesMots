/** Les formes : reconnaître, vérifier, refaire. Ce qui est juste se décide dans `partage` (figures.ts). */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import {
  COMPTE_FACES, COTE_POINTS, anglesDroits, casesDuMiroir, estUnSolide, facesDe, prochainGeste, regarder, sommetsDe,
  type FigurePlane, type ObjetPortrait, type Solide, type SolideAPeindre,
} from '@pierre/partage/mathematiques';
import { useEtatJeu } from '../../../etat/services.js';
import { BLEU, Dessin, Etiquette, GobiSurgit, JAUNE, PARCHEMIN, PECHE, Panneau, TRAIT, Touchable, Txt, VERT, dernier, serie, useEtroit, type ProprietesScene } from '../dessins.js';

type Point = readonly [number, number];
const ORANGE = '#e8740c', BON = '#1c9c66', ROUGE = '#c22f4c';
const TEINTES = ['#ffc93c', '#2fa8e0', '#ff5d8f', '#3ddc97', '#f5821f', '#8b5cf6'] as const;
const trace = (P: readonly Point[]): string => `M${P.map((p) => p.join(' ')).join('L')}Z`;

/** Le petit carré qui code un angle droit, au sommet `i`. */
function CodeDroit({ P, i, t = 20 }: { readonly P: readonly Point[]; readonly i: number; readonly t?: number }): ReactElement {
  const b = P[i]!, vers = (q: Point): Point => { const x = q[0] - b[0], y = q[1] - b[1], l = Math.hypot(x, y); return [x / l * t, y / l * t]; };
  const u = vers(P[(i + 1) % P.length]!), w = vers(P[(i + P.length - 1) % P.length]!);
  return <path d={`M${String(b[0] + u[0])} ${String(b[1] + u[1])}l${String(w[0])} ${String(w[1])}L${String(b[0] + w[0])} ${String(b[1] + w[1])}`} fill="none" stroke={TRAIT} strokeWidth="5" />;
}
function Figure({ f, fond, droits = false, cotes = false }: { readonly f: FigurePlane; readonly fond: string; readonly droits?: boolean; readonly cotes?: boolean }): ReactElement {
  if (f === 'disque') return <circle r="60" fill={fond} stroke={TRAIT} strokeWidth="6" />;
  const P = sommetsDe(f);
  return <><path d={trace(P)} fill={fond} stroke={TRAIT} strokeWidth="6" strokeLinejoin="round" />
    {droits ? anglesDroits(f).map((i) => <CodeDroit key={i} P={P} i={i} />) : null}
    {cotes ? P.map((p, i) => { const q = P[(i + 1) % P.length]!; return <circle key={i} cx={(p[0] + q[0]) / 2} cy={(p[1] + q[1]) / 2} r="10" fill={BLEU} stroke="#fff" strokeWidth="4" />; }) : null}</>;
}

/** Les couleurs ne disent rien : deux carrés n'ont pas la même, l'enfant regarde la forme. */
export function SceneFormes({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'formes'>): ReactElement {
  const parLigne = useEtroit() ? 3 : 4, l = 676 / parLigne, h = Math.ceil(e.figures.length / parLigne) * 176 + 24, faux = dernier(essai);
  return (
    <Dessin l={700} h={h} nom="Des formes">
      <Panneau h={h} />
      {e.figures.map(([f, angle], i) => {
        const pris = poses.includes(i), fond = pris ? VERT : faux === i ? PECHE : TEINTES[(i * 5 + e.figures.length) % TEINTES.length]!;
        const dessin = <g transform={`translate(${String(12 + l * (i % parLigne + 0.5))} ${String(100 + Math.floor(i / parLigne) * 176)})`}>
          <rect x={-l / 2} y="-88" width={l} height="176" fill="#fff0" />
          <g className={pris ? 'chemin-trouvee' : undefined}><g transform={`rotate(${String(angle)})`}><Figure f={f} fond={fond} droits={(aide > 0 && e.cible !== 'quatre-cotes') || (pris && e.cible !== 'quatre-cotes')} cotes={aide > 0 && e.cible === 'quatre-cotes'} /></g></g></g>;
        return pris ? <g key={i} data-trouvee={i}>{dessin}</g> : <Touchable key={i} valeur={i} nom={`Forme ${String(i + 1)}`} cible={cible} toucher={toucher}>{dessin}</Touchable>;
      })}
      {reussi ? <GobiSurgit x={350} y={h / 2} /> : null}
    </Dessin>
  );
}

export function SceneEquerre({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'equerre'>): ReactElement {
  const essayee = dernier(essai) ?? (reussi ? poses[0]! : null), rad = (d: number): number => d * Math.PI / 180;
  return (
    <Dessin l={700} h={580} nom="Quatre angles">
      <Panneau h={580} />
      {e.angles.map(([tourne, ouverture], i) => {
        const milieu = rad(tourne + ouverture / 2), x = 178 + i % 2 * 344 - 62 * Math.cos(milieu), y = 150 + Math.floor(i / 2) * 280 - 62 * Math.sin(milieu);
        const bout = (d: number, l: number): string => `${String(l * Math.cos(rad(d)))} ${String(l * Math.sin(rad(d)))}`, ici = essayee === i, bon = ici && reussi;
        return (
          <Touchable key={i} valeur={i} nom={`Angle ${String(i + 1)}`} cible={cible} toucher={toucher}>
            <rect x={14 + i % 2 * 340} y={14 + Math.floor(i / 2) * 278} width="332" height="272" rx="20" fill={bon ? '#d5f7e7' : '#fff0'} />
            <g transform={`translate(${String(x)} ${String(y)})`}>
              <path d={`M0 0L${bout(tourne, 62)}A62 62 0 0 1 ${bout(tourne + ouverture, 62)}Z`} fill={ici ? (bon ? VERT : PECHE) : JAUNE} />
              {ici || aide > 0 ? <g transform={`rotate(${String(tourne)})`}><path className={ici ? 'chemin-equerre' : undefined} d="M0 0H158L0 122ZM30 28V72L88 28Z" fill="#2fa8e0" fillOpacity=".62" fillRule="evenodd" stroke={BLEU} strokeWidth="5" strokeLinejoin="round" /></g> : null}
              <path d={`M${bout(tourne, 150)}L0 0L${bout(tourne + ouverture, 150)}`} fill="none" stroke={TRAIT} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </Touchable>
        );
      })}
      {reussi ? <GobiSurgit x={350} y={290} t={150} /> : null}
    </Dessin>
  );
}

/** Le modèle, et le même quadrillage vide. Au téléphone, l'un sous l'autre : les points gardent 64 px. */
export function ScenePoints({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'points'>): ReactElement {
  const etroit = useEtroit(), u = etroit ? 136 : 66, um = etroit ? 56 : 66;
  const modele = ([x, y]: Point): Point => (etroit ? [238 + x * um, 74 + y * um] : [46 + x * um, 100 + y * um]);
  const dessin = ([x, y]: Point): Point => (etroit ? [78 + x * u, 434 + y * u] : [390 + x * u, 100 + y * u]);
  const point = (v: number): Point => [v % COTE_POINTS, Math.floor(v / COTE_POINTS)];
  const faits = [e.points[0]!, ...poses.map(point)], suivant = prochainGeste(e, poses), faux = dernier(essai), h = etroit ? 1050 : 420;
  const ligne = (place: (p: Point) => Point, P: readonly Point[]): string => `M${P.map((p) => place(p).join(' ')).join('L')}`;
  return (
    <Dessin l={700} h={h} haut={etroit} nom="Un dessin à refaire">
      {etroit ? <><rect x="4" y="4" width="692" height="340" rx="26" fill={PARCHEMIN} stroke={TRAIT} strokeWidth="6" /><rect x="4" y="354" width="692" height="692" rx="26" fill="#fff" stroke={TRAIT} strokeWidth="6" /></>
        : <><rect x="4" y="4" width="342" height="412" rx="26" fill={PARCHEMIN} stroke={TRAIT} strokeWidth="6" /><rect x="354" y="4" width="342" height="412" rx="26" fill="#fff" stroke={TRAIT} strokeWidth="6" /></>}
      <Txt x={etroit ? 112 : 175} y={etroit ? 60 : 46} t={32}>Le modèle</Txt><Txt x={etroit ? 120 : 525} y={etroit ? 388 : 46} t={32}>Ton dessin</Txt>
      <path d={`${ligne(modele, e.points)}Z`} fill="#9ed8f5" stroke={TRAIT} strokeWidth="9" strokeLinejoin="round" />
      {serie(COTE_POINTS ** 2, (v) => { const [x, y] = modele(point(v)); return <circle key={v} cx={x} cy={y} r="7" fill={TRAIT} />; })}
      {aide > 0 && suivant !== null ? <path d={ligne(modele, [faits.at(-1)!, point(suivant)])} stroke={BLEU} strokeWidth="18" strokeLinecap="round" /> : null}
      {(() => { const [x, y] = modele(e.points[0]!); return <circle cx={x} cy={y} r="13" fill={ROUGE} stroke={TRAIT} strokeWidth="4" />; })()}
      {reussi ? <path className="chemin-trouvee" d={`${ligne(dessin, e.points)}Z`} fill={VERT} stroke={BON} strokeWidth="10" strokeLinejoin="round" />
        : <path d={ligne(dessin, faits)} fill="none" stroke={ROUGE} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" />}
      {faux === null ? null : <path d={ligne(dessin, [faits.at(-1)!, point(faux)])} stroke={ORANGE} strokeWidth="9" strokeDasharray="14 11" />}
      {serie(COTE_POINTS ** 2, (v) => {
        const p = point(v), [x, y] = dessin(p), depart = p[0] === e.points[0]![0] && p[1] === e.points[0]![1], pris = faits.some((f) => f[0] === p[0] && f[1] === p[1]);
        return <Touchable key={v} valeur={v} nom={depart ? 'Le point rouge' : `Point ${String(v + 1)}`} cible={cible} toucher={toucher}>
          <circle cx={x} cy={y} r={u / 2} fill="#fff0" /><circle cx={x} cy={y} r={depart ? 17 : pris ? 15 : 11} fill={depart || pris ? ROUGE : '#fff'} stroke={TRAIT} strokeWidth="5" /></Touchable>;
      })}
      {reussi ? <GobiSurgit x={etroit ? 350 : 525} y={etroit ? 706 : 232} t={150} /> : null}
    </Dessin>
  );
}

// ── Le solide qu'on tourne et qu'on peint ───────────────────────────────────────────────────
interface Pose { readonly lacet: number; readonly tangage: number }
const TOURNER_MS = 420;
/** L'angle affiché rejoint l'angle voulu ; sans mouvement, il y est tout de suite. */
function useRotation(vise: Pose): Pose {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees), [vu, voir] = useState(vise), ici = useRef(vise);
  useEffect(() => {
    const placer = (p: Pose): void => { ici.current = p; voir(p); };
    if (calme) { placer(vise); return undefined; }
    const de = ici.current;
    if (de.lacet === vise.lacet && de.tangage === vise.tangage) return undefined;
    let debut: number | null = null, image = 0;
    const avancer = (instant: number): void => {
      debut ??= instant;
      const k = Math.min(1, (instant - debut) / TOURNER_MS), part = k * k * (3 - 2 * k);
      placer(k === 1 ? vise : { lacet: de.lacet + (vise.lacet - de.lacet) * part, tangage: de.tangage + (vise.tangage - de.tangage) * part });
      if (k < 1) image = window.requestAnimationFrame(avancer);
    };
    image = window.requestAnimationFrame(avancer);
    return () => { window.cancelAnimationFrame(image); };
  }, [calme, vise]);
  return vu;
}
const ECHELLES: Readonly<Record<SolideAPeindre, number>> = { cube: 122, pave: 112, pyramide: 138, prisme: 118 };
const TOURS = [
  { nom: 'gauche', dit: 'Tourner à gauche', x: 78, y: 226, trace: 'M-2 -20 -20 -4l18 16M-20 -4h20a12 12 0 0 1 0 24' },
  { nom: 'droite', dit: 'Tourner à droite', x: 622, y: 226, trace: 'M2 -20 20 -4l-18 16M20 -4h-20a12 12 0 0 0 0 24' },
  { nom: 'bas', dit: 'Voir dessus ou dessous', x: 622, y: 392, trace: 'M-12 -24v44M-24 8l12 13 12-13M12 24V-20M0 -8l12-13 12 13' },
] as const;
const tourner = (p: Pose, nom: (typeof TOURS)[number]['nom']): Pose =>
  nom === 'bas' ? { ...p, tangage: -p.tangage } : { ...p, lacet: p.lacet + (nom === 'droite' ? 90 : -90) };

export function ScenePeindre({ e, poses, aide, reussi, cible, toucher, essai }: ProprietesScene<'peindre'>): ReactElement {
  const [vise, viser] = useState<Pose>({ lacet: e.angle, tangage: 26 }), vu = useRotation(vise);
  const n = facesDe(e.solide).length, peintes = poses.filter((v) => v < COMPTE_FACES), compte = peintes.length === n, refuse = dernier(essai);
  // Au téléphone, le solide prend toute la largeur : la face la plus étroite reste facile à toucher.
  const etroit = useEtroit(), t = ECHELLES[e.solide] * (etroit ? 1.45 : 1), my = etroit ? 300 : 226, bas = etroit ? 846 : 506, H = etroit ? 920 : 580;
  const visible = (p: Pose, face: number): boolean => regarder(e.solide, p.lacet, p.tangage)[face]!.vue;
  // La face à montrer est derrière : c'est le bouton pour tourner qui s'entoure de bleu.
  const cachee = cible !== null && cible < COMPTE_FACES && !visible(vise, cible) ? cible : null;
  const aTourner = cachee === null ? null : TOURS.find(({ nom }) => visible(tourner(vise, nom), cachee))?.nom ?? 'droite';
  return (
    <Dessin l={700} h={H} haut={etroit} nom="Un solide à peindre">
      <Panneau h={H} /><ellipse cx="350" cy={etroit ? 580 : 418} rx={etroit ? 250 : 180} ry="24" fill="#1b244022" />
      <g transform={`translate(350 ${String(my)})`}><g className={reussi ? 'chemin-trouvee' : undefined}>
        {regarder(e.solide, vu.lacet, vu.tangage).map((face, i) => {
          if (!face.vue) return null;
          const rang = peintes.indexOf(i), forme = <><path d={trace(face.contour.map(([x, y]) => [x * t, y * t]))} fill={rang < 0 ? '#fff' : TEINTES[rang]} stroke={TRAIT} strokeWidth="6" strokeLinejoin="round" />
            {rang >= 0 && aide > 0 ? <Txt x={face.centre[0] * t} y={face.centre[1] * t} t={54}>{rang + 1}</Txt> : null}</>;
          return rang < 0 ? <Touchable key={i} valeur={i} nom="Une face blanche" cible={cible} toucher={toucher}>{forme}</Touchable> : <g key={i}>{forme}</g>;
        })}</g></g>
      {TOURS.map((tour) => <g key={tour.nom} role="button" tabIndex={0} aria-label={tour.dit} data-tourner={tour.nom} className={aTourner === tour.nom ? 'chemin-touchable chemin-touchable--cible' : 'chemin-touchable'}
        onClick={() => { viser((p) => tourner(p, tour.nom)); }} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); viser((p) => tourner(p, tour.nom)); } }}
        transform={etroit ? `translate(${String({ gauche: 130, bas: 350, droite: 570 }[tour.nom])} 690)` : `translate(${String(tour.x)} ${String(tour.y)})`}>
        <circle r="62" fill="var(--soleil)" stroke={TRAIT} strokeWidth="6" /><path d={tour.trace} fill="none" stroke={TRAIT} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" transform="scale(1.35)" /></g>)}
      {compte ? [n - 1, n, n + 2].map((v, i) => <Touchable key={v} valeur={COMPTE_FACES + v} nom={`${String(v)} faces`} cible={cible} toucher={toucher}>
        <Etiquette x={180 + i * 170} y={bas} l={150} h={124} t={72} fond={reussi && v === n ? VERT : refuse === COMPTE_FACES + v ? PECHE : '#fff'}>{v}</Etiquette></Touchable>)
        : serie(n, (i) => <circle key={i} cx={350 + (i - (n - 1) / 2) * 58} cy={bas} r="21" fill={i < peintes.length ? TEINTES[i] : '#fff'} stroke={TRAIT} strokeWidth="5" />)}
      {reussi ? <GobiSurgit x={350} y={my} t={170} /> : null}
    </Dessin>
  );
}

// ── « Un seul doit rester » ─────────────────────────────────────────────────────────────────
const face = (d: string, fond: string): ReactElement => <path d={d} fill={fond} stroke={TRAIT} strokeWidth="6" strokeLinejoin="round" />;
const VOLUMES: Readonly<Record<Solide, ReactElement>> = {
  cube: <>{face('M-62 -30H28V60H-62Z', '#ffc93c')}{face('M-62 -30L-28 -62H62L28 -30Z', '#ffe08a')}{face('M28 -30L62 -62V28L28 60Z', '#e0a52a')}</>,
  pave: <>{face('M-84 -8H50V50H-84Z', '#2fa8e0')}{face('M-84 -8L-50 -40H84L50 -8Z', '#8fd3f4')}{face('M50 -8L84 -40V18L50 50Z', '#1c7fc0')}</>,
  pyramide: <>{face('M0 -74L-70 40L16 66Z', '#ff8fb1')}{face('M0 -74L16 66L72 26Z', '#e0457a')}</>,
  boule: <><circle r="62" fill="#3ddc97" stroke={TRAIT} strokeWidth="6" /><ellipse cx="-22" cy="-26" rx="15" ry="10" fill="#fff" transform="rotate(-35 -22 -26)" /></>,
  cylindre: <>{face('M-50 -46V46A50 18 0 0 0 50 46V-46', '#b79bff')}<ellipse cy="-46" rx="50" ry="18" fill="#dccfff" stroke={TRAIT} strokeWidth="6" /></>,
  cone: face('M0 -72L-56 44A56 20 0 0 0 56 44Z', '#ff9f45'),
};
const NOMS_OBJETS: Readonly<Partial<Record<ObjetPortrait, string>>> = {
  carre: 'Le carré', rect: 'Le rectangle', losange: 'Le losange', tri: 'Le triangle', disque: 'Le rond', cube: 'Le cube', pave: 'Le pavé', pyramide: 'La pyramide', boule: 'La boule', cylindre: 'Le cylindre', cone: 'Le cône',
};
export function ScenePortrait({ e, poses, essai, reussi, cible, toucher }: ProprietesScene<'portrait'>): ReactElement {
  const faux = dernier(essai), n = e.objets.length, haut = n === 4 ? 2 : 3;
  return (
    <Dessin l={700} h={500} nom="Des objets à trier">
      <Panneau h={500} />
      {e.objets.map((objet, i) => {
        const x = i < haut ? 350 + (i - (haut - 1) / 2) * 224 : 350 + (i - haut - (n - haut - 1) / 2) * 224, y = i < haut ? 132 : 368, sorti = poses.includes(i), seul = reussi && !sorti;
        const dessin = <><circle cx={x} cy={y} r="104" fill={seul ? '#d5f7e7' : faux === i ? '#ffe3c9' : '#fff'} stroke={seul ? BON : '#c9b98f'} strokeWidth={seul ? 9 : 4} />
          <g transform={`translate(${String(x)} ${String(y)})`}><g className={seul ? 'chemin-trouvee' : undefined}>{estUnSolide(objet) ? VOLUMES[objet] : <Figure f={objet} fond={TEINTES[i]!} />}</g></g></>;
        return sorti ? <g key={i} className="chemin-sorti" opacity=".14">{dessin}</g>
          : reussi ? <g key={i}>{dessin}<Txt x={x + (x > 500 ? -150 : 150)} y={y + 84} t={34}>{NOMS_OBJETS[objet] ?? ''}</Txt></g>
          : <Touchable key={i} valeur={i} nom={NOMS_OBJETS[objet] ?? `Objet ${String(i + 1)}`} cible={cible} toucher={toucher}>{dessin}</Touchable>;
      })}
    </Dessin>
  );
}

/** La colonne qui touche le trait est déjà peinte des deux côtés. Au téléphone, le trait est couché. */
export function SceneMiroir({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'miroir'>): ReactElement {
  const etroit = useEtroit(), rangs = e.motif.length, u = etroit ? 132 : 82, L = etroit ? 700 : 700, H = (etroit ? 8 : rangs) * u + 40, X = etroit ? (700 - rangs * u) / 2 : 22;
  const COULEURS: Readonly<Record<string, string>> = { r: '#ff5d8f', j: '#ffc93c', b: '#1b2440', v: '#2fae4e', m: '#7a5230' };
  const faux = dernier(essai), suivante = casesDuMiroir(e.motif).find((v) => !poses.includes(v));
  const coin = (x: number, y: number): Point => (etroit ? [X + y * u, 20 + x * u] : [X + x * u, 20 + y * u]);
  const centre = (x: number, y: number): Point => { const [a, b] = coin(x, y); return [a + u / 2, b + u / 2]; };
  return (
    <Dessin l={L} h={H} haut={etroit} nom="Un dessin et son miroir">
      <Panneau h={H} />
      <g className={reussi ? 'chemin-trouvee' : undefined}>{serie(rangs * 8, (v) => {
        const y = Math.floor(v / 8), x = v % 8, lettre = e.motif[y]![x > 3 ? 7 - x : x]!, peinte = x < 5 || poses.includes(v), [a, b] = coin(x, y);
        const carre = <rect x={a} y={b} width={u} height={u} fill={peinte && lettre !== '.' ? COULEURS[lettre] : v === faux ? PECHE : '#fff'} stroke="#b9b09a" strokeWidth="3" />;
        return peinte ? <g key={v} className={poses.at(-1) === v ? 'chemin-posee-la' : undefined}>{carre}</g> : <Touchable key={v} valeur={v} nom={`Case ${String(x - 3)}, ligne ${String(y + 1)}`} cible={cible} toucher={toucher}>{carre}</Touchable>;
      })}</g>
      {aide === 0 || suivante === undefined ? null : (() => {
        const y = Math.floor(suivante / 8), x = suivante % 8, de = centre(7 - x, y), a = centre(x, y);
        return <g pointerEvents="none"><path d={`M${de.join(' ')}L${a.join(' ')}`} stroke={BLEU} strokeWidth="8" strokeDasharray="14 10" /><circle cx={de[0]} cy={de[1]} r="13" fill={BLEU} stroke="#fff" strokeWidth="4" /></g>;
      })()}
      <path d={etroit ? `M8 ${String(20 + 4 * u)}H692` : `M350 8V${String(H - 8)}`} stroke={ROUGE} strokeWidth="9" strokeDasharray="24 12" pointerEvents="none" />
      {reussi ? <GobiSurgit x={350} y={H / 2} t={150} /> : null}
    </Dessin>
  );
}
