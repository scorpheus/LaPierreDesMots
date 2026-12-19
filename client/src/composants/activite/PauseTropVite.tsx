/**
 * T50 — « Trop vite ! Lis, puis touche. » Un panneau opaque couvre les réponses après deux erreurs
 * données sans le temps de lire (règle : partage/src/moteurs/commun/rythme.ts).
 *
 * Ce n'est pas un écran d'échec (R14) : ni rouge, ni croix, ni décompte, ni son, rien de repris.
 * Dans une histoire, seules les réponses sont couvertes : le récit et la question restent lisibles.
 * Chaque appui a sa réponse visible (D26) : le personnage sautille, le texte ne bouge jamais.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import './pause-trop-vite.css';

const MARGE_PX = 8;
const LARGEUR_MINI_PX = 340;

interface Proprietes {
  /** Vrai quand le temps de lire est passé : le bouton rend l'exercice. */
  readonly ouverte: boolean;
  /** Le dessin de Gobi ou du compagnon de la sortie ; `null` tant qu'il n'est pas connu. */
  readonly personnage: string | null;
  /** Appuis reçus ailleurs pendant la pause (bouton d'aide) : eux aussi font sautiller. */
  readonly appuisAilleurs: number;
  readonly animationsDesactivees: boolean;
  readonly surReprise: () => void;
}

export function PauseTropVite({
  ouverte, personnage, appuisAilleurs, animationsDesactivees, surReprise
}: Proprietes): ReactElement {
  const panneau = useRef<HTMLDivElement | null>(null);
  const bouton = useRef<HTMLButtonElement | null>(null);
  const [appuis, fixerAppuis] = useState(0);
  const [place, fixerPlace] = useState<CSSProperties | null>(null);

  useLayoutEffect(() => {
    const cadre = panneau.current?.parentElement ?? null;
    if (cadre === null) return undefined;
    const options = cadre.querySelector<HTMLElement>('.histoire__options');
    const couvert = options ?? cadre.querySelector<HTMLElement>('.porteur-moteur');
    couvert?.setAttribute('inert', '');
    bouton.current?.focus({ preventScroll: true });

    const placer = (): void => {
      if (options === null || panneau.current === null) return;
      // Posé avant la mesure : le contenu n'a pas la même hauteur sur les réponses que sur la scène.
      panneau.current.dataset['place'] = 'reponses';
      const c = cadre.getBoundingClientRect();
      const o = options.getBoundingClientRect();
      // Plus haut que les réponses sur un petit écran : il remonte au lieu de sortir du cadre.
      // La marge couvre aussi le bord et l'ombre des boutons.
      // En hauteur, toute la largeur : le message tient sur une ligne et ne laisse pas de bande de décor.
      const largeur = cadre.clientHeight > cadre.clientWidth ? cadre.clientWidth
        : Math.min(cadre.clientWidth, Math.max(o.width + 2 * MARGE_PX, LARGEUR_MINI_PX));
      const gauche = o.left - c.left - cadre.clientLeft - (largeur - o.width) / 2;
      const hauteur = Math.max(o.height + 2 * MARGE_PX, panneau.current.firstElementChild?.scrollHeight ?? 0);
      // La marge ne mord jamais sur la question, juste au-dessus.
      const question = cadre.querySelector('.histoire__question')?.getBoundingClientRect().bottom ?? 0;
      const haut = Math.max(o.top - MARGE_PX, Math.min(o.top, question)) - c.top - cadre.clientTop;
      fixerPlace({
        inset: 'auto', width: largeur, height: hauteur,
        top: Math.max(0, Math.min(haut, cadre.clientHeight - hauteur)),
        left: Math.max(0, Math.min(gauche, cadre.clientWidth - largeur)),
      });
    };
    placer();
    const observateur = typeof ResizeObserver === 'function' ? new ResizeObserver(placer) : null;
    observateur?.observe(cadre);
    if (panneau.current?.firstElementChild != null) observateur?.observe(panneau.current.firstElementChild);
    // La question et les messages voisins changent de taille : les réponses se déplacent avec eux.
    cadre.querySelectorAll('.histoire__options, .histoire__grille > *, .histoire__bloc-question > *')
      .forEach((voisin) => { observateur?.observe(voisin); });
    return () => {
      observateur?.disconnect();
      couvert?.removeAttribute('inert');
    };
  }, []);

  // Petit écran qui défile : le panneau vient sous les yeux, en entier.
  useLayoutEffect(() => {
    if (place !== null) panneau.current?.scrollIntoView?.({ block: 'nearest' });
  }, [place]);

  const total = appuis + appuisAilleurs;
  return (
    <div
      ref={panneau}
      className="pause-trop-vite"
      data-pause={ouverte ? 'ouverte' : 'lecture'}
      data-place={place === null ? 'scene' : 'reponses'}
      style={place ?? undefined}
      onPointerDown={() => { fixerAppuis((n) => n + 1); }}
    >
      <div className="pause-trop-vite__contenu">
        {personnage === null ? null : (
          <img
            // Une nouvelle clé relance le saut à chaque appui.
            key={total}
            className="pause-trop-vite__personnage"
            data-saut={total > 0 && !animationsDesactivees ? 'oui' : 'non'}
            src={personnage}
            alt=""
            draggable={false}
          />
        )}
        <p className="pause-trop-vite__texte" role="status">
          <span>Trop vite !</span> <span>Lis, puis touche.</span>
        </p>
        <button
          ref={bouton}
          type="button"
          className="cible pause-trop-vite__bouton"
          data-action="reprendre-apres-pause"
          aria-disabled={!ouverte}
          onClick={() => { if (ouverte) surReprise(); }}
        >
          {ouverte ? 'Je joue' : 'Je lis'}
        </button>
      </div>
    </div>
  );
}
