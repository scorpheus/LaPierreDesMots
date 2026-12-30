/** Le marché : payer, rendre la monnaie, choisir deux objets. */
import type { ReactElement } from 'react';
import { pasDeMonnaie, texteMontant } from '@pierre/partage/mathematiques';
import { Boite, Dessin, Etiquette, Image, JAUNE, PECHE, Panneau, Piece, PlaceVide, TIRET, TRAIT, Txt, VERT, ZonePosee, imageChemin, serie, somme, type ProprietesScene } from '../dessins.js';

export function ScenePayer({ e, poses, essai, aide, reussi, enlever, vientDePoser }: ProprietesScene<'payer'>): ReactElement {
  const pieces = essai ?? poses, co = Math.max(2, Math.ceil(Math.sqrt(pieces.length))), l = 340 / co, h = 250 / Math.max(2, Math.ceil(pieces.length / co));
  const t = Math.min(l / 166, h / 100, 1);
  return (
    <Dessin l={700} h={430} nom={`Prix : ${texteMontant(e.prix)}`}>
      <Panneau h={430} /><Image nom={`objet-${e.objet}`} x={34} y={40} t={230} />
      <Etiquette x={150} y={335} l={230} h={100} t={60}>{texteMontant(e.prix)}</Etiquette><PlaceVide x={312} y={40} l={360} h={350} r={26} />
      <ZonePosee x={312} y={40} l={360} h={350} actif={poses.length > 0 && !reussi} enlever={enlever}>{pieces.map((v, i) => <g key={i} {...(i < poses.length ? { 'data-enlever': i } : {})} transform={`translate(${String(322 + l * (i % co + 0.5))} ${String(60 + h * (Math.floor(i / co) + 0.5))}) scale(${String(t)})`}>
        <g className={i < pieces.length - 1 ? undefined : essai !== null ? 'chemin-repart' : vientDePoser ? 'chemin-arrive' : undefined}><Piece c={v} /></g></g>)}</ZonePosee>
      {aide > 0 && somme(poses) > 0 ? <Etiquette x={492} y={352} l={190} h={62} t={42}>{texteMontant(somme(poses))}</Etiquette> : null}
      {reussi ? <g><circle cx="248" cy="70" r="40" fill={VERT} stroke={TRAIT} strokeWidth="6" /><path d="M230 70l13 14 24-28" fill="none" stroke={TRAIT} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></g> : null}
    </Dessin>
  );
}

