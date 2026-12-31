import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import type { CodeRegion, EtatRegion } from '@pierre/partage';
import { etatAfficheRegion } from '@pierre/partage/monde';
import type { EtatAfficheRegion } from '@pierre/partage/monde';
import { urlAsset } from '../../api/client.js';
import { PortraitDeGobi } from '../../composants/Gobi.js';
import type { StadeAffiche } from '../../composants/Gobi.js';
import { eclatDeRegion } from '../eclats.js';
import { IMAGE_CABANE, IMAGE_LIVRE, IMAGE_MONDE_COULEURS, IMAGE_MONTGOLFIERE, IMAGE_PETIT_TOUR, IMAGE_PIERRE_BRISEE, imageBouton } from '../images-monde.js';
import type { MemoireCarte } from './memoire-carte.js';
import { CABANE_CARTE, CREUX_PIERRE, LIEUX_CARTE, LIVRE_CARTE, MONTGOLFIERE_CARTE, PETIT_TOUR_CARTE, PIERRE_CARTE, VALLEE_CARTE, etendueDeCouleur } from './modele.js';
import type { LieuCarte } from './modele.js';
import { PictoJouer } from './pictos.js';

const pourCent = (valeur: number, total: number): string => `${((valeur / total) * 100).toFixed(3)}%`;
const enStyle = (style: Readonly<Record<string, string>>): CSSProperties => style as CSSProperties;
/** Un rond se place par son centre ; la feuille de style l'empêche de sortir de l'écran. */
const ancre = ([x, y]: readonly [number, number]): CSSProperties =>
  enStyle({ '--x': pourCent(x, 1200), '--y': pourCent(y, 800) });
const CIBLE: CSSProperties = { minBlockSize: 'var(--cible-min)', minInlineSize: 'var(--cible-min)' };

/** Ce que dit un rond au lecteur d'écran, dans les mots de la carte. */
const ETAT_DIT: Readonly<Record<EtatAfficheRegion, string>> = { terminee: 'tout est réussi', ouverte: 'à jouer', voilee: 'bientôt' };

/** Un morceau du monde qui reprend ses couleurs : une fenêtre ovale sur le même dessin. */
function Tache({ lieu, part, depuis }: { readonly lieu: LieuCarte; readonly part: number; readonly depuis: number }): ReactElement {
  const [cx, cy, rx, ry] = lieu.tache;
  const cadre = useRef<HTMLDivElement>(null);
  const [montree, fixerMontree] = useState(depuis);
  useLayoutEffect(() => {
    // Lire la taille fige l'étendue de départ : la couleur part de là au lieu d'apparaître d'un coup.
    cadre.current?.getBoundingClientRect();
    fixerMontree(part);
  }, [part]);
  return <div
    ref={cadre}
    className="carte-monde__tache"
    data-revelation-region={String(lieu.code)}
    data-revelation-pourcentage={part.toFixed(2)}
    style={enStyle({
      '--p': String(etendueDeCouleur(montree)),
      left: pourCent(cx - rx, 1200), top: pourCent(cy - ry, 800), width: pourCent(2 * rx, 1200), height: pourCent(2 * ry, 800),
      backgroundSize: `${pourCent(1200, 2 * rx)} ${pourCent(800, 2 * ry)}`,
      backgroundPosition: `${pourCent(cx - rx, 1200 - 2 * rx)} ${pourCent(cy - ry, 800 - 2 * ry)}`
    })}
  />;
}

export interface ProprietesCarteMonde {
  /** Vide tant que le monde n'est pas arrivé : la carte est alors un dessin gris, sans rond. */
  readonly regions: readonly EtatRegion[];
  readonly memoire: MemoireCarte;
  readonly choisie: CodeRegion | null;
  readonly stadeGobi: StadeAffiche;
  /** L'Éclat que l'enfant n'a pas encore posé : la Pierre et le lieu l'attendent. */
  readonly eclatEnMain: CodeRegion | null;
  /** L'Éclat qui vient d'être posé : il vole de son lieu jusqu'à la Pierre. */
  readonly eclatPose: CodeRegion | null;
  readonly entiere: boolean;
  readonly surChoisir: (code: CodeRegion) => void;
  readonly surPierre: () => void;
  readonly surAllerMaths?: (() => void) | undefined;
  readonly surOuvrirLivre?: (() => void) | undefined;
  readonly surAllerCabane?: (() => void) | undefined;
  readonly surAllerMontgolfiere?: (() => void) | undefined;
  readonly surPetitTour?: (() => void) | undefined;
}

