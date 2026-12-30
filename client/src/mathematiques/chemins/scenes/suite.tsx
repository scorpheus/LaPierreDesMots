/** Ce que la suite des six premiers lieux ajoute : casser une dizaine, ranger, lire un nombre, partager, mesurer. */
import type { ReactElement } from 'react';
import { BOUT_PLANCHE, CASSER, chiffresDe, colonneCasser, nombreEnLettres, texteMetres } from '@pierre/partage/mathematiques';
import { BLEU, BLEU_CLAIR, Cellule, Cellules, Dessin, Etiquette, Fraction, GobiSurgit, JAUNE, OR, PECHE, Panneau, PlaceVide, TIRET, TRAIT, Tarte, Touchable, Txt, VERT, dernier, serie, useEtroit, variables, type ProprietesScene } from '../dessins.js';

const nombre = (n: number): string => (n >= 1000 ? `${String(Math.floor(n / 1000))} ${String(n % 1000).padStart(3, '0')}` : String(n));

/** La soustraction posée par cassage : la dizaine touchée se change en dix unités, sous ses yeux. */
export function SceneCasser({ e, poses, aide, reussi, cible, toucher }: ProprietesScene<'casser'>): ReactElement {
  const c = colonneCasser(e, poses), X = [330, 210] as const, chiffres = poses.filter((v) => v !== CASSER), rang = reussi ? 2 : c.rang, u = e.a % 10, d = Math.floor(e.a / 10), bu = e.b % 10, bd = Math.floor(e.b / 10);
  const barre = (x: number): ReactElement => <path d={`M${String(x - 32)} 184L${String(x + 32)} 128`} stroke="#e8740c" strokeWidth="9" strokeLinecap="round" />;
  const oteD = rang > 1 || (aide > 0 && rang === 1) ? bd : 0, oteU = rang > 0 || (aide > 0 && !c.aCasser) ? bu : 0;
  const bloc = (cle: number, x: number, y: number, l: number, h: number, ote: boolean, neuf: boolean): ReactElement =>
    <rect key={cle} x={x} y={y} width={l} height={h} rx="4" fill={ote ? '#fff' : neuf ? '#ff9f45' : '#ffc93c'} stroke={ote ? '#8e97a8' : TRAIT} strokeWidth="4" {...(ote ? { strokeDasharray: '7 6' } : {})} />;
  return (
    <Dessin l={700} h={450} nom={`${String(e.a)} moins ${String(e.b)}`}>
      <Panneau h={450} />
      {rang < 2 && !c.aCasser ? <rect x={X[rang as 0 | 1] - 56} y="24" width="112" height="406" rx="18" fill="#fff0c0" /> : null}
      {c.aCasser ? <Touchable valeur={CASSER} nom={`Casser une dizaine, il y en a ${String(d)}`} cible={cible} toucher={toucher}><rect x={X[1] - 62} y="92" width="124" height="124" rx="18" fill={JAUNE} {...TIRET} /><Txt x={X[1]} y={156} t={84}>{d}</Txt></Touchable> : <Txt x={X[1]} y={156} t={84}>{d}</Txt>}
      <Txt x={X[0]} y={156} t={84}>{u}</Txt>
      {c.cassee ? <>{barre(X[1])}{barre(X[0])}<Txt x={X[1]} y={66} t={56} fond="#b34700">{c.dizaines}</Txt><Txt x={X[0]} y={66} t={56} fond="#b34700">{c.unites}</Txt></> : null}
      <Txt x={96} y={256} t={84}>−</Txt><Txt x={X[1]} y={256} t={84}>{bd}</Txt><Txt x={X[0]} y={256} t={84}>{bu}</Txt>
      <path d="M60 312H396" stroke={TRAIT} strokeWidth="8" strokeLinecap="round" />
      {([1, 0] as const).map((r) => <Cellule key={r} x={X[r]} y={376} etat={r < chiffres.length ? 'ok' : r === rang && !c.aCasser ? 'ici' : 'vide'}>{chiffres[r]}</Cellule>)}
      <path d="M428 40V410" stroke="#d9c79c" strokeWidth="4" />
      {serie(c.dizaines, (i) => bloc(i, 446 + i * 26, 60, 20, 150, i >= c.dizaines - oteD, false))}
      <g className={c.cassee && chiffres.length === 0 ? 'chemin-casse' : undefined}>{serie(c.unites, (i) => bloc(i, 446 + i % 6 * 38, 240 + Math.floor(i / 6) * 38, 28, 28, i >= c.unites - oteU, c.cassee && i >= u))}</g>
      {reussi ? <GobiSurgit x={564} y={330} t={150} /> : null}
    </Dessin>
  );
}

