/** Une parcelle : un grand bouton, le carré de terre, la plante et la bulle de ce qu'elle attend. */
import type { CSSProperties, ReactElement } from 'react';
import type { CodeEspece, EtatParcelle } from '@pierre/partage/jardin';
import { urlAsset } from '../api/client.js';
import { imageBac, type TerreDuBac } from './images.js';
import { Goutte, Outil } from './outils.js';
import { Plante, Recolte } from './plantes.js';
import { gesteAttendu, nomParcelle } from './textes.js';

export interface EffetParcelle {
  readonly type: 'becher' | 'planter' | 'arroser' | 'recolter' | 'grandir' | 'caresse';
  /** Change à chaque effet : relance l'animation. */
  readonly tour: number;
  readonly espece: CodeEspece | null;
}
export interface ProprietesParcelle {
  readonly p: EtatParcelle;
  readonly effet: EffetParcelle | null;
  /** L'outil touché attend cette parcelle. */
  readonly appel: boolean;
  /** Part du temps déjà passée avant le prochain stade, et ce qui reste, en ms. */
  readonly pousse: { readonly part: number; readonly resteMs: number } | null;
  readonly calme: boolean;
  readonly surToucher: () => void;
}

const BRUN = '#4a3722';
const variables = (v: Readonly<Record<`--${string}`, string>>): CSSProperties => v as CSSProperties;

/** Le bac peint : herbe, terre bêchée, terre sèche qui a soif, terre arrosée. */
const terreDe = (p: EtatParcelle): TerreDuBac => p.terre === 'herbe' ? 'herbe' : p.soif ? 'seche' : p.prochainStadeLe !== null ? 'arrosee' : 'bechee';
function Carre({ p }: { readonly p: EtatParcelle }): ReactElement {
  return (
    <g>
      <ellipse cx="160" cy="240" rx="164" ry="17" fill="#2f4a1b" opacity="0.28" />
      <image href={urlAsset(imageBac(terreDe(p)))} x="5" y="97" width="310" height="151" preserveAspectRatio="none" />
    </g>
  );
}

function Bulle({ p, pousse, calme }: Pick<ProprietesParcelle, 'p' | 'pousse' | 'calme'>): ReactElement | null {
  const geste = gesteAttendu(p);
  if (geste === null) {
    if (pousse === null) return null;
    return (
      <g transform="translate(290 50)" className="jardin-attente">
        <circle r="25" fill="#fff6e3" stroke={BRUN} strokeWidth="3" /><circle r="18" fill="none" stroke="#d8d2bd" strokeWidth="7" />
        <circle key={`${p.prochainStadeLe ?? ''}-${String(pousse.resteMs)}`} className={calme ? undefined : 'jardin-cadran'} r="18" fill="none" stroke="#4fae5c" strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray="100"
          transform="rotate(-90)" style={variables({ '--depart': String(100 - pousse.part * 100), '--reste': `${String(Math.round(pousse.resteMs))}ms` })} />
      </g>
    );
  }
  return (
    <g transform="translate(286 44) scale(0.92)"><g className="jardin-bulle">
      <path d="M-22 34L-34 58L-2 42Z" fill="#fff6e3" stroke={BRUN} strokeWidth="4" strokeLinejoin="round" /><circle r="44" fill={geste === 'recolter' ? '#ffd95e' : '#fff6e3'} stroke={BRUN} strokeWidth="4" /><path d="M-20 34L-30 52L-6 40Z" fill={geste === 'recolter' ? '#ffd95e' : '#fff6e3'} />
      <svg x="-32" y="-33" width="64" height="64" viewBox="0 0 100 100">{geste === 'arroser' ? <Goutte /> : <Outil code={geste} />}</svg>
    </g></g>
  );
}

const ECLATS = [[70, 70], [252, 116], [96, 24], [220, 36], [44, 126], [160, 6]] as const;
function Eclats({ une = false }: { readonly une?: boolean }): ReactElement {
  return <g fill="#ffd23f" stroke="#b57a00" strokeWidth="2" strokeLinejoin="round">{ECLATS.map(([x, y], i) => <g key={x} transform={`translate(${String(x)} ${String(y)})`}>
    <path className={une ? 'jardin-eclat jardin-eclat--une' : 'jardin-eclat'} style={{ animationDelay: `${String(i * (une ? 70 : 330))}ms` }} d="M0 -15L4 -4L15 0L4 4L0 15L-4 4L-15 0L-4 -4Z" /></g>)}</g>;
}

