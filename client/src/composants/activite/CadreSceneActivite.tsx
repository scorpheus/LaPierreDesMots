import type { ReactElement, ReactNode } from 'react';

interface ProprietesCadreSceneActivite {
  readonly children: ReactNode;
  readonly decor?: ReactNode;
  /** T50 — le panneau « Trop vite ! », par-dessus le moteur. */
  readonly pause?: ReactNode;
}

/** Un même repère dimensionne le décor et le moteur, indépendamment de leur mécanique. */
export function CadreSceneActivite({ children, decor, pause }: ProprietesCadreSceneActivite): ReactElement {
  return (
    <div className="scene-noeud cadre-scene-activite">
      {decor}
      <div className="porteur-moteur">{children}</div>
      {pause}
    </div>
  );
}
