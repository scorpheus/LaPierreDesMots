import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { CodeRegion, EtatRegion } from '@pierre/partage';
import { etatAfficheRegion } from '@pierre/partage/monde';
import { urlAsset } from '../../api/client.js';
import { CarteRasterProgression } from '../CarteRasterProgression.js';
import { CheminEncre } from '../CheminEncre.js';
import { Parchemin } from '../Parchemin.js';
import { CORPS_NOM, CartoucheRegion, LARGEUR_CARTOUCHE } from './CartoucheRegion.js';
import {
  ANCRES_CARTE,
  ANCRE_CONCLUSION,
  RASTER_CARTE,
  nombreReussis
} from './modele.js';

const RAYON_PRISE = 50;
const RAYON_SCEAU = 34;
const ANCRE_MATHS_Y = 96;

export interface ProprietesCarteMonde {
  readonly regions: readonly EtatRegion[];
  /** Les exercices réussis par ce profil : c'est eux que le cartouche compte (T59). */
  readonly noeudsAcquis: ReadonlySet<string>;
  readonly decorSvg?: string;
  readonly animationsDesactivees: boolean;
  readonly conclusionAccessible: boolean;
  readonly surChoisirRegion: (code: CodeRegion) => void;
  readonly surChoisirConclusion: () => void;
  readonly surAllerMaths?: (() => void) | undefined;
}

/** T68 : le rond jaune où l'on joue. Un triangle, et une onde qui appelle le doigt. */
function SceauJouer({ x, y, calme }: { readonly x: number; readonly y: number; readonly calme: boolean }): ReactElement {
  return <>
    {calme ? null : <circle className="carte-sceau-onde" cx={x} cy={y} r={RAYON_SCEAU + 8} fill="none" stroke="var(--soleil)" strokeWidth={8} />}
    <path data-sceau-jouer d="M-10,-16 L17,0 L-10,16 Z" transform={`translate(${String(x)} ${String(y)})`} fill="var(--trait)" stroke="var(--trait)" strokeWidth={5} strokeLinejoin="round" />
  </>;
}

