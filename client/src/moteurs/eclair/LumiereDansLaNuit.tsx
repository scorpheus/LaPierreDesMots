/**
 * LA NUIT ET LA LUMIÈRE — T88, le jeu `lampe` de la maquette acceptée le 24 décembre 2026.
 *
 * La nuit couvre le dessin ; un rond de lumière suit le doigt ou la souris. Le mot le plus proche du rond est
 * « éclairé » : un premier toucher l'éclaire, un toucher sur le mot éclairé le choisit. La souris éclaire en
 * passant, donc un clic suffit ; au clavier, le mot qui reçoit le focus s'éclaire, Entrée le choisit.
 * Aucune durée : l'enfant lit à son rythme. Ce composant ne connaît ni la question ni la réponse.
 */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactElement, ReactNode } from 'react';
import { urlAsset } from '../../api/client.js';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { Place } from '../../scene-jeu/LieuDuJeu.js';
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';
import type { DispositionDuNoir, SourceDeLumiere } from './lieux.js';

/** Le mot est éclairé quand son milieu est à moins de cette distance de la lumière (pour cent de la largeur). */
const PORTEE = 15;
/** Combien de temps l'éclair du nuage reste dessiné. La lumière, elle, reste. */
const DUREE_ECLAIR_MS = 420;

/** Distance entre deux points de la nuit, en pour cent de sa largeur. `ratio` : sa largeur sur sa hauteur. */
const distance = (a: PointDuLieu, b: PointDuLieu, ratio: number): number => Math.hypot(a[0] - b[0], (a[1] - b[1]) / ratio);

export interface MotDansLeNoir {
  readonly id: string;
  readonly contenu: ReactNode;
  readonly couleur?: string | undefined;
}