/** Le train part quand les cinq wagons sont chargés. */
export function SceneRanger({ e, poses, aide, reussi, gobi }: ProprietesScene<'ranger'>): ReactElement {
  const n = e.nombres.length, roue = (x: number): ReactElement => <circle cx={x} cy="206" r="19" fill="#55606e" stroke={TRAIT} strokeWidth="5" />, restent = e.nombres.filter((v) => !poses.includes(v));
  const centaines = Math.max(...e.nombres) >= 100;
  return (
    <Dessin l={700} h={380} nom="Le train des nombres">
      <Panneau h={380} /><path d="M20 228H680" stroke="#7a5230" strokeWidth="10" strokeLinecap="round" />
      <Txt x={176} y={62} t={30}>petit</Txt><path d="M232 62H556M540 48l18 14-18 14" fill="none" stroke={TRAIT} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><Txt x={618} y={62} t={30}>grand</Txt>
      <g className={reussi ? 'chemin-train' : undefined} style={variables({ '--dx': '-14px' })}>
        <path d="M24 196V116H58V66H112V196Z" fill="#e4342b" stroke={TRAIT} strokeWidth="5" strokeLinejoin="round" />{reussi ? <image href={gobi} x="54" y="72" width="60" height="60" /> : <rect x="66" y="80" width="34" height="32" rx="5" fill="#cfeafa" stroke={TRAIT} strokeWidth="4" />}{roue(48)}{roue(94)}
        {serie(n, (i) => { const x = 122 + i * 113, v = poses[i]; return <g key={i}>{v !== undefined ? <g className={i === poses.length - 1 ? 'chemin-arrive' : undefined}><rect x={x} y="100" width="104" height="96" rx="12" fill={VERT} stroke={TRAIT} strokeWidth="5" /><Txt x={x + 52} y={150} t={v >= 1000 ? 38 : 46}>{nombre(v)}</Txt></g>
          : i === poses.length ? <PlaceVide x={x} y={100} l={104} h={96} r={12} /> : <rect x={x} y="100" width="104" height="96" rx="12" fill="#fff" stroke="#8e97a8" strokeWidth="5" />}{roue(x + 26)}{roue(x + 78)}</g>; })}
      </g>
      {aide === 0 ? <path d="M40 300q30-26 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0" fill="none" stroke="#8fc07a" strokeWidth="14" strokeLinecap="round" />
        : restent.map((v, i) => { const p = v >= 1000 ? 4 : centaines ? 3 : 2, texte = String(v).padStart(p, ' '), fort = centaines && v < 100 ? 0 : v >= 1000 ? 2 : 1;
          return <Txt key={v} x={350 + (i - (restent.length - 1) / 2) * 128} y={306} t={42}><tspan fill={BLEU} fontSize="60">{texte.trim().slice(0, fort)}</tspan>{texte.trim().slice(fort)}</Txt>; })}
    </Dessin>
  );
}