/** Le billet donné, dessous le prix : la monnaie remplit l'écart, à la même échelle. */
export function SceneRendre({ e, poses, essai, aide, reussi, gobi, enlever, vientDePoser }: ProprietesScene<'rendre'>): ReactElement {
  const X = 168, L = 440, u = L / e.donne, ecart = e.donne - e.prix, objet = Math.min(96, e.prix * u - 82), xe = X + e.prix * u, pieces = essai ?? poses;
  const billet = e.donne === 1000 ? '#f0a79a' : e.donne === 2000 ? '#9cc3ea' : e.donne === 5000 ? '#f6bd77' : '#c9d0cf', pas = pasDeMonnaie(e);
  return (
    <Dessin l={700} h={400} nom={`Filou donne ${texteMontant(e.donne)}, l’objet coûte ${texteMontant(e.prix)}`}>
      <Panneau h={400} /><image href={imageChemin('filou')} x="16" y="34" width="146" height="190" />
      <rect x={X} y="56" width={L} height="118" rx="12" fill={billet} stroke={TRAIT} strokeWidth="6" /><rect x={X + 16} y="72" width={L - 32} height="86" rx="6" fill="none" stroke="#ffffffaa" strokeWidth="5" />
      <Txt x={X + L / 2} y={117} t={66}>{texteMontant(e.donne)}</Txt>
      <rect x={X} y="236" width={e.prix * u} height="118" rx="12" fill="#fff" stroke={TRAIT} strokeWidth="5" /><Image nom={`objet-${e.objet}`} x={X + 6} y={295 - objet / 2} t={objet} />
      <Txt x={X + (e.prix * u + objet) / 2} y={297} t={e.prix * u < 190 ? 40 : 50}>{texteMontant(e.prix)}</Txt><image href={gobi} x="26" y="236" width="116" height="116" />
      <rect x={xe} y="236" width={ecart * u} height="118" rx="12" fill={JAUNE} {...TIRET} />
      <ZonePosee x={Math.min(xe, 552)} y={212} l={Math.max(ecart * u, 138)} h={176} actif={poses.length > 0 && !reussi} enlever={enlever}>{pieces.map((v, i) => {
        const x = xe + somme(pieces.slice(0, i)) * u, refusee = essai !== null && i === pieces.length - 1, l = Math.min(v * u, 690 - x);
        return <g key={i} {...(i < poses.length ? { 'data-enlever': i } : {})} className={refusee ? 'chemin-retombe' : vientDePoser && i === pieces.length - 1 ? 'chemin-arrive' : undefined}>
          <rect x={x} y="236" width={l} height="118" rx="12" fill={refusee ? PECHE : '#d5f7e7'} stroke={TRAIT} strokeWidth="5" />
          <g transform={`translate(${String(x + l / 2)} 295) scale(${String(Math.min(0.95, (l - 6) / (v >= 500 ? 156 : 96)))})`}><Piece c={v} /></g></g>;
      })}</ZonePosee>
      {aide === 0 ? null : serie(ecart / pas + 1, (i) => <line key={i} x1={xe + i * pas * u} x2={xe + i * pas * u} y1="356" y2="380" stroke={TRAIT} strokeWidth="5" />)}
    </Dessin>
  );
}

export function ScenePanier({ e, poses, essai, reussi, enlever, vientDePoser }: ProprietesScene<'panier'>): ReactElement {
  const pris = essai ?? poses;
  const place = (x: number, rang: number): ReactElement => {
    const article = e.articles[pris[rang] ?? -1];
    if (article === undefined) return <PlaceVide x={x} y={40} l={178} h={220} r={24} />;
    return <><Boite x={x} y={40} l={178} h={220} r={24} fond="#fff" /><g className={essai !== null ? 'chemin-attend-puis-tombe' : vientDePoser ? 'chemin-arrive' : undefined}><ZonePosee x={x} y={40} l={178} h={220} actif={!reussi && rang < poses.length} enlever={enlever}>
      <g {...(rang < poses.length ? { 'data-enlever': rang } : {})}><Image nom={`objet-${article[0]}`} x={x + 24} y={52} t={130} /><Txt x={x + 89} y={220} t={48}>{`${String(article[1])} €`}</Txt></g></ZonePosee></g></>;
  };
  return (
    <Dessin l={700} h={390} nom={`Deux objets pour ${String(e.budget)} €`}>
      <Panneau h={390} />
      <g transform="translate(126 108)"><path d="M-84 -30Q-84 -52 -60 -52H50Q74 -52 74 -30V56Q74 78 50 78H-60Q-84 78 -84 56Z" fill="#a4623a" stroke={TRAIT} strokeWidth="6" /><path d="M-84 -12H74" stroke={TRAIT} strokeWidth="5" /><circle cx="-4" cy="-12" r="13" fill="#ffc93c" stroke={TRAIT} strokeWidth="5" /></g>
      <Etiquette x={121} y={250} l={176} h={82} t={56}>{`${String(e.budget)} €`}</Etiquette><Txt x={243} y={150} t={60}>=</Txt>{place(278, 0)}<Txt x={477} y={150} t={60}>+</Txt>{place(500, 1)}
      {essai === null ? null : <Etiquette x={478} y={325} l={190} h={78} t={54} fond={PECHE}>{`${String(somme(essai.map((i) => e.articles[i]![1])))} €`}</Etiquette>}
    </Dessin>
  );
}
