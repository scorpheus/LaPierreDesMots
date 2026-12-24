/**
 * L'ATELIER DU CHAUDRON (T91) — on touche ou on frotte, à la souris comme au doigt, et tout se colorie.
 * Rien n'est juste ni faux ici. Le pinceau reste dans la case où il s'est posé : on ne « dépasse » jamais.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as PointerEventReact, ReactElement } from 'react';
import { hexDeCouleur } from '@pierre/partage';
import { urlAsset } from '../api/client.js';
import { Couleurs, DessinOutil, OUTILS } from './Outils.js';
import type { Motif, Outil } from './Outils.js';
import { COULEURS, HAUTEUR_DESSIN as H, LARGEUR_DESSIN as L } from './dessins.js';
import type { Dessin, DessinPeint } from './dessins.js';
import {
  AIRE_AU_DOIGT, PAPIER, caseAuPoint, encreAPois, encreArcEnCiel, passerLePinceau, peindreEnCouleurs, remplir, traitDeLImage, trouverLesCases,
} from './peinture.js';
import type { Cases, Encre, Zone } from './peinture.js';

const TOUT: Zone = { x: 0, y: 0, largeur: L, hauteur: H };
const RAYONS: Readonly<Record<Exclude<Outil, 'pot'>, number>> = { 'gros-pinceau': 34, 'petit-pinceau': 12, gomme: 40 };
/** Combien de gestes on peut défaire. Chacun garde une copie du dessin. */
const RETOURS_GARDES = 15;
const LARGEUR_APERCU = 480;
const DELAI_GARDER_MS = 400;
/** La loupe : assez pour que la plus petite case se touche au doigt. */
const GROSSISSEMENT = 2.5;

const numero = (couleur: (typeof COULEURS)[number]): number => COULEURS.indexOf(couleur) + 1;
const ARC = (['rouge', 'orange', 'jaune', 'vert', 'bleu', 'violet'] as const).map(numero);

function rgb(hex: string): readonly [number, number, number] {
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as unknown as readonly [number, number, number];
}
const TEINTES = [[255, 255, 255] as const, ...COULEURS.map((couleur) => rgb(hexDeCouleur(couleur)))];

function encreDe(motif: Motif, precedente: number): Encre {
  if (motif === 'arc-en-ciel') return encreArcEnCiel(ARC);
  if (motif === 'pois') return encreAPois(precedente, precedente === numero('blanc') ? numero('rose') : numero('blanc'));
  const n = numero(motif);
  return () => n;
}

function chargerImage(chemin: string): Promise<HTMLImageElement> {
  return new Promise((resoudre, rejeter) => {
    const image = new Image();
    image.onload = () => { resoudre(image); };
    image.onerror = () => { rejeter(new Error(`Dessin introuvable : ${chemin}.`)); };
    image.src = urlAsset(chemin);
  });
}

export interface ProprietesAtelier {
  readonly dessin: Dessin;
  readonly depart: DessinPeint | null;
  readonly animationsDesactivees: boolean;
  /** Appelé après chaque geste, avec une petite image du dessin. */
  readonly surPeint: (peint: DessinPeint) => void;
  readonly surFini: () => void;
}

