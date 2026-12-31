/** Le jardin : compter les graines, ranger les nombres, monter les barres. */
import type { ReactElement } from 'react';
import { chiffresDe } from '@pierre/partage/mathematiques';
import { BLEU, BLEU_CLAIR, Cellules, Dessin, Etiquette, Image, JAUNE, OR, PECHE, Panneau, Peint, PlaceVide, TIRET, TRAIT, Touchable, Txt, VERT, dernier, imageChemin, serie, useEtroit, type ProprietesScene } from '../dessins.js';

const PAR_RANG = 7;
export function SceneGraines({ e, poses, aide }: ProprietesScene<'graines'>): ReactElement {
  // Au-delà de sept caisses, une seconde rangée : le 10 garde sa taille et tient dans sa caisse (parent, 23 déc.).
  const rangs = e.dizaines > PAR_RANG ? 2 : 1, h = rangs === 1 ? 62 : 46;
  const total = (y: number, n: number): ReactElement | null => (aide === 0 ? null : <Txt x={626} y={y} t={50}>{n}</Txt>);
  return (
    <Dessin l={700} h={440} nom="Des sacs, des caisses et des graines">
      <Panneau h={440} />
      {serie(e.centaines, (i) => <g key={i}><Peint nom="sac-etiquette" x={28 + i * 112} y={14} l={104} h={118} /><Txt x={76 + i * 112} y={94} t={34}>100</Txt></g>)}{total(80, e.centaines * 100)}
      {serie(e.dizaines, (i) => <g key={i} data-caisse transform={`translate(${String(50 + (i % PAR_RANG) * 74)} ${String(rangs === 1 ? 194 : 167 + Math.floor(i / PAR_RANG) * 52)})`}><Peint nom="caisse-etiquette" x={-35} y={-h / 2} l={70} h={h} /><Txt x={0} y={2} t={36}>10</Txt></g>)}{total(194, e.dizaines * 10)}
      {serie(e.unites, (i) => <Peint key={i} nom="graine" x={34 + i * 52} y={256} l={44} h={44} />)}{total(278, e.unites)}
      <Cellules x={260} y={372} taille={chiffresDe(e.centaines * 100 + e.dizaines * 10 + e.unites).length} poses={poses} />
    </Dessin>
  );
}