export function LumiereDansLaNuit({
  mots, disposition, ratio = 1.5, source, jour, trouve, refuse, fautif, montre, animationsDesactivees, surGeste, surEclairage, surChoix,
}: {
  readonly mots: readonly MotDansLeNoir[];
  readonly disposition: DispositionDuNoir;
  /** La largeur de la nuit sur sa hauteur : 3:2 comme l'illustration, sauf sur petit écran. */
  readonly ratio?: number;
  readonly source: SourceDeLumiere;
  /** Le mot est trouvé : la nuit se lève, plus rien ne se touche. */
  readonly jour: boolean;
  readonly trouve: string | null;
  readonly refuse: string | null;
  /** Vrai le temps de l'erreur : le mot refusé tremble. */
  readonly fautif: boolean;
  /** Le mot que l'aide éclaire, quand l'enfant l'a demandée. */
  readonly montre: string | null;
  readonly animationsDesactivees: boolean;
  /** L'enfant reprend la main (toucher, clavier) : l'explication d'avant se retire. */
  surGeste(): void;
  surEclairage(mot: string | null): void;
  surChoix(mot: string, evenement: { readonly clientX: number; readonly clientY: number }): void;
}): ReactElement {
  const nuit = useRef<HTMLDivElement | null>(null);
  /** `null` tant que l'enfant n'a rien éclairé : la lumière attend à son départ, même si l'écran tourne. */
  const [promenee, fixerLumiere] = useState<{ readonly point: PointDuLieu; readonly glisse: boolean } | null>(null);
  const lumiere = promenee ?? { point: disposition.depart, glisse: false };
  const [eclair, fixerEclair] = useState<{ readonly vers: PointDuLieu; readonly rang: number } | null>(null);
  /** Le mot éclairé AVANT le geste en cours : le toucher qui éclaire ne choisit pas. */
  const avant = useRef<string | null>(null);
  const auClavier = useRef(true);

  const placeDe = (id: string): PointDuLieu | undefined => disposition.mots[mots.findIndex((m) => m.id === id)];
  const plusProche = (point: PointDuLieu): string | null => {
    let choisi: string | null = null;
    let record = PORTEE;
    mots.forEach((mot, i) => {
      const d = distance(disposition.mots[i] ?? [0, 0], point, ratio);
      if (d < record) { record = d; choisi = mot.id; }
    });
    return choisi;
  };
  const eclairee = plusProche(lumiere.point);
  /** Le même, su tout de suite : la souris bouge et clique avant que l'écran ne soit redessiné. */
  const eclaireeSue = useRef(eclairee);

  const eclairer = (point: PointDuLieu, glisse = false): void => {
    eclaireeSue.current = plusProche(point);
    fixerLumiere({ point, glisse });
  };
  const eclairerLeMot = (id: string): void => {
    const place = placeDe(id);
    if (place !== undefined) eclairer(place);
  };

  // L'aide demandée éclaire le mot ; un toucher suffit alors.
  const derniereMontree = useRef<string | null>(null);
  useEffect(() => {
    if (montre === derniereMontree.current) return;
    derniereMontree.current = montre;
    const place = montre === null ? undefined : disposition.mots[mots.findIndex((m) => m.id === montre)];
    if (place !== undefined) { fixerLumiere({ point: place, glisse: false }); eclaireeSue.current = montre; avant.current = montre; }
  }, [montre, mots, disposition]);

  const refEclairage = useRef(surEclairage);
  refEclairage.current = surEclairage;
  useEffect(() => { refEclairage.current(eclairee); }, [eclairee]);

  useEffect(() => {
    if (eclair === null) return undefined;
    const minuterie = setTimeout(() => { fixerEclair(null); }, DUREE_ECLAIR_MS);
    return () => { clearTimeout(minuterie); };
  }, [eclair]);

  const motSous = (evenement: PointerEvent): string | null =>
    (evenement.target as Element).closest?.('[data-option]')?.getAttribute('data-option') ?? null;
  const pointSous = (evenement: PointerEvent): PointDuLieu | null => {
    const cadre = nuit.current?.getBoundingClientRect();
    if (cadre === undefined || cadre.width === 0 || cadre.height === 0) return null;
    const borner = (v: number): number => Math.min(100, Math.max(0, v));
    return [borner((100 * (evenement.clientX - cadre.left)) / cadre.width), borner((100 * (evenement.clientY - cadre.top)) / cadre.height)];
  };

  const suivant = (): void => {
    if (mots.length === 0) return;
    const mot = mots[(mots.findIndex((m) => m.id === eclaireeSue.current) + 1) % mots.length] as MotDansLeNoir;
    const vers = placeDe(mot.id);
    if (vers === undefined) return;
    surGeste();
    eclairer(vers);
    avant.current = mot.id;
    if (!animationsDesactivees) fixerEclair((e) => ({ vers, rang: (e?.rang ?? 0) + 1 }));
  };

  const { point } = lumiere;
  const style = {
    '--lumiere-x': `${String(point[0])}%`,
    '--lumiere-y': `${String(point[1])}%`,
  } as CSSProperties;

  return (
    <div
      ref={nuit}
      className="eclair-nuit"
      data-jour={jour ? 'oui' : 'non'}
      data-glisse={lumiere.glisse || animationsDesactivees ? 'oui' : 'non'}
      data-source={source}
      style={style}
      onKeyDownCapture={() => { auClavier.current = true; }}
      onPointerDown={(e) => {
        auClavier.current = false;
        if (jour || (e.target as Element).closest?.('[data-action]')) return;
        avant.current = eclaireeSue.current;
        const id = motSous(e);
        const ici = pointSous(e);
        if (id !== null) eclairerLeMot(id);
        else if (ici !== null) eclairer(ici);
        surGeste();
      }}
      onPointerMove={(e) => {
        if (jour || (e.target as Element).closest?.('[data-action]')) return;
        const id = motSous(e);
        const ici = pointSous(e);
        // Au doigt, le mot touché garde la lumière sur lui tant que le doigt ne le quitte pas.
        if (id !== null) { if (id !== eclaireeSue.current) eclairerLeMot(id); } else if (ici !== null) eclairer(ici, true);
      }}
    >
      <div data-plateau="options" className="eclair-mots">
        {mots.map((mot, i) => {
          const place = disposition.mots[i];
          if (place === undefined) return null;
          const classes = ['cible', 'eclair-option'];
          if (montre === mot.id) classes.push('aide-cible');
          if (trouve === mot.id && !animationsDesactivees) classes.push('lieu-hop');
          if (refuse === mot.id && fautif && !animationsDesactivees) classes.push('oscillation');
          return (
            <Place key={mot.id} point={place}>
              <button
                type="button"
                {...ROLE_REPONSE}
                data-option={mot.id}
                data-option-couleur={mot.couleur}
                data-eclairee={eclairee === mot.id ? 'oui' : 'non'}
                data-refusee={refuse === mot.id ? 'oui' : 'non'}
                data-trouvee={trouve === mot.id ? 'oui' : 'non'}
                className={classes.join(' ')}
                // `aria-disabled`, pas `disabled` : le mot trouvé garde sa couleur et le focus.
                aria-disabled={jour ? true : undefined}
                onFocus={() => {
                  if (!auClavier.current || jour) return;
                  eclairerLeMot(mot.id);
                  avant.current = mot.id;
                }}
                onClick={(e) => {
                  if (jour) return;
                  if (avant.current === mot.id) { surChoix(mot.id, e); return; }
                  surGeste();
                  eclairerLeMot(mot.id);
                  avant.current = mot.id;
                }}
              >
                {mot.contenu}
              </button>
            </Place>
          );
        })}
      </div>

      <div className="eclair-noir" aria-hidden="true" />
      {source === 'lampe' && disposition.source !== undefined ? <LampeDeRoc place={disposition.source} vers={point} ratio={ratio} /> : null}
      {source === 'luciole' ? (
        <div className="eclair-luciole" aria-hidden="true">
          <img src={urlAsset('assets/decoupes/luciole-jaune.webp')} alt="" draggable={false} />
        </div>
      ) : null}
      {source === 'nuage' && disposition.source !== undefined ? (
        <>
          {eclair === null ? null : (
            <svg key={eclair.rang} className="eclair-trait" viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={zigzag(disposition.source.point, eclair.vers)} />
            </svg>
          )}
          <Place point={disposition.source.point} largeur={disposition.source.largeur} className="eclair-nuage-place">
            <button type="button" className="eclair-nuage" data-action="nuage" aria-label="Le nuage éclaire un mot"
              aria-disabled={jour ? true : undefined}
              onClick={() => { if (!jour) suivant(); }}>
              <img src={urlAsset('assets/decoupes/orage.webp')} alt="" draggable={false} />
            </button>
          </Place>
        </>
      ) : null}
    </div>
  );
}