/** Le geste, rejoué en petit au-dessus de la parcelle, puis plus rien. */
function Effet({ effet }: { readonly effet: EffetParcelle }): ReactElement | null {
  if (effet.type === 'caresse') return null;
  return (
    <g key={effet.tour} className={`jardin-effet jardin-effet--${effet.type}`} pointerEvents="none">
      {effet.type === 'becher' ? <><g className="jardin-outil"><svg x="112" y="72" width="118" height="118"><Outil code="becher" /></svg></g>
        {[[120, -1], [142, -0.5], [186, 0.6], [206, 1]].map(([x = 0, sens = 0]) => <circle key={x} className="jardin-motte" cx={x} cy="186" r="8" fill="#7f5230" stroke="#5a3719" strokeWidth="2" style={variables({ '--sens': `${String(sens * 46)}px` })} />)}</> : null}
      {effet.type === 'planter' ? <><g className="jardin-outil"><svg x="150" y="22" width="104" height="104"><Outil code="planter" /></svg></g>
        {[136, 160, 180].map((x, i) => <ellipse key={x} className="jardin-chute" cx={x} cy="96" rx="7" ry="5" fill="#e3bd78" stroke={BRUN} strokeWidth="2" style={{ animationDelay: `${String(200 + i * 110)}ms` }} />)}</> : null}
      {effet.type === 'arroser' ? <><g className="jardin-outil"><svg x="8" y="10" width="124" height="124"><Outil code="arroser" /></svg></g>
        {[126, 146, 166, 186, 136, 156, 178].map((x, i) => <path key={x} className="jardin-chute" d={`M${String(x)} 84q-7 11 0 15q7 -4 0 -15Z`} fill="#48b2ec" stroke="#1c7fc0" strokeWidth="1.5" style={{ animationDelay: `${String(180 + i * 90)}ms` }} />)}</> : null}
      {effet.type === 'recolter' && effet.espece !== null ? <><g className="jardin-envol"><svg x="98" y="70" width="124" height="124"><Recolte espece={effet.espece} /></svg></g><Eclats une /></> : null}
      {effet.type === 'grandir' ? <Eclats une /> : null}
    </g>
  );
}

export function Parcelle({ p, effet, appel, pousse, calme, surToucher }: ProprietesParcelle): ReactElement {
  const mure = p.stade === 3 && p.terre === 'plantee';
  return (
    <button type="button" className="jardin-parcelle" aria-label={nomParcelle(p)} onClick={surToucher}
      data-parcelle={String(p.parcelle)} data-terre={p.terre} data-espece={p.espece ?? ''} data-stade={String(p.stade)}
      data-attend={gesteAttendu(p) ?? ''} data-appel={appel ? 'oui' : 'non'} data-effet={effet?.type ?? ''}>
      <svg viewBox="0 0 332 260" aria-hidden="true" focusable="false">
        {mure ? <g className="jardin-halo" fill="#fff7c2">
          {[1, 0.86, 0.72, 0.58].map((t) => <ellipse key={t} cx="160" cy="112" rx={158 * t} ry={122 * t} opacity="0.24" />)}</g> : null}
        <g key={p.terre} className="jardin-carre"><Carre p={p} /></g>
        {p.espece === null ? null : (
          <g transform="translate(160 190)">
            <g key={`${p.espece}-${String(p.stade)}-${effet?.type === 'caresse' ? String(effet.tour) : ''}`}
              className={effet?.type === 'grandir' ? 'jardin-pousse' : effet?.type === 'caresse' ? 'jardin-caresse' : undefined}>
              <g className={p.soif ? 'jardin-plante jardin-plante--soif' : 'jardin-plante'}><Plante espece={p.espece} stade={p.stade} /></g>
            </g>
          </g>
        )}
        {p.espece === null || mure ? null : <g><rect x="16" y="198" width="54" height="54" rx="10" fill="#fff6e3" stroke={BRUN} strokeWidth="3" /><svg x="20" y="202" width="46" height="46"><Recolte espece={p.espece} /></svg></g>}
        {mure && !calme ? <Eclats /> : null}
        <Bulle p={p} pousse={pousse} calme={calme} />
        {effet === null || calme ? null : <Effet effet={effet} />}
      </svg>
    </button>
  );
}
