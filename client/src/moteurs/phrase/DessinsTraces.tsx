/**
 * Les dessins simples du moteur `phrase` (T88) : ce qui s'étire, brille ou ondule. Le reste est peint : une ligne de
 * `mises-en-scene.ts` par image.
 */
import type { ReactElement, ReactNode } from 'react';

import type { NomDeTrace } from './mises-en-scene.js';

const TRAIT = '#4a3324';

interface Trace { readonly boite: string; readonly contenu: ReactNode }

const POINTS_DU_CIEL = [[20, 40], [62, 18], [98, 58], [140, 26], [176, 70], [214, 16], [248, 52], [280, 28], [36, 92], [84, 104], [128, 88], [204, 100], [262, 96], [292, 74], [10, 12], [160, 116]] as const;
const CONFETTIS = [[12, 30, '#e5484d'], [40, 12, '#f2b632'], [66, 44, '#3f8fd2'], [92, 18, '#55a868'], [120, 38, '#b06ab3'], [150, 10, '#e5484d'], [176, 36, '#f2b632'], [204, 16, '#3f8fd2'], [232, 42, '#55a868'], [262, 14, '#b06ab3'], [288, 36, '#e5484d'], [26, 66, '#55a868'], [80, 74, '#f2b632'], [136, 68, '#3f8fd2'], [192, 72, '#e5484d'], [246, 76, '#f2b632'], [280, 66, '#3f8fd2'], [52, 92, '#b06ab3'], [220, 98, '#55a868']] as const;

const TRACES: Readonly<Record<NomDeTrace, Trace>> = {
  interrogation: {
    boite: '0 0 60 88',
    contenu: (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 26Q14 10 30 10T46 26Q46 38 36 44Q30 48 30 60" stroke={TRAIT} strokeWidth={17} />
        <path d="M14 26Q14 10 30 10T46 26Q46 38 36 44Q30 48 30 60" stroke="#ff5c93" strokeWidth={10} />
        <circle cx={30} cy={78} r={7} fill="#ff5c93" stroke={TRAIT} strokeWidth={3.5} />
      </g>
    ),
  },
  route: {
    boite: '0 0 300 64',
    contenu: (
      <g>
        <path d="M0 8H300V64H0z" fill="#7f8087" />
        <path d="M0 8H300M0 62H300" stroke={TRAIT} strokeWidth={2.5} />
        <path d="M8 35H300" stroke="#f5efdf" strokeWidth={4} strokeDasharray="26 18" />
        <path d="M0 14H300" stroke="#94959c" strokeWidth={5} opacity={0.7} />
      </g>
    ),
  },
  eau: {
    boite: '0 0 280 74',
    contenu: (
      <g>
        <path d="M6 14Q20 4 40 12T80 12T120 12T160 12T200 12T240 12T274 14V58Q220 74 140 72T6 58z" fill="#4aa3d8" opacity={0.62} />
        <path d="M6 14Q20 4 40 12T80 12T120 12T160 12T200 12T240 12T274 14M40 34q14-8 28 0t28 0M160 46q14-8 28 0t28 0M90 56q12-7 24 0" fill="none" stroke="#eaf7ff" strokeWidth={3} strokeLinecap="round" />
      </g>
    ),
  },
  confettis: {
    boite: '0 0 300 110',
    contenu: (
      <g>
        {CONFETTIS.map(([x, y, couleur], rang) => (
          <rect key={rang} x={x} y={y} width={7} height={11} rx={1.5} fill={couleur} transform={`rotate(${String((rang * 47) % 180)} ${String(x)} ${String(y)})`} />
        ))}
      </g>
    ),
  },
  ondes: {
    boite: '0 0 60 60',
    contenu: (
      <g fill="none" strokeLinecap="round">
        <path d="M46 18Q36 30 46 42M34 10Q18 30 34 50M22 3Q0 30 22 57" stroke={TRAIT} strokeWidth={8} />
        <path d="M46 18Q36 30 46 42M34 10Q18 30 34 50M22 3Q0 30 22 57" stroke="#ffe08a" strokeWidth={4.5} />
      </g>
    ),
  },
  'petites-etoiles': {
    boite: '0 0 300 124',
    contenu: (
      <g fill="#fff3c4">
        {POINTS_DU_CIEL.map(([x, y], rang) => <circle key={rang} cx={x} cy={y} r={rang % 3 === 0 ? 2.4 : 1.5} />)}
      </g>
    ),
  },
  lumiere: {
    boite: '0 0 100 100',
    contenu: (
      <g>
        <defs>
          <radialGradient id="phrase-lumiere"><stop offset="0" stopColor="#ffe9a0" stopOpacity={0.85} /><stop offset="1" stopColor="#ffe9a0" stopOpacity={0} /></radialGradient>
        </defs>
        <circle cx={50} cy={50} r={50} fill="url(#phrase-lumiere)" />
      </g>
    ),
  },
};

export function DessinTrace({ nom }: { readonly nom: NomDeTrace }): ReactElement {
  const { boite, contenu } = TRACES[nom];
  return <svg className="phrase-dessin__image" viewBox={boite} aria-hidden="true">{contenu}</svg>;
}