export function CarteMonde({
  regions,
  noeudsAcquis,
  decorSvg,
  animationsDesactivees,
  conclusionAccessible,
  surChoisirRegion,
  surChoisirConclusion,
  surAllerMaths
}: ProprietesCarteMonde): ReactElement {
  const support = useRef<HTMLDivElement>(null);
  const [rayonPrise, fixerRayonPrise] = useState(RAYON_PRISE);
  const [rasterIndisponible, fixerRasterIndisponible] = useState(false);
  const parCode = new Map(regions.map((region) => [String(region.region), region]));

  useLayoutEffect(() => {
    const svg = support.current?.querySelector('svg');
    if (svg === undefined || svg === null) return undefined;
    const mesurer = (): void => {
      const matrice = svg.getScreenCTM();
      const echelle = matrice === null ? 0 : Math.hypot(matrice.a, matrice.b);
      if (echelle > 0) fixerRayonPrise(Math.max(RAYON_PRISE, 33 / echelle));
    };
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(svg);
    return () => observateur.disconnect();
  }, []);

  return (
    <div ref={support} className="carte-monde__parchemin" data-scene-adaptative="carte">
      <Parchemin fond={rasterIndisponible ? (
          decorSvg === undefined ? (
            <text x="600" y="400" textAnchor="middle" fontSize="36" fill="var(--trait)">On déplie la carte…</text>
          ) : (
            <g data-decor="carte" data-format-decor="svg-repli" aria-hidden="true" dangerouslySetInnerHTML={{ __html: decorSvg }} />
          )
        ) : (
          <CarteRasterProgression
            source={urlAsset(RASTER_CARTE)}
            avancements={ANCRES_CARTE.map(([region, x, y]) => ({
              region,
              ancre: [x, y] as const,
              pourcentageColorie: parCode.get(String(region))?.pourcentageColorie ?? 0
            }))}
            conclusionActive={conclusionAccessible}
            surErreur={() => fixerRasterIndisponible(true)}
          />
        )}>
        {decorSvg === undefined ? null : <defs data-definitions-decor="carte" aria-hidden="true" dangerouslySetInnerHTML={{ __html: decorSvg }} />}
        <CheminEncre
          etapes={ANCRES_CARTE.map(([, x, y]) => [x, y] as const)}
          parts={ANCRES_CARTE.slice(0, -1).map(([code]) => parCode.get(String(code))?.pourcentageColorie ?? 0)}
          animationsDesactivees={animationsDesactivees}
        />
        {ANCRES_CARTE.map(([code, x, y, libelle]) => {
          const region = parCode.get(String(code));
          const etat = region === undefined ? 'voilee' : etatAfficheRegion(region);
          const colorie = region?.pourcentageColorie ?? 0;
          const total = region?.noeuds.length ?? 0;
          const franchis = region === undefined ? 0 : nombreReussis(region, noeudsAcquis);
          return (
            <g key={String(code)} data-region={String(code)} data-region-etat={etat} data-ancre-raster={`${String(x)},${String(y)}`}>
              <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
                <circle cx={x} cy={y} r={RAYON_SCEAU + (etat === 'terminee' ? 9 : 0)} fill={etat === 'ouverte' ? 'var(--soleil)' : etat === 'voilee' ? 'var(--grisaille)' : 'var(--parchemin)'} fillOpacity={etat === 'terminee' ? 0.78 : 1} stroke={etat === 'terminee' ? 'var(--soleil)' : 'var(--trait)'} strokeWidth={etat === 'ouverte' ? 6 : 4} strokeDasharray={etat === 'voilee' ? '10 9' : undefined} />
                {etat === 'voilee' ? [-13, 0, 13].map((dx) => <circle key={dx} cx={x + dx} cy={y} r={4} fill="var(--trait)" />) : null}
                {etat === 'terminee' ? <path d="M0,-20 L6,-6 L20,-5 L9,4 L13,18 L0,10 L-13,18 L-9,4 L-20,-5 L-6,-6 Z" transform={`translate(${String(x)} ${String(y)})`} fill="var(--soleil)" stroke="var(--trait)" strokeWidth={4} /> : null}
                {etat === 'ouverte' ? <circle data-jauge-restant={(1 - colorie).toFixed(2)} cx={x} cy={y} r={RAYON_SCEAU + 6} pathLength={1} fill="none" stroke="var(--parchemin)" strokeWidth={7} strokeLinecap="round" strokeDasharray={`${String(Math.max(0, 1 - colorie))} 1`} transform={`rotate(-90 ${String(x)} ${String(y)})`} /> : null}
                {etat === 'ouverte' ? <SceauJouer x={x} y={y} calme={animationsDesactivees} /> : null}
                <CartoucheRegion code={String(code)} x={x} y={y} libelle={libelle} franchis={franchis} total={total} terminee={etat === 'terminee'} fermee={etat === 'voilee'} />
              </g>
              <circle
                cx={Math.max(rayonPrise, Math.min(x, 1200 - rayonPrise))}
                cy={Math.max(rayonPrise, Math.min(y, 800 - rayonPrise))}
                r={rayonPrise}
                fill="var(--parchemin)"
                fillOpacity={0}
                role="button"
                tabIndex={0}
                aria-label={`${libelle} — ${etat}`}
                style={{ cursor: 'pointer', pointerEvents: 'all' }}
                onClick={() => surChoisirRegion(code)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') surChoisirRegion(code); }}
              />
            </g>
          );
        })}
        {conclusionAccessible ? (
          <g data-conclusion-centrale-groupe="pierre">
            <circle cx={ANCRE_CONCLUSION[0]} cy={ANCRE_CONCLUSION[1]} r={RAYON_SCEAU + 11} fill="var(--parchemin)" stroke="var(--soleil)" strokeWidth={7} />
            <circle data-conclusion-centrale="pierre" data-ancre-raster="600,470" cx={ANCRE_CONCLUSION[0]} cy={ANCRE_CONCLUSION[1]} r={rayonPrise} fill="var(--parchemin)" fillOpacity={0} role="button" tabIndex={0} aria-label="La Pierre des Mots est entière" style={{ cursor: 'pointer' }} onClick={surChoisirConclusion} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') surChoisirConclusion(); }} />
          </g>
        ) : null}
        {surAllerMaths === undefined ? null : <g data-destination="mathematiques">
          <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
            {/* Même gabarit que les cartouches des régions (18 déc. 2026) : même corps, même trait. */}
            <circle cx={600} cy={ANCRE_MATHS_Y} r={RAYON_SCEAU} fill="var(--soleil)" stroke="var(--trait)" strokeWidth={6} />
            <SceauJouer x={600} y={ANCRE_MATHS_Y} calme={animationsDesactivees} />
            <rect x={482} y={140} width={LARGEUR_CARTOUCHE} height={96} rx={14} fill="var(--parchemin)" stroke="var(--trait)" strokeWidth={3} />
            <text x={600} y={180} textAnchor="middle" fontSize={CORPS_NOM} fill="var(--trait)">La Vallée</text>
            <text x={600} y={214} textAnchor="middle" fontSize={CORPS_NOM} fill="var(--trait)">des Nombres</text>
          </g>
          <rect x={438} y={ANCRE_MATHS_Y - RAYON_SCEAU - 10} width={324} height={Math.max(248 - ANCRE_MATHS_Y + RAYON_SCEAU, rayonPrise * 2)} rx={22}
            fill="transparent" role="button" tabIndex={0} aria-label="Entrer dans la Vallée des Nombres" style={{ cursor: 'pointer' }}
            onClick={surAllerMaths} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); surAllerMaths(); } }} />
        </g>}
      </Parchemin>
    </div>
  );
}
