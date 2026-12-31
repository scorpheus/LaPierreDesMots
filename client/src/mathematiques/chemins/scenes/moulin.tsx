/** Le moulin : multiplier, partager, lire une part. */
import type { ReactElement } from 'react';
import { chiffresDe } from '@pierre/partage/mathematiques';
import { BLEU_CLAIR, Cellules, Dessin, Etiquette, Fraction, JAUNE, OR, Panneau, Peint, PlaceVide, Sac, Tarte, Txt, dernier, serie, variables, type ProprietesScene } from '../dessins.js';

/** La caisse et ses roues remplissent la place ; les brancards, à droite du dessin, sont laissés hors du cadre. */
const Charrette = ({ x, y, l, h }: { readonly x: number; readonly y: number; readonly l: number; readonly h: number }): ReactElement =>
  <svg x={x} y={y} width={l} height={h}><Peint nom="charrette" x={0} y={0} l={l * 1.29} h={h} /></svg>;

export function SceneCharrettes({ e, poses, aide }: ProprietesScene<'charrettes'>): ReactElement {
  const n = e.charrettes, k = e.sacs, co = n > 6 ? 4 : n > 4 ? 3 : 2, l = 660 / co, h = 268 / Math.ceil(n / co), parRang = Math.min(5, k), pl = (l - 40) / parRang;
  const fond = 14 + 0.6 * (h - 16), t = Math.min(pl / 48, fond / Math.ceil(k / 5) / 47, 1.35);
  return (
    <Dessin l={700} h={420} nom={`${String(n)} charrettes de ${String(k)} sacs`}>
      <Panneau h={420} />
      {serie(n, (i) => { const x = 20 + (i % co) * l, y = 18 + Math.floor(i / co) * h; return <g key={i}>
        <Charrette x={x + 4} y={y + 14} l={l - 12} h={h - 16} />
        {serie(k, (q) => <Sac key={q} x={x + 20 + pl * (q % parRang + 0.5)} y={y + fond - 23 * t - Math.floor(q / parRang) * 46 * t} t={t} />)}
        {aide === 0 ? null : <Etiquette x={x + l / 2} y={y + h - 18} l={74} h={36} t={30} fond={BLEU_CLAIR}>{k * (i + 1)}</Etiquette>}</g>; })}
      <Txt x={250} y={354} t={70}>{`${String(n)} × ${String(k)} =`}</Txt><Cellules x={430} y={352} taille={chiffresDe(n * k).length} poses={poses} />
    </Dessin>
  );
}

/** Le partage choisi se fait sous les yeux : ce qui manque ou ce qui reste se voit. */
export function ScenePartage({ e, essai, aide, reussi }: ProprietesScene<'partage'>): ReactElement {
  const n = reussi ? e.total / e.charrettes : dernier(essai), l = 672 / e.charrettes, t = Math.min((l - 34) / 3 / 46, 1), pl = (l - 28) / 3;
  const donnes = serie(e.charrettes, (i) => (n === null ? (aide === 0 ? 0 : 2) : Math.max(0, Math.min(n, e.total - n * i))));
  const reste = e.total - donnes.reduce((s, v) => s + v, 0);
  return (
    <Dessin l={700} h={410} nom={`${String(e.total)} sacs et ${String(e.charrettes)} charrettes`}>
      <Panneau h={410} /><Etiquette x={82} y={82} l={116} h={84} t={60}>{e.total}</Etiquette>
      {serie(reste, (i) => <Sac key={i} x={178 + (i % 14) * 37} y={48 + Math.floor(i / 14) * 46} t={0.86} />)}
      {donnes.map((d, i) => { const x = 14 + i * l; return <g key={i}>
        <Charrette x={x + 2} y={178} l={l - 8} h={218} />
        {n === null ? <rect x={x + 10} y="200" width={l - 24} height="118" rx="12" fill={JAUNE} fillOpacity=".8" stroke={OR} strokeWidth="6" strokeDasharray="16 11" /> : null}
        {serie(Math.max(d, n ?? 0), (q) => { const X = x + 14 + pl * (q % 3 + 0.5), Y = 290 - Math.floor(q / 3) * 46;
          return q < d ? <g key={q} className={n === null ? undefined : 'chemin-sac'} style={variables({ '--rang': String(q * e.charrettes + i) })}><Sac x={X} y={Y} t={t} /></g>
            : <circle key={q} cx={X} cy={Y} r="16" fill="none" stroke="#e8740c" strokeWidth="5" strokeDasharray="7 6" />; })}</g>; })}
    </Dessin>
  );
}

export function SceneParts({ e, aide }: ProprietesScene<'parts'>): ReactElement {
  const [parts, total] = e.choix[0]!, plus = e.somme;
  return (
    <Dessin l={700} h={330} nom="Une part de tarte">
      <Panneau h={330} />
      {plus === undefined ? <Fraction x={aide === 0 ? 350 : 200} y={165} haut={parts} bas={total} t={128} />
        : <><Fraction x={180} y={165} haut={plus[0]} bas={total} t={116} /><Txt x={285} y={165} t={90}>+</Txt><Fraction x={390} y={165} haut={plus[1]} bas={total} t={116} /><Txt x={500} y={165} t={90}>=</Txt>{aide === 0 ? <PlaceVide x={560} y={85} l={116} h={160} r={20} /> : null}</>}
      {aide === 0 ? null : <g transform={plus === undefined ? 'translate(505 165) scale(1.18)' : 'translate(616 165) scale(.66)'}>
        <Tarte total={total} part={(i) => plus !== undefined && i < parts && (i < plus[0] ? '#ffc93c' : '#2fa8e0')} /></g>}
    </Dessin>
  );
}
/** Une tarte à choisir ; refusée, elle dit la part qu'elle montre. */
export function TarteAChoisir({ part, dite }: { readonly part: readonly [number, number]; readonly dite: boolean }): ReactElement {
  return <><svg viewBox="-106 -106 212 212" aria-hidden="true"><Tarte total={part[1]} part={(i) => i < part[0]} /></svg>
    {dite ? <span className="chemin-part-dite"><svg viewBox="-40 -56 80 112"><Fraction x={0} y={0} haut={part[0]} bas={part[1]} t={48} /></svg></span> : null}</>;
}