/** Un objet posé sur la carte, sans rond : on y va quand on veut, il ne compte pas pour la Pierre. */
function Objet({ code, nom, dit, image, ou, surAller }: { readonly code: string; readonly nom: string; readonly dit: string; readonly image: string; readonly ou: readonly [number, number]; readonly surAller: (() => void) | undefined }): ReactElement | null {
  return surAller === undefined ? null : <div className="carte-lieu carte-lieu--objet" data-destination={code} style={ancre(ou)}>
    <button type="button" className="carte-lieu__prise" style={CIBLE} data-vers={code} aria-label={dit} onClick={surAller}>
      <span className="carte-lieu__rond" style={{ backgroundImage: `url("${urlAsset(image)}")` }} />
      <span className="carte-lieu__nom">{nom}</span>
    </button>
  </div>;
}

export function CarteMonde({ regions, memoire, choisie, stadeGobi, eclatEnMain, eclatPose, entiere, surChoisir, surPierre, surAllerMaths, surOuvrirLivre, surAllerCabane, surAllerMontgolfiere, surPetitTour }: ProprietesCarteMonde): ReactElement {
  const parCode = new Map(regions.map((region) => [String(region.region), region]));
  const lieux = LIEUX_CARTE.flatMap((lieu) => {
    const region = parCode.get(String(lieu.code));
    return region === undefined ? [] : [{ lieu, region, etat: etatAfficheRegion(region) }];
  });
  const partDe = (region: EtatRegion): number =>
    region.region === eclatEnMain ? memoire.partsMontrees.get(String(region.region)) ?? 0 : region.pourcentageColorie;
  useEffect(() => {
    for (const { lieu, region } of lieux) memoire.partsMontrees.set(String(lieu.code), partDe(region));
  });
  const marche = lieux.find(({ lieu, etat }) => lieu.code === choisie && etat !== 'voilee')?.lieu;

  return <section className="carte-monde" data-scene-adaptative="carte" aria-label="Carte du monde">
    <div className="carte-monde__terre">
      <div data-decor="carte" aria-hidden="true" className="carte-monde__peinture" style={enStyle({ '--image-monde': `url("${urlAsset(IMAGE_MONDE_COULEURS)}")` })}>
        <div className="carte-monde__gris" data-carte-grisaille="totale" />
        {lieux.map(({ lieu, region }) => partDe(region) <= 0 ? null : <Tache key={String(lieu.code)} lieu={lieu} part={partDe(region)}
          depuis={memoire.partsMontrees.get(String(lieu.code)) ?? partDe(region)} />)}
        {/* Fendue tant qu'il manque un Éclat ; le monde tout en couleurs, où elle est entière, la recouvre à la fin. */}
        <div className="carte-monde__pierre" data-pierre-fendue={entiere && eclatEnMain === null ? 'non' : 'oui'} style={{ ...ancre(PIERRE_CARTE.centre), backgroundImage: `url("${urlAsset(IMAGE_PIERRE_BRISEE)}")` }} />
        {entiere && eclatEnMain === null ? <div className="carte-monde__tout" data-monde-en-couleurs="oui" /> : null}
      </div>
      <button type="button" className="carte-pierre" aria-label="La Pierre des Mots" data-pierre="carte"
        {...(entiere ? { 'data-conclusion-centrale': 'pierre' } : {})}
        style={{ ...CIBLE, ...ancre(PIERRE_CARTE.centre), inlineSize: pourCent(PIERRE_CARTE.taille[0], 1200), blockSize: pourCent(PIERRE_CARTE.taille[1], 800) }}
        onClick={surPierre}>
        {LIEUX_CARTE.map((lieu, rang) => {
          const [x, y] = CREUX_PIERRE[rang]!;
          const pose = parCode.get(String(lieu.code))?.eclatObtenuLe != null && lieu.code !== eclatEnMain;
          return <span key={String(lieu.code)} className="carte-pierre__creux" data-creux={String(lieu.code)} data-pose={pose ? 'oui' : 'non'} data-vole={lieu.code === eclatPose ? 'oui' : 'non'}
            style={enStyle({ left: pourCent(PIERRE_CARTE.taille[0] / 2 + x, PIERRE_CARTE.taille[0]), top: pourCent(PIERRE_CARTE.taille[1] / 2 + y, PIERRE_CARTE.taille[1]),
              '--dx': String((lieu.rond[0] - PIERRE_CARTE.centre[0]) / 1200), '--dy': String((lieu.rond[1] - PIERRE_CARTE.centre[1]) / 800) })}>
            {pose ? <img src={urlAsset(eclatDeRegion(String(lieu.code)).asset)} alt="" draggable={false} /> : null}
          </span>;
        })}
      </button>
      {lieux.map(({ lieu, etat }) => <div key={String(lieu.code)} className="carte-lieu" data-region={String(lieu.code)} data-region-etat={etat}
        data-choisi={lieu.code === choisie ? 'oui' : 'non'} data-ancre-raster={lieu.rond.join(',')} style={ancre(lieu.rond)}>
        <button type="button" className="carte-lieu__prise" style={CIBLE} aria-label={`${lieu.libelle}, ${ETAT_DIT[etat]}`} aria-pressed={lieu.code === choisie} onClick={() => surChoisir(lieu.code)}>
          <span className="carte-lieu__rond" {...(etat === 'terminee' ? {} : { style: { backgroundImage: `url("${urlAsset(etat === 'ouverte' ? lieu.bouton : imageBouton('bientot'))}")` } })}>
            {etat === 'terminee' ? <img src={urlAsset(eclatDeRegion(String(lieu.code)).asset)} alt="" draggable={false} /> : etat === 'ouverte' ? <PictoJouer sceau /> : null}
          </span>
          <span className="carte-lieu__nom">{lieu.libelle}{etat === 'voilee' ? <small data-region-bientot="oui">Bientôt</small> : null}</span>
        </button>
      </div>)}
      {surAllerMaths === undefined ? null : <div className="carte-lieu" data-destination="mathematiques" data-region-etat="ouverte" style={ancre(VALLEE_CARTE)}>
        <button type="button" className="carte-lieu__prise" style={CIBLE} data-depart="mathematiques" aria-label="Entrer dans la Vallée des Nombres" onClick={surAllerMaths}>
          <span className="carte-lieu__rond" style={{ backgroundImage: `url("${urlAsset(imageBouton('vallee'))}")` }} />
          <span className="carte-lieu__nom">La Vallée des Nombres</span>
        </button>
      </div>}
      <Objet code="livre" nom="Le livre" dit="Ouvrir le livre des histoires" image={IMAGE_LIVRE} ou={LIVRE_CARTE} surAller={surOuvrirLivre} />
      <Objet code="cabane" nom="La Cabane des mots" dit="Entrer dans la Cabane des mots" image={IMAGE_CABANE} ou={CABANE_CARTE} surAller={surAllerCabane} />
      <Objet code="montgolfiere" nom="La Montgolfière" dit="Monter dans la Montgolfière" image={IMAGE_MONTGOLFIERE} ou={MONTGOLFIERE_CARTE} surAller={surAllerMontgolfiere} />
      <Objet code="petit-tour" nom="Le petit tour" dit="Faire le petit tour de Gobi" image={IMAGE_PETIT_TOUR} ou={PETIT_TOUR_CARTE} surAller={surPetitTour} />
      {marche === undefined ? null : <span className="carte-marcheur" data-cote={marche.rond[0] < 300 ? 'droite' : 'gauche'} style={ancre(marche.rond)} aria-hidden="true"><PortraitDeGobi stade={stadeGobi} /></span>}
    </div>
  </section>;
}
