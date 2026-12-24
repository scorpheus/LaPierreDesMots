/**
 * LA TABLE DE MONTAGE — T88. Les cartes se posent dans les cases DESSINÉES du décor (`lieux.ts`), en
 * touchant la carte (première case vide) ou en la tirant sur la case voulue. Toucher une image posée la
 * reprend. Rien n'est jugé ici : c'est le film qui le dira.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { urlAsset } from '../../api/client.js';
import { useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { LieuDuJeu, Place } from '../../scene-jeu/LieuDuJeu.js';
import { CibleDeDepot } from '../commun/glisser.js';
import { composerLignes, largeurMinimale, largeurSousPlafond, largeursDesColonnes, placerLeDecor } from './disposition-des-phrases.js';
import type { DispositionChrono, PlaceDuDecor } from './disposition-des-phrases.js';
import type { Film } from './film.js';
import { lieuDuFilm } from './lieux.js';

/** Sous cette hauteur de dessin, les cases ne se touchent plus : la scène défile (le filet du socle). */
const DESSIN_MIN = 200;
/** Les petits écrans du socle (`socle.css`) : la page y défile, la scène prend la hauteur qu'il lui faut. */
const PETIT_ECRAN = '(max-width: 600px), (max-height: 500px)';

/** La seule zone d'accueil du glisser : le film. La case est celle qui se trouve sous le doigt. */
export const FILM = 'film';

/** Le rang de la case sous ce point de l'écran, ou `undefined` : la première vide fera l'affaire. */
export function caseSousLeDoigt([x, y]: readonly [number, number]): number | undefined {
  const dessous = document.elementsFromPoint?.(x, y).find((e) => e.matches('button.chrono-case'));
  return dessous === undefined ? undefined : Number(dessous.getAttribute('data-fente')) - 1;
}

/** À quelle distance du haut de la page commence cet élément, défilement compris. */
function hautDansLaPage(element: HTMLElement): number {
  let haut = element.getBoundingClientRect().top + globalThis.scrollY;
  for (let parent = element.parentElement; parent !== null && parent !== document.body; parent = parent.parentElement) haut += parent.scrollTop;
  return haut;
}

interface Tenue extends PlaceDuDecor {
  readonly disposition: DispositionChrono;
  /** La hauteur de la réserve, cartes toutes présentes : elle ne change plus ensuite. */
  readonly reserve: number;
  readonly filet: boolean;
}

/** Une façon de ranger les cartes, posée sur le DOM le temps de la mesurer. */
interface Essai {
  readonly disposition: DispositionChrono;
  readonly textes: readonly number[];
  readonly colonnes: string;
  /** La carte seule sur son rang, quand les deux autres sont côte à côte. */
  readonly seule: number | undefined;
  /** Les cartes qui portent leur image au-dessus de la phrase. */
  readonly hautes: readonly number[];
}

