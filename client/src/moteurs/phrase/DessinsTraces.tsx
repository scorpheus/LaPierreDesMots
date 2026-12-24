/**
 * Les dessins simples du moteur `phrase` (T88) : ce que les phrases nomment et que le dépôt n'a pas en image.
 * Traits bruns et couleurs douces, comme les découpes. Une image reçue remplace un tracé en changeant une
 * ligne de `mises-en-scene.ts`.
 */
import type { ReactElement, ReactNode } from 'react';

import type { NomDeTrace } from './mises-en-scene.js';

const TRAIT = '#4a3324';

interface Trace { readonly boite: string; readonly contenu: ReactNode }

const POINTS_DU_CIEL = [[20, 40], [62, 18], [98, 58], [140, 26], [176, 70], [214, 16], [248, 52], [280, 28], [36, 92], [84, 104], [128, 88], [204, 100], [262, 96], [292, 74], [10, 12], [160, 116]] as const;
const CONFETTIS = [[12, 30, '#e5484d'], [40, 12, '#f2b632'], [66, 44, '#3f8fd2'], [92, 18, '#55a868'], [120, 38, '#b06ab3'], [150, 10, '#e5484d'], [176, 36, '#f2b632'], [204, 16, '#3f8fd2'], [232, 42, '#55a868'], [262, 14, '#b06ab3'], [288, 36, '#e5484d'], [26, 66, '#55a868'], [80, 74, '#f2b632'], [136, 68, '#3f8fd2'], [192, 72, '#e5484d'], [246, 76, '#f2b632'], [280, 66, '#3f8fd2'], [52, 92, '#b06ab3'], [220, 98, '#55a868']] as const;