export function ScenePairs({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'pairs'>): ReactElement {
  const faux = dernier(essai);
  return (
    <Dessin l={700} h={400} nom="Des nombres">
      <Panneau h={400} />
      {e.nombres.map((n, i) => {
        const pris = poses.includes(i), x = 98 + i % 4 * 168, y = 110 + Math.floor(i / 4) * 180, texte = String(n);
        const dessin = <g className={pris ? 'chemin-trouvee' : undefined}><rect x={x - 80} y={y - 84} width="160" height="168" fill="#fff0" /><circle cx={x} cy={y} r="70" fill={pris ? VERT : faux === i ? PECHE : '#fff'} stroke={TRAIT} strokeWidth="6" />
          <Txt x={x} y={y + 2} t={58}>{texte.slice(0, -1)}{aide > 0 || pris || faux === i ? <tspan fill={BLEU}>{texte.slice(-1)}</tspan> : texte.slice(-1)}</Txt></g>;
        return pris ? <g key={i}>{dessin}</g> : <Touchable key={i} valeur={i} nom={texte} cible={cible} toucher={toucher}>{dessin}</Touchable>;
      })}
      {reussi ? <GobiSurgit x={350} y={200} t={170} /> : null}
    </Dessin>
  );
}

/** Le nombre écrit en lettres, sur deux lignes quand il est long : la coupure suit un trait d'union. */
export function SceneLettres({ e, poses, aide, reussi }: ProprietesScene<'lettres'>): ReactElement {
  const texte = nombreEnLettres(e.nombre), mots = texte.split('-'), centaines = Math.floor(e.nombre / 100) * 100, reste = e.nombre % 100;
  const debut = centaines === 0 ? 0 : nombreEnLettres(centaines).replace(/s$/u, '').split('-').length, coupure = texte.length <= 20 ? mots.length : Math.max(debut, Math.ceil(mots.length / 2));
  const lignes = [mots.slice(0, coupure), mots.slice(coupure)].filter((l) => l.length > 0), dizaine = Math.floor(reste / 10), base = reste > 60 && (dizaine === 7 || dizaine === 9) ? (dizaine - 1) * 10 : dizaine * 10;
  const taille = chiffresDe(e.nombre).length;
  return (
    <Dessin l={700} h={400} nom={texte}>
      <Panneau h={400} />
      {lignes.map((ligne, l) => <Txt key={l} x={350} y={(lignes.length === 1 ? 104 : 70) + l * 70} t={54}>{ligne.map((mot, i) => { const rang = l * coupure + i, bleu = aide > 0 && rang < debut;
        return <tspan key={rang} fill={bleu ? BLEU : TRAIT}>{`${mot}${rang < mots.length - 1 ? '-' : ''}`}</tspan>; })}</Txt>)}
      {aide === 0 ? null : <Txt x={350} y={206} t={46} fond={BLEU}>{[centaines, base, reste - base].filter((n) => n > 0).join(' + ')}</Txt>}
      <Cellules x={350 - (taille - 1) * 45} y={312} taille={taille} poses={poses} />
      {reussi ? <GobiSurgit x={590} y={304} t={140} /> : null}
    </Dessin>
  );
}

const BILLES = ['#ff5d8f', '#2fa8e0', '#ffc93c', '#3ddc97', '#8b5cf6'] as const;
const bille = (cle: number, x: number, y: number, t = 1): ReactElement => <g key={cle}><circle cx={x} cy={y} r={17 * t} fill={BILLES[cle % BILLES.length]} stroke={TRAIT} strokeWidth="4" /><circle cx={x - 5 * t} cy={y - 6 * t} r={4 * t} fill="#fff" /></g>;
/** Les billes en vrac ; avec l'aide, ou une fois trouvé, chacun est dans sa boîte. */
export function SceneBoites({ e, poses, aide, reussi }: ProprietesScene<'boites'>): ReactElement {
  const boites = Math.ceil(e.total / e.par), range = aide > 0 || reussi, co = e.par === 10 ? 5 : 3, l = co * 40 + 20, parLigne = Math.min(boites, Math.floor(676 / (l + 10))), lignes = Math.ceil(boites / parLigne);
  return (
    <Dessin l={700} h={430} nom={`${String(e.total)} billes`}>
      <Panneau h={430} />
      {range ? serie(boites, (b) => { const x = 350 + (b % parLigne - (parLigne - 1) / 2) * (l + 10) - l / 2, y = (lignes === 1 ? 96 : 26) + Math.floor(b / parLigne) * 138; return <g key={b} className={reussi ? 'chemin-arrive' : undefined}>
        <rect x={x} y={y} width={l} height="122" rx="14" fill="#c98f52" stroke={TRAIT} strokeWidth="5" />{serie(e.par, (i) => { const X = x + 30 + i % co * 40, Y = y + 34 + Math.floor(i / co) * 54; return b * e.par + i < e.total ? bille(b * e.par + i, X, Y) : <circle key={i} cx={X} cy={Y} r="17" fill="#a87442" />; })}</g>; })
        : serie(e.total, (i) => bille(i, 350 + (i % 9 - 4) * 68 + (Math.floor(i / 9) % 2 === 0 ? -10 : 14), 62 + Math.floor(i / 9) * 58, 1.15))}
      <Cellules x={350} y={364} taille={chiffresDe(boites).length} poses={poses} />
      {reussi ? <GobiSurgit x={560} y={358} t={120} /> : null}
    </Dessin>
  );
}

export function SceneComparer({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'comparer'>): ReactElement {
  const faux = dernier(essai), montre = aide > 0 || reussi || faux !== null;
  return (
    <Dessin l={700} h={420} nom="Des parts de tarte">
      {e.choix.map(([p, t], i) => { const x = 119 + i * 231, bon = reussi && poses[0] === i; return (
        <Touchable key={i} valeur={i} nom={`${String(p)} sur ${String(t)}`} cible={cible} toucher={toucher}>
          <rect x={x - 111} y="6" width="222" height="408" rx="26" fill={bon ? VERT : faux === i ? PECHE : '#fff6e3'} stroke={TRAIT} strokeWidth="6" />
          <Fraction x={x} y={montre ? 108 : 210} haut={p} bas={t} t={montre ? 84 : 124} />
          {montre ? <g transform={`translate(${String(x)} 306)`}><g className={bon ? 'chemin-trouvee' : undefined}><Tarte total={t} couleur={(k) => (k < p ? '#ff9f45' : '#fff')} /></g></g> : null}
        </Touchable>); })}
    </Dessin>
  );
}

/** Des règles d'un mètre, bout à bout, puis le petit morceau. */
export function SceneMetres({ e, poses, aide, reussi }: ProprietesScene<'metres'>): ReactElement {
  const total = e.metres * 100 + e.cm, u = Math.min(210, 640 / (e.metres + Math.max(e.cm / 100, 0.12))), x = 350 - (e.metres + e.cm / 100) * u / 2, petit = u < 110;
  return (
    <Dessin l={700} h={420} nom={texteMetres(e)}>
      <Panneau h={420} /><Etiquette x={350} y={62} l={360} h={84} t={56}>{texteMetres(e)}</Etiquette>
      {serie(e.metres, (i) => <g key={i}><rect x={x + i * u} y="140" width={u} height="78" fill={i % 2 === 0 ? '#ffd76e' : '#ffe9a8'} stroke={TRAIT} strokeWidth="5" /><Txt x={x + (i + 0.5) * u} y={181} t={petit ? 28 : 40}>1 m</Txt>
        {aide === 0 ? null : <Txt x={x + (i + 0.5) * u} y={244} t={petit ? 28 : 34} fond={BLEU}>{petit ? '100' : '100 cm'}</Txt>}</g>)}
      {e.cm === 0 ? null : <><rect x={x + e.metres * u} y="140" width={e.cm / 100 * u} height="78" fill="#9ed8f5" stroke={TRAIT} strokeWidth="5" />{aide === 0 ? null : <Txt x={Math.min(650, x + (e.metres + e.cm / 200) * u)} y={122} t={30} fond={BLEU}>{`${String(e.cm)} cm`}</Txt>}</>}
      <Cellules x={236} y={334} taille={chiffresDe(total).length} poses={poses} /><Txt x={236 + chiffresDe(total).length * 90 + 4} y={336} t={52}>cm</Txt>
      {reussi ? <GobiSurgit x={108} y={328} t={130} /> : null}
    </Dessin>
  );
}

/** La planche posée sur la règle ; au téléphone, la scène tourne d'un quart comme à la scie. */
export function SceneMilieu({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'milieu'>): ReactElement {
  const etroit = useEtroit(), X = 28, u = etroit ? 78 : 64, L = 10 * u + 60, coupe = dernier(essai) ?? (reussi ? poses[0]! : null), fin = e.debut + e.longueur;
  const droit = (x: number, y: number, contenu: ReactElement): ReactElement => (etroit ? <g transform={`rotate(-90 ${String(x)} ${String(y)})`}>{contenu}</g> : contenu);
  const bois = (de: number, a: number, dy = 0): ReactElement => <g transform={`translate(0 ${String(dy)})`}><rect x={X + de * u + 3} y="120" width={(a - de) * u - 6} height="84" rx="6" fill="#e0a55a" stroke="#6b431c" strokeWidth="6" /><path d={`M${String(X + de * u + 16)} 148h${String((a - de) * u - 32)}M${String(X + de * u + 16)} 176h${String((a - de) * u - 32)}`} stroke="#c4853d" strokeWidth="5" /></g>;
  return (
    <Dessin l={etroit ? 400 : L} h={etroit ? L : 400} haut={etroit} nom="Une planche et une règle">
      <g transform={etroit ? 'translate(400 0) rotate(90)' : undefined}>
        <rect x="4" y="4" width={L - 8} height="392" rx="20" fill="#e9dfc8" stroke={TRAIT} strokeWidth="6" />
        {coupe === null ? bois(e.debut, fin) : <><g className="chemin-moitie">{bois(e.debut, coupe, -14)}</g><g className="chemin-moitie">{bois(coupe, fin, 14)}</g>
          {[[e.debut, coupe], [coupe, fin]].map(([a, b], i) => <g key={i}>{droit(X + (a! + b!) / 2 * u, 62, <Etiquette x={X + (a! + b!) / 2 * u} y={62} l={etroit ? 118 : 112} h={56} t={36} fond={reussi ? VERT : PECHE}>{`${String(b! - a!)} cm`}</Etiquette>)}</g>)}</>}
        <rect x="12" y="250" width={L - 24} height="108" rx="12" fill="#fff3c4" stroke={TRAIT} strokeWidth="6" />
        {serie(101, (i) => <line key={i} x1={X + i * u / 10} x2={X + i * u / 10} y1="253" y2={i % 10 === 0 ? 284 : i % 5 === 0 ? 270 : 263} stroke={TRAIT} strokeWidth={i % 10 === 0 ? 5 : 2} />)}
        {serie(BOUT_PLANCHE + 1, (i) => <g key={i}>{droit(X + i * u, 318, <Txt x={X + i * u} y={318} t={44}>{i}</Txt>)}</g>)}
        {!reussi ? serie(e.longueur - 1, (i) => e.debut + 1 + i).map((n) => <Touchable key={n} valeur={n} nom={`Couper à ${String(n)}`} cible={cible} toucher={toucher}><rect x={X + n * u - u / 2 + 1} y="96" width={u - 2} height="262" fill="#fff0" /><path d={`M${String(X + n * u)} 104V244`} stroke={OR} strokeWidth="5" strokeDasharray="10 9" /></Touchable>) : null}
        {aide === 0 || coupe !== null ? null : <g pointerEvents="none">{serie(e.longueur, (i) => { const x = X + (e.debut + i + 0.5) * u, k = i < e.longueur / 2 ? i + 1 : e.longueur - i; return <g key={i}><circle cx={x} cy="72" r="22" fill={BLEU_CLAIR} stroke={BLEU} strokeWidth="4" />{droit(x, 72, <Txt x={x} y={73} t={28}>{k}</Txt>)}</g>; })}</g>}
      </g>
    </Dessin>
  );
}

/** Le champ ; Gobi en fait le tour quand le nombre est juste. */
export function ScenePerimetre({ e, poses, aide, reussi, gobi }: ProprietesScene<'perimetre'>): ReactElement {
  const u = Math.min(400 / e.longueur, 190 / e.largeur), l = e.longueur * u, h = e.largeur * u, x = 350 - l / 2, y = 150 - h / 2, total = 2 * (e.longueur + e.largeur);
  const cote = (cx: number, cy: number, n: number, bleu: boolean): ReactElement => <Txt x={cx} y={cy} t={40} fond={bleu ? BLEU : TRAIT}>{`${String(n)} m`}</Txt>;
  return (
    <Dessin l={700} h={440} nom={`Un champ de ${String(e.longueur)} m sur ${String(e.largeur)} m`}>
      <Panneau h={440} /><rect x={x} y={y} width={l} height={h} fill="#a8d98a" stroke="#7a5230" strokeWidth="10" strokeDasharray="22 8" />
      {serie(3, (i) => <path key={i} d={`M${String(x + 26)} ${String(y + h * (i + 1) / 4)}H${String(x + l - 26)}`} stroke="#6fae58" strokeWidth="7" strokeDasharray="4 22" strokeLinecap="round" />)}
      {cote(350, y - 24, e.longueur, false)}{cote(x - 58, 150, e.largeur, false)}
      {aide === 0 ? null : <>{cote(350, y + h + 30, e.longueur, true)}{cote(x + l + 58, 150, e.largeur, true)}</>}
      <Cellules x={260} y={366} taille={chiffresDe(total).length} poses={poses} /><Txt x={260 + chiffresDe(total).length * 90} y={368} t={52}>m</Txt>
      <image className={reussi ? 'chemin-tour' : undefined} style={variables({ '--dx': `${String(l)}px`, '--dy': `${String(h)}px` })} href={gobi} x={x - 38} y={y - 44} width="76" height="76" />
    </Dessin>
  );
}