export function TableDeMontage({ habillage, decor, film, debut, image, legendes, idAidee, lanceAidee, secousse, animationsDesactivees, surReprendre, surLancer, cartes, dessus }: {
  readonly habillage: string;
  /** L'illustration, déjà réglée par le moteur. */
  readonly decor: ReactNode;
  readonly film: Film;
  /** Les images déjà projetées : elles restent dans leur case. */
  readonly debut: number;
  readonly image: (id: string) => { readonly libelle: string; readonly asset: string | null } | undefined;
  readonly legendes: readonly string[];
  readonly idAidee: string | null;
  readonly lanceAidee: boolean;
  readonly secousse: number;
  readonly animationsDesactivees: boolean;
  readonly surReprendre: (id: string) => void;
  readonly surLancer: () => void;
  readonly cartes: ReactNode;
  readonly dessus: ReactNode;
}): ReactElement {
  const lieu = useMemo(() => lieuDuFilm(habillage, film.length), [habillage, film.length]);
  const complet = !film.includes(null);
  const prochaine = film.indexOf(null);
  /** Les cartes encore à ranger. */
  const reste = film.filter((id) => id === null).length;

  // --- la place : le plus grand dessin possible, sans couper une phrase ----------------------
  // Elle se calcule avec TOUTES les cartes, même parties : le dessin est grand dès le départ, et rien ne
  // bouge quand une carte se pose, revient, ou laisse sa place au bouton du film.
  const scene = useRef<HTMLDivElement | null>(null);
  const reserve = useRef<HTMLDivElement | null>(null);
  const etalon = useRef<HTMLSpanElement | null>(null);
  const temoin = useRef<HTMLSpanElement | null>(null);
  const etalonImage = useRef<HTMLSpanElement | null>(null);
  const reglages = useReglagesLecture();
  const [taille, fixerTaille] = useState('');
  const [tenue, fixerTenue] = useState<Tenue>({ disposition: 'colonnes', reserve: 0, filet: false, hauteur: 0, fenetre: 0, decalage: 0 });
  const empreinte = legendes.join('\n');

  // La scène change de taille, ou la police arrive (le témoin s'élargit) : on remesure.
  useEffect(() => {
    if (scene.current === null || temoin.current === null || typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(() => {
      const s = scene.current; const t = temoin.current;
      if (s !== null && t !== null) fixerTaille([s.clientWidth, s.clientHeight, t.getBoundingClientRect().width, innerHeight, hautDansLaPage(s)].map(Math.round).join('x'));
    });
    for (const suivi of [scene.current, temoin.current, document.body]) observateur.observe(suivi);
    return () => { observateur.disconnect(); };
  }, []);

  useLayoutEffect(() => {
    const [s, r, e, i] = [scene.current, reserve.current, etalon.current, etalonImage.current];
    if (s === null || r === null || e === null || i === null || s.clientWidth === 0) return;
    const portes = [...r.querySelectorAll<HTMLElement>('.chrono-porte-vignette')];
    const boutons = portes.map((porte) => porte.querySelector<HTMLElement>('.chrono-vignette'));
    const premier = boutons[0];
    if (premier == null) return;
    const phrases = boutons.map((b) => b?.textContent ?? '');
    const connues = new Map<string, number>();
    const mesurer = (texte: string): number => {
      const connue = connues.get(texte);
      if (connue !== undefined) return connue;
      e.textContent = texte;
      const largeur = e.getBoundingClientRect().width;
      connues.set(texte, largeur);
      return largeur;
    };

    // Les cartes parties reviennent le temps de la mesure, avant la peinture.
    const parties = boutons.filter((b) => b?.hidden === true);
    for (const b of parties) b!.hidden = false;
    r.style.blockSize = 'auto';
    for (const porte of portes) porte.style.minBlockSize = '';

    const px = (style: CSSStyleDeclaration, cles: readonly ('paddingLeft' | 'paddingRight' | 'borderLeftWidth' | 'borderRightWidth')[]): number =>
      cles.reduce((somme, cle) => somme + (Number.parseFloat(style[cle]) || 0), 0);
    const bords = px(getComputedStyle(premier), ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']);
    const styleReserve = getComputedStyle(r);
    const plateau = r.clientWidth - px(styleReserve, ['paddingLeft', 'paddingRight']);
    const ecart = Number.parseFloat(styleReserve.columnGap) || 0;
    const imageLarge = i.getBoundingClientRect().width;
    const imageCarree = imageLarge - (Number.parseFloat(getComputedStyle(i).height) || 0) / 3;

    const petit = globalThis.matchMedia?.(PETIT_ECRAN).matches ?? false;
    // Sur un petit écran la page défile : le dessin et les cartes partagent quand même un seul écran.
    const haute = petit ? innerHeight - hautDansLaPage(s) : s.clientHeight;
    const poser = ({ disposition, textes, colonnes, seule, hautes }: Essai): void => {
      s.setAttribute('data-disposition-chrono', disposition);
      r.style.gridTemplateColumns = colonnes;
      for (const [rang, porte] of portes.entries()) {
        porte.style.setProperty('--chrono-texte', `${String(textes[rang] ?? 0)}px`);
        porte.style.gridColumn = rang === seule ? '1 / -1' : '';
        porte.setAttribute('data-haute', hautes.includes(rang) ? 'oui' : 'non');
        porte.setAttribute('data-seule', rang === seule ? 'oui' : 'non');
        porte.style.order = rang === seule ? '1' : '';
      }
    };

    const essais: { readonly essai: Essai; readonly tenue: Tenue }[] = [];
    const essayer = (disposition: DispositionChrono, textes: readonly (number | null)[] | null, colonnes = 'minmax(0, 1fr)', seule?: number, hautes: readonly number[] = []): void => {
      if (textes === null || textes.some((t) => t === null)) return;
      const essai: Essai = { disposition, textes: textes.map((t) => t ?? 0), colonnes, seule, hautes };
      poser(essai);
      const hauteurReserve = Math.ceil(r.getBoundingClientRect().height);
      const plafond = petit ? innerHeight * 0.85 : Number.POSITIVE_INFINITY;
      const part = (lieu.utile[1] - lieu.utile[0]) / 100;
      const place = placerLeDecor({
        largeur: s.clientWidth, utile: lieu.utile, plafond,
        libre: Math.max(haute - hauteurReserve, part * (petit ? Math.min(s.clientWidth / 1.5, plafond) : DESSIN_MIN)),
      });
      essais.push({ essai, tenue: { disposition, reserve: hauteurReserve, ...place, filet: !petit && hauteurReserve + place.fenetre > s.clientHeight + 1 } });
    };
    const enPixels = (largeurs: readonly number[] | null, plus: number): string | undefined => largeurs?.map((l) => `${String(l + plus)}px`).join(' ');
    const cote = (nombre: number, plus: number): number => plateau - ecart * (nombre - 1) - plus * nombre;

    const enColonnes = largeursDesColonnes(phrases, cote(phrases.length, bords), mesurer);
    essayer('colonnes', enColonnes, enPixels(enColonnes, bords));
    for (const [pile, imageACote] of [['pile', imageLarge], ['pile-serree', imageCarree]] as const) {
      const seules = phrases.map((p) => largeurSousPlafond(p, plateau - bords - imageACote, mesurer));
      essayer(pile, seules);
      // Trois cartes sur deux rangs : deux côte à côte, la troisième dessous, à choisir parmi les trois.
      if (phrases.length === 3) for (const seule of [2, 1, 0]) {
        const duo = largeursDesColonnes(phrases.filter((_, rang) => rang !== seule), cote(2, bords + imageACote), mesurer);
        // Seule, elle a tout le rang pour le moins de lignes possible, puis se resserre sur son texte.
        const phrase = phrases[seule] ?? '';
        const surSonRang = seules[seule];
        const moitie = surSonRang == null ? null : Math.min(surSonRang, largeurMinimale(phrase, mesurer, composerLignes(phrase, surSonRang, mesurer).length));
        essayer(pile, duo === null ? null : phrases.map((_, rang) => (rang === seule ? moitie : duo[rang > seule ? rang - 1 : rang]!)), enPixels(duo, bords + imageACote), seule);
      }
    }
    if (essais.length === 0) {
      // Trop étroit : seule la carte dont la phrase ne tient pas à côté de son image la porte au-dessus.
      const serrees = phrases.map((p) => largeurSousPlafond(p, plateau - bords - imageCarree, mesurer));
      essayer('pile-serree', phrases.map((p, rang) => serrees[rang] ?? largeurSousPlafond(p, plateau - bords, mesurer) ?? plateau - bords),
        undefined, undefined, serrees.flatMap((l, rang) => (l === null ? [rang] : [])));
    }

    // Le plus grand dessin l'emporte ; à égalité, les cartes les plus basses.
    const meilleur = essais.reduce((a, b) => (b.tenue.hauteur > a.tenue.hauteur
      || (b.tenue.hauteur === a.tenue.hauteur && b.tenue.reserve < a.tenue.reserve) ? b : a));
    poser(meilleur.essai);
    const hauteurs = portes.map((porte) => porte.getBoundingClientRect().height);
    for (const [rang, porte] of portes.entries()) porte.style.minBlockSize = `${String(hauteurs[rang] ?? 0)}px`;
    for (const b of parties) b!.hidden = true;
    r.style.blockSize = `${String(meilleur.tenue.reserve)}px`;
    e.textContent = '';
    fixerTenue((avant) => (JSON.stringify(avant) === JSON.stringify(meilleur.tenue) ? avant : meilleur.tenue));
  }, [taille, empreinte, lieu, reglages]);

  return (
    <div
      ref={scene}
      className="chrono-scene"
      data-recit="images"
      data-disposition-chrono={tenue.disposition}
      data-filet-defilement={tenue.filet ? 'oui' : 'non'}
      style={{
        '--chrono-dessin': tenue.hauteur === 0 ? undefined : `${String(tenue.hauteur)}px`,
        '--chrono-fenetre': tenue.fenetre === 0 ? undefined : `${String(tenue.fenetre)}px`,
        '--chrono-decalage': `${String(-tenue.decalage)}px`,
      } as CSSProperties}
    >
      <CibleDeDepot id={FILM}>{(accueil) => (
        <div ref={accueil.brancher} className="chrono-montage" data-plateau="histoire" data-fentes="histoire"
          data-restantes={String(reste)} data-survolee={accueil.survolee ? 'oui' : 'non'}>
          <div className="chrono-dessin">
            {decor}
            <LieuDuJeu secousse={secousse} animationsDesactivees={animationsDesactivees}>
              {lieu.cases.slice(0, film.length).map((c, rang) => {
                const id = film[rang] ?? null;
                const posee = id === null ? undefined : image(id);
                return (
                  <Place key={rang} point={c.point} largeur={c.largeur}>
                    <button
                      type="button"
                      className={`chrono-case${id !== null && id === idAidee ? ' aide-cible' : ''}`}
                      data-fente={String(rang + 1)}
                      data-forme={lieu.forme}
                      data-placee={id === null ? 'non' : 'oui'}
                      data-prochaine={rang === prochaine ? 'oui' : 'non'}
                      disabled={id === null || rang < debut}
                      aria-label={posee === undefined ? `Case ${String(rang + 1)}` : `${rang < debut ? '' : 'Reprendre : '}${posee.libelle}`}
                      style={{ blockSize: `${String(c.hauteur)}cqb` }}
                      onClick={() => { if (id !== null) surReprendre(id); }}
                    >
                      {posee === undefined ? <span aria-hidden="true">{rang + 1}</span>
                        : posee.asset === null ? <span className="chrono-case__phrase"><TexteColore texte={posee.libelle} /></span>
                          : <img key={id} className="lieu-nait" src={urlAsset(posee.asset)} alt="" aria-hidden="true" draggable={false} />}
                    </button>
                  </Place>
                );
              })}
              {lieu.fin === undefined ? null : (
                <Place point={lieu.fin.point} largeur={lieu.fin.largeur}>
                  <span className="chrono-case chrono-case--fin" data-finie={debut === film.length ? 'oui' : 'non'} data-forme={lieu.forme} aria-hidden="true"
                    style={{ blockSize: `${String(lieu.fin.hauteur)}cqb` }}>Fin</span>
                </Place>
              )}
            </LieuDuJeu>
          </div>
        </div>
      )}</CibleDeDepot>

      <div ref={reserve} className="chrono-vignettes" data-plateau="vignettes">
        <span className="chrono-etalons" aria-hidden="true">
          <span ref={temoin} className="chrono-etalon">Une phrase de l’histoire</span>
          <span ref={etalon} className="chrono-etalon" />
          <span ref={etalonImage} className="chrono-etalon-image" />
        </span>
        {cartes}
        {complet && debut < film.length ? (
          <button type="button" className={`cible chrono-lance${lanceAidee ? ' aide-cible' : ''}`} data-action="lance-film" onClick={surLancer}>
            Lance le film ▶
          </button>
        ) : null}
      </div>
      {dessus}
    </div>
  );
}