export function ScenePancartes({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'pancartes'>): ReactElement {
  // Au téléphone, la rangée se lit sur deux lignes : quatre places, puis trois.
  const etroit = useEtroit(), parLigne = etroit ? 4 : 7, pas = etroit ? 172 : 98;
  const plantee = dernier(essai) ?? (reussi ? poses[0]! : null), x = (i: number): number => (etroit ? 92 : 56) + (i % parLigne) * pas;
  const ligne = (i: number, contenu: ReactElement): ReactElement => <g key={i} transform={`translate(0 ${String(Math.floor(i / parLigne) * 330)})`}>{contenu}</g>;
  const planche = (i: number, n: number, voile?: string): ReactElement => <><Peint nom="pancarte" x={x(i) - 48} y={74} l={96} h={186} />
    {voile === undefined ? null : <rect x={x(i) - 43} y="94" width="86" height="88" rx="8" fill={voile} opacity=".7" />}<Txt x={x(i)} y={138} t={38}>{n}</Txt></>;
  return (
    <Dessin l={700} h={etroit ? 660 : 330} nom="Des pancartes rangées">
      {serie(etroit ? 2 : 1, (l) => <g key={l} transform={`translate(0 ${String(l * 330)})`}><Peint nom="terre" x={0} y={222} l={700} h={106} /></g>)}
      {serie(7, (i) => {
        if (e.vues.includes(i)) return ligne(i, planche(i, e.debut + i * e.pas));
        if (plantee === i) return ligne(i, <g className={reussi ? 'chemin-arrive' : 'chemin-tombe-cote'}>{planche(i, e.cible, reussi ? VERT : PECHE)}</g>);
        return ligne(i, <Touchable valeur={i} nom={`Place ${String(i + 1)}`} cible={cible} toucher={toucher}>
          <rect x={x(i) - pas / 2 + 1} y="80" width={pas - 2} height="190" fill="#fff0" /><path d={`M${String(x(i))} 160V262`} {...TIRET} /><PlaceVide x={x(i) - 44} y={94} l={88} h={88} r={12} /></Touchable>);
      })}
      {aide === 0 ? null : serie(6, (i) => ((i + 1) % parLigne === 0
        // Le saut qui passe à la ligne se lit au début de la suivante.
        ? ligne(i + 1, <Etiquette x={x(i + 1)} y={56} l={82} h={40} t={28} fond={BLEU_CLAIR}>{`+${String(e.pas)}`}</Etiquette>)
        : ligne(i, <><path d={`M${String(x(i) + 6)} 78Q${String(x(i) + pas / 2)} 26 ${String(x(i) + pas - 6)} 78`} fill="none" stroke={BLEU} strokeWidth="6" /><Etiquette x={x(i) + pas / 2} y={32} l={82} h={40} t={28} fond={BLEU_CLAIR}>{`+${String(e.pas)}`}</Etiquette></>)))}
    </Dessin>
  );
}

export function SceneRecoltes({ e, poses, essai, aide, cible, toucher }: ProprietesScene<'recoltes'>): ReactElement {
  const u = useEtroit() ? 124 : 70, base = 8 + 6 * u, y = (n: number): number => base - n * u, x = (i: number): number => 128 + i * 192, k = poses.length, faux = dernier(essai), but = e.valeurs[k];
  return (
    <Dessin l={700} h={base + 54} nom="Un graphique en barres">
      <Panneau h={base + 54} />
      {serie(7, (n) => <g key={n}><line x1="96" x2="676" y1={y(n)} y2={y(n)} stroke={n === 0 ? TRAIT : '#b9c3cc'} strokeWidth={n === 0 ? 7 : 3} /><Txt x={54} y={Math.max(28, y(n))} t={34}>{n * e.pas}</Txt></g>)}
      {e.valeurs.map(([objet, v], i) => <g key={objet}>
        <Image nom={`objet-${objet}`} x={x(i) + 47} y={base + 2} t={46} />
        {i < k ? <rect x={x(i)} y={y(v / e.pas)} width="140" height={u * v / e.pas} fill={VERT} stroke={TRAIT} strokeWidth="5" /> : null}
        {i === k ? serie(6, (n) => <Touchable key={n} valeur={n + 1} nom={`Hauteur ${String((n + 1) * e.pas)}`} cible={cible} toucher={toucher}><rect x={x(i)} y={y(n + 1)} width="140" height={u} fill={JAUNE} stroke={OR} strokeWidth="4" /></Touchable>) : null}
        {i === k && faux !== null ? <rect className="chemin-efface" x={x(i)} y={y(faux)} width="140" height={u * faux} pointerEvents="none" fill={PECHE} stroke={TRAIT} strokeWidth="5" /> : null}
      </g>)}
      {aide === 0 || but === undefined ? null : <><path d={`M96 ${String(y(but[1] / e.pas))}H${String(x(k))}`} stroke={BLEU} strokeWidth="8" strokeDasharray="14 10" /><circle cx="54" cy={Math.max(28, y(but[1] / e.pas))} r="32" fill="none" stroke={BLEU} strokeWidth="6" /></>}
    </Dessin>
  );
}
/** Les récoltes à montrer : celle du moment est jaune. */
export function Recoltes({ valeurs, faites }: { readonly valeurs: readonly (readonly [string, number])[]; readonly faites: number }): ReactElement {
  return <ul className="chemin-recoltes">{valeurs.map(([objet, n], i) => <li key={objet} data-etat={i < faites ? 'ok' : i === faites ? 'ici' : 'vide'}><img src={imageChemin(`objet-${objet}`)} alt="" /><b>{n}</b></li>)}</ul>;
}