/** Roc, sa lanterne (dessin simple : aucune image du dépôt ne la montre) et le rayon jusqu'au rond de lumière. */
function LampeDeRoc({ place, vers, ratio }: {
  readonly place: { readonly point: PointDuLieu; readonly largeur: number };
  readonly vers: PointDuLieu;
  readonly ratio: number;
}): ReactElement {
  const lanterne: PointDuLieu = [place.point[0] + place.largeur * 0.55, place.point[1] - (place.largeur * 0.95 * ratio) / 1.5];
  const dx = vers[0] - lanterne[0];
  const dy = (vers[1] - lanterne[1]) / ratio;
  const style = {
    insetInlineStart: `${String(lanterne[0])}%`, insetBlockStart: `${String(lanterne[1])}%`,
    inlineSize: `${String(Math.hypot(dx, dy))}cqi`, rotate: `${String((Math.atan2(dy, dx) * 180) / Math.PI)}deg`,
  };
  return (
    <div aria-hidden="true" className="eclair-roc">
      <span className="eclair-rayon" style={style} />
      <Place point={place.point} largeur={place.largeur} ancre="pied">
        <img src={urlAsset('assets/compagnons/roc.png')} alt="" draggable={false} />
      </Place>
      <Place point={lanterne} largeur={place.largeur * 0.36}>
        <svg viewBox="0 0 40 56" className="eclair-lanterne">
          <path d="M12 12C12 2 28 2 28 12" fill="none" />
          <rect x="8" y="12" width="24" height="7" rx="2" />
          <rect x="10" y="19" width="20" height="26" className="eclair-lanterne__verre" />
          <rect x="7" y="45" width="26" height="8" rx="2" />
        </svg>
      </Place>
    </div>
  );
}

/** L'éclair, du nuage au mot, dans un dessin de 150 sur 100. */
function zigzag(de: PointDuLieu, vers: PointDuLieu): string {
  const [x0, y0, x1, y1] = [de[0] * 1.5, de[1] + 8, vers[0] * 1.5, vers[1]];
  const point = (part: number, ecart: number): string =>
    `${(x0 + (x1 - x0) * part + ecart).toFixed(1)} ${(y0 + (y1 - y0) * part - ecart / 2).toFixed(1)}`;
  return `M${point(0, 0)}L${point(0.35, 5)}L${point(0.42, -4)}L${point(0.75, 4)}L${point(0.8, -3)}L${point(1, 0)}`;
}
