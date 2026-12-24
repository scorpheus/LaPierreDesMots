/**
 * LE CALQUE DES CORDES — T88. Il suit les positions RÉELLES des cartes : la disposition change avec l'écran,
 * la police et la rotation, donc aucune corde ne garde de coordonnées à elle.
 *
 * Il passe sous les cartes (une corde ne barre jamais un mot), ses nœuds devant ; le doigt le traverse.
 */
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

export interface Corde {
  readonly cle: string;
  readonly de: string;
  readonly a: string;
  readonly etat: 'tendue' | 'cassee';
}

interface Attache { readonly x: number; readonly y: number; readonly sens: 1 | -1 }

/** La corde pend un peu. Entre deux cartes du même bord, elle fait une boucle vers le milieu. */
function trace(de: Attache, vers: Attache | { readonly x: number; readonly y: number }): string {
  const longueur = Math.hypot(vers.x - de.x, vers.y - de.y);
  const boucle = 'sens' in vers && vers.sens === de.sens ? de.sens * Math.min(90, 20 + longueur / 3) : 0;
  const n = (valeur: number): string => valeur.toFixed(1);
  return `M${n(de.x)} ${n(de.y)}Q${n((de.x + vers.x) / 2 + boucle)} ${n((de.y + vers.y) / 2 + 8 + longueur * 0.07)} ${n(vers.x)} ${n(vers.y)}`;
}

export function Cordes({ cordes, tiree }: {
  readonly cordes: readonly Corde[];
  /** La carte d'où l'enfant tire une corde en ce moment. */
  readonly tiree: string | null;
}): ReactElement {
  const calque = useRef<SVGSVGElement | null>(null);
  const brin = useRef<SVGGElement | null>(null);
  const [attaches, fixerAttaches] = useState<ReadonlyMap<string, Attache>>(new Map());

  const relever = useCallback((): ReadonlyMap<string, Attache> => {
    const svg = calque.current;
    const trouvees = new Map<string, Attache>();
    if (svg === null) return trouvees;
    const origine = svg.getBoundingClientRect();
    for (const carte of svg.parentElement?.querySelectorAll<HTMLElement>('[data-carte]') ?? []) {
      const r = carte.getBoundingClientRect();
      const sens = carte.dataset['rive'] === 'droite' ? -1 : 1;
      trouvees.set(carte.dataset['carte'] ?? '', {
        x: Math.round((sens === 1 ? r.right : r.left) - origine.left),
        y: Math.round(r.top + r.height / 2 - origine.top),
        sens,
      });
    }
    return trouvees;
  }, []);

  // Après chaque rendu, et à chaque taille qui change (carte, rive ou plateau) : une rive qui change de
  // hauteur déplace ses cartes sans les redimensionner.
  const suivre = useCallback((): void => {
    const releve = relever();
    fixerAttaches((avant) => releve.size === avant.size
      && [...releve].every(([id, p]) => avant.get(id)?.x === p.x && avant.get(id)?.y === p.y) ? avant : releve);
  }, [relever]);
  useLayoutEffect(suivre);
  useLayoutEffect(() => {
    const plateau = calque.current?.parentElement;
    if (plateau === null || plateau === undefined || typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(suivre);
    observateur.observe(plateau);
    for (const element of plateau.querySelectorAll('[data-rive], [data-cote-rive]')) observateur.observe(element);
    return () => { observateur.disconnect(); };
  });

  // La corde que l'enfant tire suit le doigt sans repasser par React : 60 images par seconde.
  useLayoutEffect(() => {
    if (tiree === null) return undefined;
    const suivreLeDoigt = (evenement: MouseEvent | TouchEvent): void => {
      const doigt = 'touches' in evenement ? evenement.touches[0] : evenement;
      const depart = relever().get(tiree);
      const origine = calque.current?.getBoundingClientRect();
      if (doigt === undefined || depart === undefined || origine === undefined) return;
      const chemin = trace(depart, { x: doigt.clientX - origine.left, y: doigt.clientY - origine.top });
      for (const brinDeCorde of brin.current?.children ?? []) brinDeCorde.setAttribute('d', chemin);
    };
    window.addEventListener('mousemove', suivreLeDoigt);
    window.addEventListener('touchmove', suivreLeDoigt, { passive: true });
    return () => {
      window.removeEventListener('mousemove', suivreLeDoigt);
      window.removeEventListener('touchmove', suivreLeDoigt);
    };
  }, [tiree, relever]);

  const bouts = [...cordes.filter((corde) => corde.etat === 'tendue').flatMap((corde) => [corde.de, corde.a]), ...(tiree === null ? [] : [tiree])];
  return (
    <>
      <svg ref={calque} className="paires-cordes" data-calque="cordes" aria-hidden="true">
        {cordes.map((corde) => {
          const [de, a] = [attaches.get(corde.de), attaches.get(corde.a)];
          if (de === undefined || a === undefined) return null;
          return (
            <g key={corde.cle} className="paires-corde" data-corde={corde.cle} data-etat-corde={corde.etat}>
              <Torons chemin={trace(de, a)} />
            </g>
          );
        })}
        {tiree === null ? null : <g ref={brin} className="paires-corde" data-corde="tiree"><Torons /></g>}
      </svg>
      {/* Les nœuds passent devant : une corde qui file sous une carte dit ainsi à laquelle elle est attachée. */}
      <svg className="paires-cordes paires-cordes--noeuds" data-calque="noeuds" aria-hidden="true">
        {bouts.map((id) => {
          const bout = attaches.get(id);
          return bout === undefined ? null : <circle key={id} cx={bout.x} cy={bout.y} r="7" />;
        })}
      </svg>
    </>
  );
}

/** Un bord sombre, la corde, sa torsade : elle se voit sur le sable clair comme sur la pierre noire. */
function Torons({ chemin }: { readonly chemin?: string }): ReactElement {
  return <><path d={chemin} /><path d={chemin} /><path d={chemin} /></>;
}
