import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { CodeRegion, EtatRegion } from '@pierre/partage';
import { etatAfficheRegion } from '@pierre/partage/monde';
import { urlAsset } from '../../api/client.js';
import { CarteRasterProgression } from '../CarteRasterProgression.js';
import { CheminEncre } from '../CheminEncre.js';
import { Parchemin } from '../Parchemin.js';
import {
  ANCRES_CARTE,
  ANCRE_CONCLUSION,
  RASTER_CARTE
} from './modele.js';

const RAYON_PRISE = 50;
const RAYON_SCEAU = 34;

/*
 * Le cartouche d'une région — refait le 18 déc. 2026 à la demande du parent : « le texte n'est
 * pas à la bonne taille, par exemple "le marais jumeau", et on ne voit pas la progression, on voit
 * à peine les chiffres ». Un seul gabarit pour toutes les régions : même corps de texte, les noms
 * longs sur deux lignes, et la progression DANS le cartouche (barre + « 8 / 14 » en gras) au lieu
 * d'un chiffre gris flottant au-dessus du sceau. Le cartouche se pose sous le sceau, ou ailleurs
 * quand le dessous est pris (voir PLACEMENT_CARTOUCHE).
 */
const CORPS_NOM = 30;
const CORPS_AVANCEMENT = 27;
const LARGEUR_CARTOUCHE = 236;
const ECART_SCEAU = 48;
const LIGNES_NOM: Readonly<Record<string, readonly string[]>> = {
  'La Cité des Histoires': ['La Cité', 'des Histoires'],
  'Le Marais Jumeau': ['Le Marais', 'Jumeau'],
  'La Forêt Muette': ['La Forêt', 'Muette']
};
/*
 * Placement mesuré (test « sans chevauchement » de parcours-carte-cartouches) : sous le sceau par
 * défaut ; la Cité au-dessus (dessous, elle couvrait le Volcan) ; la Clairière à gauche (à droite,
 * elle touchait les Galeries) ; le Marais à gauche, abaissé, entre la Forêt et les Galeries.
 */
const PLACEMENT_CARTOUCHE: Readonly<Partial<Record<string, { readonly cote: 'dessus' | 'gauche'; readonly decalage?: number }>>> = {
  'cite-des-histoires': { cote: 'dessus' },
  clairiere: { cote: 'gauche' },
  'marais-jumeau': { cote: 'gauche', decalage: 32 }
};

interface ProprietesCartouche {
  readonly code: string;
  readonly x: number;
  readonly y: number;
  readonly libelle: string;
  readonly franchis: number;
  readonly total: number;
  readonly terminee: boolean;
}

function CartoucheRegion({ code, x, y, libelle, franchis, total, terminee }: ProprietesCartouche): ReactElement {
  const lignes = LIGNES_NOM[libelle] ?? [libelle];
  const hauteurNom = lignes.length * (CORPS_NOM + 4);
  const hauteur = 14 + hauteurNom + (total > 0 ? CORPS_AVANCEMENT + 18 : 0) + 4;
  const placement = PLACEMENT_CARTOUCHE[code];
  const gauche = placement?.cote === 'gauche' ? x - ECART_SCEAU - LARGEUR_CARTOUCHE : x - LARGEUR_CARTOUCHE / 2;
  const haut = placement === undefined ? y + ECART_SCEAU
    : placement.cote === 'dessus' ? y - ECART_SCEAU - hauteur
    : y - hauteur / 2 + (placement.decalage ?? 0);
  const centre = gauche + LARGEUR_CARTOUCHE / 2;
  const part = total > 0 ? Math.min(1, franchis / total) : 0;
  const yBarre = haut + 14 + hauteurNom + 8;
  const largeurBarre = 96;
  return (
    <g data-cartouche-region={code}>
      <rect data-cadre-cartouche x={gauche} y={haut} width={LARGEUR_CARTOUCHE} height={hauteur} rx={14} fill="var(--parchemin)"
        stroke={terminee ? 'var(--soleil)' : 'var(--trait)'} strokeWidth={terminee ? 5 : 3} />
      <text x={centre} y={haut + 14 + CORPS_NOM - 4} textAnchor="middle" fontSize={CORPS_NOM} fill="var(--trait)" data-nom-region={libelle}>
        {lignes.map((ligne, index) => <tspan key={ligne} x={centre} dy={index === 0 ? 0 : CORPS_NOM + 4}>{ligne}</tspan>)}
      </text>
      {total > 0 ? (
        <g data-avancement-region={`${String(franchis)}/${String(total)}`}>
          <rect x={centre - 104} y={yBarre + 6} width={largeurBarre} height={16} rx={8} fill="var(--grisaille)" fillOpacity={0.35} stroke="var(--trait)" strokeWidth={2} />
          {part > 0 ? <rect x={centre - 104} y={yBarre + 6} width={Math.max(16, largeurBarre * part)} height={16} rx={8} fill="var(--soleil)" stroke="var(--trait)" strokeWidth={2} /> : null}
          <text x={centre + 52} y={yBarre + CORPS_AVANCEMENT - 4} textAnchor="middle" fontSize={CORPS_AVANCEMENT} fontWeight={700} fill="var(--trait)">
            {franchis} / {total}
          </text>
        </g>
      ) : null}
    </g>
  );
}

