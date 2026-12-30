/**
 * Le chaudron et sa cuillère. On la fait tourner au doigt, en rond, d'où qu'on parte ; la toucher fait un tour aussi.
 * Ce qui flotte se reprend d'un toucher tant qu'on n'a pas remué.
 */
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactElement } from 'react';
import type { CodeEspece } from '@pierre/partage/jardin';
import { Vignette } from '../composants/gestes/Gestes.js';
import { CADRE_CHAUDRON, DessinChaudron, DessinCuillere, Ingredient, TOUR_CUILLERE } from './dessins.js';
import { UN_INGREDIENT } from './textes.js';

/** Une récolte dans le chaudron, et d'où elle a sauté, en pixels. */
export interface Flottant { readonly cle: number; readonly espece: CodeEspece; readonly depart: readonly [x: number, y: number] }

const TOUR = 2 * Math.PI;
const REPOS = 0.6;

export function Chaudron({ flottants, couleur, tours, pret, surReprendre, surTour }: {
  readonly flottants: readonly Flottant[];
  readonly couleur: string;
  readonly tours: number;
  /** Les deux choses y sont : la cuillère attend le doigt. */
  readonly pret: boolean;
  readonly surReprendre: (cle: number) => void;
  readonly surTour: () => void;
}): ReactElement {
  const cadre = useRef<HTMLDivElement>(null);
  const [angle, fixerAngle] = useState(REPOS);
  const geste = useRef<{ dernier: number; somme: number; tourne: boolean } | null>(null);
  /** Le doigt a déjà fait son tour : le clic qui suit ne compte pas. */
  const dejaTourne = useRef(false);

  const angleDuDoigt = (e: PointerEvent): number => {
    const r = cadre.current!.getBoundingClientRect(), echelle = r.width / CADRE_CHAUDRON.largeur;
    return Math.atan2(((e.clientY - r.top) / echelle - TOUR_CUILLERE.y) * 2, (e.clientX - r.left) / echelle - TOUR_CUILLERE.x);
  };
  const prendre = (e: PointerEvent): void => {
    dejaTourne.current = false;
    if (!pret) return;
    geste.current = { dernier: angleDuDoigt(e), somme: 0, tourne: false };
  };
  const tourner = (e: PointerEvent<HTMLDivElement>): void => {
    const g = geste.current;
    if (g === null) return;
    const ici = angleDuDoigt(e);
    const pas = Math.atan2(Math.sin(ici - g.dernier), Math.cos(ici - g.dernier));
    g.dernier = ici;
    g.somme += pas;
    // Le doigt n'est retenu qu'une fois parti en rond : avant, c'est encore un simple toucher.
    if (!g.tourne && Math.abs(g.somme) > 0.5) { g.tourne = true; dejaTourne.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
    if (g.tourne) fixerAngle(ici);
    if (Math.abs(g.somme) >= TOUR) { g.somme = 0; surTour(); }
  };
  const lacher = (): void => { geste.current = null; };

  const place: CSSProperties = { transform: `translate(${String(TOUR_CUILLERE.x + TOUR_CUILLERE.rx * Math.cos(angle))}px, ${String(TOUR_CUILLERE.y + TOUR_CUILLERE.ry * Math.sin(angle))}px)` };
  return (
    <div ref={cadre} className="chaudron" data-pret={pret ? 'oui' : 'non'} data-tours={String(tours)}
      onPointerDown={prendre} onPointerMove={tourner} onPointerUp={lacher} onPointerCancel={lacher}>
      <DessinChaudron couleur={couleur} vif={flottants.length > 0} />
      {pret ? null : <Vignette nom="vapeur" className="chaudron-vapeur" />}
      {[0, 1].map((rang) => {
        const f = flottants[rang];
        return f === undefined ? <span key={`libre-${String(rang)}`} className={`chaudron-place chaudron-place--${String(rang)}`} aria-hidden="true" />
          : (
            <button key={f.cle} type="button" className={`chaudron-flottant chaudron-place--${String(rang)}`} data-flottant={f.espece} disabled={tours > 0}
              aria-label={`Reprendre ${UN_INGREDIENT[f.espece]}`} onClick={() => { if (!dejaTourne.current) surReprendre(f.cle); }}
              style={{ '--dx': `${String(Math.round(f.depart[0]))}px`, '--dy': `${String(Math.round(f.depart[1]))}px` } as CSSProperties}>
              <span className="chaudron-saut"><Ingredient espece={f.espece} /></span>
              <Vignette nom="plouf" className="chaudron-plouf" />
            </button>
          );
      })}
      <button type="button" className="chaudron-cuillere" data-cuillere="oui" aria-label="Tourner la cuillère" disabled={!pret}
        onClick={() => { if (!dejaTourne.current) surTour(); }}>
        <svg viewBox={`0 0 ${String(CADRE_CHAUDRON.largeur)} ${String(CADRE_CHAUDRON.hauteur)}`} aria-hidden="true" focusable="false">
          <g style={place}><g key={tours} className={tours > 0 ? 'chaudron-tour' : undefined}><DessinCuillere /></g></g>
        </svg>
      </button>
    </div>
  );
}