const FEU = (
  <g stroke={TRAIT} strokeWidth={3} strokeLinejoin="round">
    <path d="M44 118h12v150H44z" fill="#8a8f98" />
    <path d="M26 268q24-14 48 0z" fill="#6d727b" />
    <rect x={20} y={4} width={60} height={122} rx={14} fill="#4b515c" />
    <circle cx={50} cy={28} r={15} fill="#7a6462" />
    <circle cx={50} cy={65} r={15} fill="#7a7262" />
    <circle cx={50} cy={102} r={15} fill="#647a68" />
  </g>
);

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
  rat: {
    boite: '0 0 160 100',
    contenu: (
      <g stroke={TRAIT} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round">
        <path d="M28 80Q2 84 6 58T26 34" fill="none" stroke={TRAIT} strokeWidth={7} />
        <path d="M28 80Q2 84 6 58T26 34" fill="none" stroke="#e8b0a4" strokeWidth={3} />
        <path d="M24 82Q14 40 58 34Q84 32 98 38Q112 28 128 38Q146 52 154 62Q154 70 142 72Q126 78 114 76L108 86H36Q26 88 24 82z" fill="#a89a8c" />
        <path d="M58 82Q74 66 104 74Q112 80 106 86H62z" fill="#d9cdbd" stroke="none" />
        <circle cx={108} cy={30} r={13} fill="#a89a8c" />
        <circle cx={108} cy={31} r={7.5} fill="#e8b0a4" stroke="none" />
        <circle cx={131} cy={52} r={4.4} fill="#2b1d14" stroke="none" />
        <circle cx={132.4} cy={50.4} r={1.4} fill="#fff" stroke="none" />
        <circle cx={154} cy={62} r={4.4} fill="#d9807a" />
        <path d="M140 66l16 8M140 68l12 12M139 63l17-6" fill="none" strokeWidth={1.3} />
        <path d="M36 86q-4 8 8 8h14q2-8-8-8zM98 84q-2 9 8 9h12q2-8-8-9z" fill="#e8b0a4" />
        <path d="M36 56Q46 44 62 42M42 68Q48 58 58 54" fill="none" strokeWidth={1.4} opacity={0.6} />
      </g>
    ),
  },
  feu: { boite: '0 0 100 276', contenu: FEU },
  'feu-rouge': {
    boite: '0 0 100 276',
    contenu: (
      <g>
        <circle cx={50} cy={28} r={26} fill="#ff4b3e" opacity={0.38} />
        <circle cx={50} cy={28} r={15} fill="#f0382c" stroke={TRAIT} strokeWidth={3} />
        <path d="M41 24q3-8 11-7" fill="none" stroke="#ffd3cc" strokeWidth={3.4} strokeLinecap="round" />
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
  pont: {
    boite: '0 0 240 96',
    contenu: (
      <g stroke={TRAIT} strokeWidth={3} strokeLinejoin="round">
        <path d="M4 92V52Q120-14 236 52V92H200Q188 44 120 44T40 92z" fill="#c9b79c" />
        <path d="M4 52Q120-14 236 52" fill="none" stroke={TRAIT} strokeWidth={10} />
        <path d="M4 52Q120-14 236 52" fill="none" stroke="#ddcfb6" strokeWidth={5} />
        <path d="M22 60l14 10M60 38l8 16M100 26l3 16M140 26l-3 16M180 38l-8 16M218 60l-14 10M8 74h26M206 74h26" fill="none" strokeWidth={1.8} opacity={0.7} />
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
  porte: {
    boite: '0 0 80 104',
    contenu: (
      <g stroke={TRAIT} strokeWidth={3} strokeLinejoin="round">
        <path d="M3 103V42Q3 3 40 3T77 42V103z" fill="#b9a88e" />
        <path d="M11 103V44Q11 11 40 11T69 44V103z" fill="#9c6236" />
        <path d="M40 11V103M25 18V103M55 18V103" fill="none" strokeWidth={1.8} />
        <path d="M11 42H34M11 80H34M69 42H46M69 80H46" fill="none" stroke="#3b3f47" strokeWidth={5} />
        <circle cx={47} cy={62} r={3.6} fill="#f2b632" strokeWidth={1.6} />
      </g>
    ),
  },
  chateau: {
    boite: '0 0 220 170',
    contenu: (
      <g stroke={TRAIT} strokeWidth={3} strokeLinejoin="round">
        <path d="M46 168V74H58V64H72V74H86V64H102V74H118V64H134V74H148V64H162V74H174V168z" fill="#d8cbb4" />
        <path d="M8 168V54H56V168zM164 168V54H212V168z" fill="#cbbda4" />
        <path d="M2 56L32 8L62 56zM158 56L188 8L218 56z" fill="#5577a8" />
        <path d="M32 8V0l14 5-14 5M188 8V0l14 5-14 5" fill="#e5484d" strokeWidth={1.8} />
        <path d="M25 96V82q7-9 14 0V96zM181 96V82q7-9 14 0V96z" fill="#6b5a4a" strokeWidth={2} />
        <path d="M14 116h14M36 130h14M12 146h12M170 112h14M194 128h12M172 148h14M64 90h12M146 92h12" fill="none" strokeWidth={1.6} opacity={0.6} />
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
  lune: {
    boite: '0 0 80 80',
    contenu: <path d="M52 6A35 35 0 1 0 74 54A30 30 0 0 1 52 6z" fill="#ffefb8" stroke="#e6c765" strokeWidth={2.5} strokeLinejoin="round" />,
  },
  'petites-etoiles': {
    boite: '0 0 300 124',
    contenu: (
      <g fill="#fff3c4">
        {POINTS_DU_CIEL.map(([x, y], rang) => <circle key={rang} cx={x} cy={y} r={rang % 3 === 0 ? 2.4 : 1.5} />)}
      </g>
    ),
  },
  gants: {
    boite: '0 0 120 84',
    contenu: (
      <g stroke={TRAIT} strokeWidth={3} strokeLinejoin="round">
        <path d="M14 58V24q0-8 6-8t6 8V12q0-8 6-8t6 8V10q0-6 6-6t5 8V34q4-10 10-8t2 12L50 58z" fill="#d8574f" />
        <path d="M12 58H52V76H12z" fill="#f0c9a0" />
        <path d="M106 58V24q0-8-6-8t-6 8V12q0-8-6-8t-6 8V10q0-6-6-6t-5 8V34q-4-10-10-8t-2 12L70 58z" fill="#d8574f" />
        <path d="M68 58H108V76H68z" fill="#f0c9a0" />
      </g>
    ),
  },
  boite: {
    boite: '0 0 140 78',
    contenu: (
      <g stroke={TRAIT} strokeWidth={3} strokeLinejoin="round">
        <path d="M8 22L26 6H114L132 22z" fill="#8a5a34" />
        <path d="M8 22H132V74H8z" fill="#c98f55" />
        <path d="M8 40H132M8 57H132" fill="none" strokeWidth={1.8} opacity={0.6} />
        <path d="M54 34h32v12H54z" fill="#f4e6c8" strokeWidth={2} />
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