export interface ProprietesCarteMonde {
  readonly regions: readonly EtatRegion[];
  readonly decorSvg?: string;
  readonly animationsDesactivees: boolean;
  readonly conclusionAccessible: boolean;
  readonly surChoisirRegion: (code: CodeRegion) => void;
  readonly surChoisirConclusion: () => void;
  readonly surAllerMaths?: (() => void) | undefined;
}

export function CarteMonde({
  regions,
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
          const franchis = Math.round(colorie * total);
          return (
            <g key={String(code)} data-region={String(code)} data-region-etat={etat} data-ancre-raster={`${String(x)},${String(y)}`}>
              <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
                <circle cx={x} cy={y} r={RAYON_SCEAU + (etat === 'terminee' ? 9 : 0)} fill="var(--parchemin)" fillOpacity={etat === 'voilee' ? 0 : 0.78} stroke={etat === 'terminee' ? 'var(--soleil)' : 'var(--trait)'} strokeWidth={etat === 'ouverte' ? 8 : 4} strokeDasharray={etat === 'voilee' ? '10 9' : undefined} />
                {etat === 'terminee' ? <path d="M0,-20 L6,-6 L20,-5 L9,4 L13,18 L0,10 L-13,18 L-9,4 L-20,-5 L-6,-6 Z" transform={`translate(${String(x)} ${String(y)})`} fill="var(--soleil)" stroke="var(--trait)" strokeWidth={4} /> : null}
                {etat === 'ouverte' ? <circle data-jauge-restant={(1 - colorie).toFixed(2)} cx={x} cy={y} r={RAYON_SCEAU + 6} pathLength={1} fill="none" stroke="var(--grisaille)" strokeWidth={7} strokeLinecap="round" strokeDasharray={`${String(Math.max(0, 1 - colorie))} 1`} transform={`rotate(-90 ${String(x)} ${String(y)})`} /> : null}
                <CartoucheRegion code={String(code)} x={x} y={y} libelle={libelle} franchis={franchis} total={total} terminee={etat === 'terminee'} />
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
            <rect x={482} y={140} width={LARGEUR_CARTOUCHE} height={96} rx={14} fill="var(--parchemin)" stroke="var(--trait)" strokeWidth={3} />
            <text x={600} y={180} textAnchor="middle" fontSize={CORPS_NOM} fill="var(--trait)">La Vallée</text>
            <text x={600} y={214} textAnchor="middle" fontSize={CORPS_NOM} fill="var(--trait)">des Nombres</text>
          </g>
          <rect x={438} y={Math.max(0, 188 - rayonPrise)} width={324} height={Math.max(112, rayonPrise * 2)} rx={22}
            fill="transparent" role="button" tabIndex={0} aria-label="Entrer dans la Vallée des Nombres" style={{ cursor: 'pointer' }}
            onClick={surAllerMaths} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); surAllerMaths(); } }} />
        </g>}
      </Parchemin>
    </div>
  );
}