export function Atelier({ dessin, depart, animationsDesactivees, surPeint, surFini }: ProprietesAtelier): ReactElement {
  const [outil, fixerOutil] = useState<Outil>('pot');
  const [motif, fixerMotif] = useState<Motif>('rouge');
  /** Les pois se posent sur la dernière couleur unie. */
  const [unie, fixerUnie] = useState(numero('rouge'));
  const [pret, fixerPret] = useState(false);
  const [absent, fixerAbsent] = useState(false);
  const [nombreRetours, fixerNombreRetours] = useState(0);
  /** `choisir` : le prochain toucher dit où regarder. Un point, en pour cent : le dessin est grossi là. */
  const [loupe, fixerLoupe] = useState<'choisir' | readonly [number, number] | null>(null);
  const [goutte, fixerGoutte] = useState<{ readonly x: number; readonly y: number; readonly rang: number } | null>(null);

  const toile = useRef<HTMLCanvasElement | null>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const pixels = useRef<ImageData | null>(null);
  const cases = useRef<Cases | null>(null);
  const peinture = useRef<Uint8Array>(depart?.peinture.slice() ?? new Uint8Array(L * H));
  const retours = useRef<Uint8Array[]>([]);
  const geste = useRef<{ readonly case: number; dernier: readonly [number, number]; readonly doigt: number } | null>(null);

  const montrer = useCallback((zone: Zone): void => {
    const contexte = toile.current?.getContext('2d') ?? null;
    if (contexte === null) return;
    pixels.current ??= contexte.createImageData(L, H);
    peindreEnCouleurs(peinture.current, L, zone, TEINTES, pixels.current.data);
    contexte.putImageData(pixels.current, 0, 0, zone.x, zone.y, zone.largeur, zone.hauteur);
  }, []);

  useEffect(() => {
    let vivant = true;
    void chargerImage(dessin.image).then((lue) => {
      if (!vivant) return;
      const tampon = document.createElement('canvas');
      tampon.width = L;
      tampon.height = H;
      const contexte = tampon.getContext('2d', { willReadFrequently: true });
      if (contexte === null) return;
      contexte.drawImage(lue, 0, 0, L, H);
      cases.current = trouverLesCases(traitDeLImage(contexte.getImageData(0, 0, L, H).data), L, H, AIRE_AU_DOIGT);
      image.current = lue;
      montrer(TOUT);
      fixerPret(true);
    }).catch(() => { if (vivant) fixerAbsent(true); });
    return () => { vivant = false; };
  }, [dessin, montrer]);

  /** L'aperçu et l'enregistrement attendent la fin du geste : la couleur, elle, est déjà là. */
  const aGarder = useRef<{ readonly source: HTMLCanvasElement; readonly minuterie: ReturnType<typeof setTimeout> } | null>(null);
  const garderMaintenant = useCallback((): void => {
    if (aGarder.current === null) return;
    const { source, minuterie } = aGarder.current;
    clearTimeout(minuterie);
    aGarder.current = null;
    const trait = image.current;
    if (trait === null) return;
    const petit = document.createElement('canvas');
    petit.width = LARGEUR_APERCU;
    petit.height = Math.round((LARGEUR_APERCU * H) / L);
    const contexte = petit.getContext('2d');
    if (contexte === null) return;
    contexte.drawImage(source, 0, 0, petit.width, petit.height);
    contexte.globalCompositeOperation = 'multiply';
    contexte.drawImage(trait, 0, 0, petit.width, petit.height);
    surPeint({ peinture: peinture.current.slice(), apercu: petit.toDataURL('image/webp', 0.85) });
  }, [surPeint]);
  const derniereFacon = useRef(garderMaintenant);
  useEffect(() => { derniereFacon.current = garderMaintenant; }, [garderMaintenant]);
  // Quitter l'atelier n'attend pas la minuterie : le dernier geste est gardé.
  useEffect(() => () => { derniereFacon.current(); }, []);

  const garder = (): void => {
    if (toile.current === null) return;
    if (aGarder.current !== null) clearTimeout(aGarder.current.minuterie);
    aGarder.current = { source: toile.current, minuterie: setTimeout(() => { derniereFacon.current(); }, DELAI_GARDER_MS) };
  };

  const retenir = (): void => {
    retours.current = [...retours.current.slice(1 - RETOURS_GARDES), peinture.current.slice()];
    fixerNombreRetours(retours.current.length);
  };

  const pointDe = (evenement: PointerEventReact<HTMLCanvasElement>): readonly [number, number] => {
    const boite = evenement.currentTarget.getBoundingClientRect();
    return [((evenement.clientX - boite.left) / boite.width) * L, ((evenement.clientY - boite.top) / boite.height) * H];
  };

  const frotter = (vers: readonly [number, number]): void => {
    const enCours = geste.current;
    if (enCours === null || cases.current === null || outil === 'pot') return;
    const encre: Encre = outil === 'gomme' ? () => PAPIER : encreDe(motif, unie);
    montrer(passerLePinceau(peinture.current, cases.current, enCours.case, enCours.dernier, vers, RAYONS[outil], encre));
    enCours.dernier = vers;
  };

  const poser = (evenement: PointerEventReact<HTMLCanvasElement>): void => {
    if (cases.current === null || geste.current !== null || evenement.button > 0) return;
    const point = pointDe(evenement);
    if (loupe === 'choisir') { fixerLoupe([(point[0] / L) * 100, (point[1] / H) * 100]); return; }
    const touchee = caseAuPoint(cases.current, point[0], point[1]);
    if (touchee === 0) return;
    retenir();
    if (outil === 'pot') {
      if (remplir(peinture.current, cases.current, touchee, encreDe(motif, unie))) {
        montrer(TOUT);
        garder();
      }
      fixerGoutte((avant) => ({ x: (point[0] / L) * 100, y: (point[1] / H) * 100, rang: (avant?.rang ?? 0) + 1 }));
      return;
    }
    // Sans capture (vieux navigateur), le geste vaut encore tant qu'il reste sur le dessin.
    try { evenement.currentTarget.setPointerCapture(evenement.pointerId); } catch { /* rien à rattraper */ }
    geste.current = { case: outil === 'gomme' ? 0 : touchee, dernier: point, doigt: evenement.pointerId };
    frotter(point);
  };

  const lever = (evenement: PointerEventReact<HTMLCanvasElement>): void => {
    if (geste.current?.doigt !== evenement.pointerId) return;
    geste.current = null;
    garder();
  };

  const defaire = (): void => {
    const avant = retours.current.pop();
    if (avant === undefined) return;
    peinture.current = avant;
    fixerNombreRetours(retours.current.length);
    montrer(TOUT);
    garder();
  };

  const choisir = (nouveau: Motif): void => {
    fixerMotif(nouveau);
    if (nouveau !== 'arc-en-ciel' && nouveau !== 'pois') fixerUnie(numero(nouveau));
    if (outil === 'gomme') fixerOutil('gros-pinceau');
  };

  return (
    <div className="chaudron-atelier" data-moteur="libre" data-pret={pret ? 'oui' : 'non'}>
      <div className="chaudron-feuille">
        <div className="chaudron-page" data-loupe={loupe === null ? 'non' : loupe === 'choisir' ? 'choisir' : 'oui'}
          style={Array.isArray(loupe) ? { transform: `scale(${String(GROSSISSEMENT)})`, transformOrigin: `${String(loupe[0])}% ${String(loupe[1])}%` } : undefined}>
          <canvas ref={toile} width={L} height={H} data-plateau="regions" data-raster-couche="couleurs" role="img" aria-label={`${dessin.titre}, à colorier`}
            data-outil={outil} onPointerDown={poser}
            onPointerMove={(evenement) => { if (geste.current?.doigt === evenement.pointerId) frotter(pointDe(evenement)); }}
            onPointerUp={lever} onPointerCancel={lever} />
          <img src={urlAsset(dessin.image)} alt="" aria-hidden="true" draggable={false} />
          {goutte === null || animationsDesactivees ? null : (
            <i key={goutte.rang} className="chaudron-goutte" aria-hidden="true" style={{ left: `${String(goutte.x)}%`, top: `${String(goutte.y)}%` }} />
          )}
        </div>
        {loupe === 'choisir' ? <p role="status" className="chaudron-absent">Touche ce que tu veux voir en grand.</p> : null}
        {absent ? <p role="status" className="chaudron-absent">Ce dessin n’est pas là. Choisis un autre dessin.</p> : null}
      </div>
      <div className="chaudron-outils">
        <div className="chaudron-rangee" role="group" aria-label="Les outils">
          {OUTILS.map(({ code, nom }) => (
            <button key={code} type="button" className="chaudron-outil" data-outil={code} aria-pressed={outil === code}
              onClick={() => { fixerOutil(code); if (loupe === 'choisir') fixerLoupe(null); }}>
              <DessinOutil code={code} /><span>{nom}</span>
            </button>
          ))}
          <button type="button" className="chaudron-outil" data-action="loupe" aria-pressed={loupe !== null}
            onClick={() => { fixerLoupe((avant) => (avant === null ? 'choisir' : null)); }}>
            <DessinOutil code="loupe" /><span>{Array.isArray(loupe) ? 'Tout voir' : 'Loupe'}</span>
          </button>
          <button type="button" className="chaudron-outil" data-action="defaire" disabled={nombreRetours === 0} onClick={defaire}>
            <DessinOutil code="retour" /><span>Annuler</span>
          </button>
        </div>
        <Couleurs choisie={motif} surChoix={choisir}>
          <button type="button" className="cible chaudron-fini" data-action="terminer" onClick={() => { garderMaintenant(); surFini(); }}>J’ai fini</button>
        </Couleurs>
      </div>
    </div>
  );
}
