/**
 * Les dessins simples des mots qui n'ont pas d'image dans le dépôt — T88, 24 décembre 2026.
 *
 * Trait épais et aplats, cadre 100 × 100, posés sur leur pied (y = 96). Le gris de la pierre et le retour
 * des couleurs viennent de la feuille (`dessins.css`), comme pour les images : ici, le dessin est vivant.
 * À remplacer un par un par une vraie illustration : une ligne à changer dans `DessinDuMot.tsx`.
 */
import type { ReactElement } from 'react';

const BOIS = '#b97a45'; const ROUGE = '#d8483c'; const BLEU = '#3b7fc4'; const CREME = '#fdf3dc'; const JAUNE = '#f6c445';
const VERT = '#6aa84f'; const GRIS = '#a9b2c0'; const FAUVE = '#e9a05c'; const NUIT = '#1b2440'; const ROSE = '#e58fb0'; const PEAU = '#f2c29b';

export const GRAVURES = {
  balle: (
    <>
      <circle cx="50" cy="66" r="30" fill={ROUGE} />
      <path d="M22 56q28 16 56 0M22 76q28-16 56 0" fill="none" stroke={CREME} strokeWidth="5" />
      <circle cx="50" cy="66" r="30" fill="none" />
    </>
  ),
  banc: (
    <>
      <path d="M18 52v44M82 52v44" strokeWidth="7" />
      <rect x="8" y="34" width="84" height="11" rx="3" fill={BOIS} />
      <rect x="8" y="49" width="84" height="11" rx="3" fill={BOIS} />
      <path d="M4 70h92l-6 10H10z" fill={BOIS} />
    </>
  ),
  bateau: (
    <>
      <path d="M50 10v60" strokeWidth="5" />
      <path d="M54 14c22 12 28 32 28 48H54z" fill={CREME} />
      <path d="M46 24C30 34 22 48 20 62h26z" fill={ROUGE} />
      <path d="M8 70h84c-4 14-12 24-22 24H28C18 94 11 84 8 70z" fill={BOIS} />
      <path d="M14 80h72" strokeWidth="2.5" />
    </>
  ),
  bol: (
    <>
      <ellipse cx="50" cy="50" rx="40" ry="11" fill={CREME} />
      <path d="M10 50c0 26 16 40 28 42v4h24v-4c12-2 28-16 28-42-8 15-72 15-80 0z" fill={BLEU} />
      <path d="M18 68q32 14 64 0" fill="none" stroke={CREME} strokeWidth="4" />
    </>
  ),
  bus: (
    <>
      <rect x="6" y="28" width="88" height="54" rx="9" fill={JAUNE} />
      <path d="M12 38h18v18H12zM35 38h18v18H35zM58 38h14v18H58z" fill="#cfe8f7" />
      <path d="M77 38h12v40H77z" fill="#cfe8f7" />
      <path d="M6 66h71" strokeWidth="3" />
      <circle cx="26" cy="84" r="11" fill={NUIT} /><circle cx="70" cy="84" r="11" fill={NUIT} />
      <circle cx="26" cy="84" r="4" fill={GRIS} /><circle cx="70" cy="84" r="4" fill={GRIS} />
    </>
  ),
  cabane: (
    <>
      <path d="M16 46h68v50H16z" fill={BOIS} />
      <path d="M16 58h68M16 70h68M16 82h68" strokeWidth="2.5" />
      <path d="M4 50 50 12l46 38-7 7-39-32-39 32z" fill={VERT} />
      <path d="M40 96V66h20v30z" fill={NUIT} />
      <circle cx="55" cy="82" r="1.6" fill={JAUNE} stroke="none" />
    </>
  ),
  chapeau: (
    <>
      <path d="M28 74C26 40 32 28 50 28s24 12 22 46z" fill={BOIS} />
      <path d="M27 60q23 8 46 0l1 14q-24 9-48 0z" fill={ROUGE} />
      <path d="M4 78c10-8 16-6 24-5q22 7 44 0c8-1 14-3 24 5-10 13-28 17-46 17S14 91 4 78z" fill={BOIS} />
    </>
  ),
  chat: (
    <>
      <path d="M68 90c22 4 28-14 18-26-6-7-13 0-8 6 5 7 1 12-10 11z" fill={FAUVE} />
      <path d="M32 48c-8 16-10 32-8 48h48c4-22-2-38-12-48z" fill={FAUVE} />
      <path d="M38 68c-2 10-2 20 0 28M57 68c2 10 2 20 0 28" fill="none" strokeWidth="3" />
      <path d="M22 34 24 6l14 11q9-3 18 0L70 6l2 28c0 16-11 24-25 24S22 50 22 34z" fill={FAUVE} />
      <circle cx="37" cy="33" r="3.4" fill={NUIT} stroke="none" /><circle cx="57" cy="33" r="3.4" fill={NUIT} stroke="none" />
      <path d="M43 41h8l-4 4z" fill={ROSE} strokeWidth="2" />
      <path d="M47 45q-4 6-9 3M47 45q4 6 9 3M8 38l14 3M8 48l15-1M86 38l-14 3M86 48l-15-1" fill="none" strokeWidth="2.5" />
    </>
  ),
  drapeau: (
    <>
      <path d="M16 96V8" strokeWidth="6" />
      <path d="M18 14c10-6 16 4 25 0v40c-9 4-15-6-25 0z" fill={BLEU} />
      <path d="M43 14c9-4 15 4 24 0v40c-9 4-15-4-24 0z" fill={CREME} />
      <path d="M67 14c9-4 15 4 25-2v40c-10 6-16-2-25 2z" fill={ROUGE} />
    </>
  ),
  jupe: (
    <>
      <path d="M32 24h36l4 12H28z" fill={NUIT} />
      <path d="M28 36h44l20 54q-42 12-84 0z" fill={ROSE} />
      <path d="M40 38 30 92M50 38v57M60 38l10 54" strokeWidth="3" />
    </>
  ),
  pic: (
    <>
      <path d="M2 96 30 52l14 18L60 14l38 82z" fill={GRIS} />
      <path d="M60 14 48 56l8-6 7 8 7-9 7 5z" fill="#ffffff" />
      <path d="M2 96 30 52l14 18-9 26z" fill="#8792a6" />
    </>
  ),
  pied: (
    <>
      <path d="M36 4v44C30 58 14 66 8 78c-5 11 2 18 14 18h50c14 0 18-8 16-22C85 58 72 52 72 40V4z" fill={PEAU} />
      <path d="M12 84q5-7 10 0M23 80q5-7 10 1M34 78q5-6 10 2" fill="none" strokeWidth="3" />
      <circle cx="66" cy="62" r="4" fill="none" strokeWidth="3" />
    </>
  ),
  poule: (
    <>
      <path d="M44 84v12M60 84v12M38 96h10M54 96h10" stroke={JAUNE} strokeWidth="5" />
      <path d="M30 34c2-14 20-16 22-2 1 12 10 14 20 10 8-3 12-12 16-18 8 26 4 62-34 62-30 0-34-26-24-52z" fill={CREME} />
      <path d="M31 22c-4-10 5-12 7-6 2-8 11-7 9 1 6-2 8 5 3 8" fill={ROUGE} />
      <path d="M29 34 16 40l14 5z" fill={JAUNE} />
      <path d="M31 46c-4 8 3 12 6 5z" fill={ROUGE} />
      <circle cx="38" cy="32" r="2.6" fill={NUIT} stroke="none" />
      <path d="M48 58q14 18 28 0" fill="none" />
    </>
  ),
  rideau: (
    <>
      <path d="M4 14h92" strokeWidth="7" />
      <rect x="26" y="24" width="48" height="56" fill="#cfe8f7" />
      <path d="M50 24v56M26 52h48" strokeWidth="3" />
      <path d="M10 16h34c0 30-6 48-20 58l6 22H10z" fill={ROUGE} />
      <path d="M90 16H56c0 30 6 48 20 58l-6 22h20z" fill={ROUGE} />
      <path d="M20 18v54M31 18q0 30-10 52M80 18v54M69 18q0 30 10 52" fill="none" strokeWidth="2.5" />
    </>
  ),
  robe: (
    <>
      <path d="M36 8q14 12 28 0l12 12-10 14-4-3 2 18H36l2-18-4 3-10-14z" fill={BLEU} />
      <path d="M36 49h28l26 42q-40 12-80 0z" fill={BLEU} />
      <path d="M35 44h30v8H35z" fill={JAUNE} />
      <path d="M44 54 34 92M56 54l10 38" strokeWidth="2.5" />
    </>
  ),
  tapis: (
    <>
      <path d="M20 54h60l16 36H4z" fill={ROUGE} />
      <path d="M27 60h46l10 24H17z" fill={CREME} />
      <path d="m50 63 16 9-16 9-16-9z" fill={BLEU} />
      <path d="M4 90v6M16 90v6M28 90v6M40 90v6M52 90v6M64 90v6M76 90v6M88 90v6M96 90v6" strokeWidth="3" />
    </>
  ),
  toit: (
    <>
      <path d="M18 52h64v44H18z" fill={CREME} />
      <path d="M28 64h16v16H28zM56 64h16v32H56z" fill="#cfe8f7" />
      <path d="M66 12h11v24H66z" fill={BOIS} />
      <path d="M2 56 24 16h52l22 40z" fill={ROUGE} />
      <path d="M14 36h72M8 46h84M20 26h60M34 26v10M52 26v10M26 36v10M44 36v10M62 36v10M80 36v10M20 46v10M38 46v10M56 46v10M74 46v10" strokeWidth="2.5" />
    </>
  ),
  ville: (
    <>
      <path d="M4 46h24v50H4z" fill={ROSE} /><path d="M28 14h26v82H28z" fill={BLEU} />
      <path d="M54 36h22v60H54z" fill={JAUNE} /><path d="M76 56h20v40H76z" fill={ROUGE} />
      <path d="M34 24h5v6h-5zM44 24h5v6h-5zM34 38h5v6h-5zM44 38h5v6h-5zM34 52h5v6h-5zM44 52h5v6h-5zM34 66h5v6h-5zM44 66h5v6h-5zM59 46h5v6h-5zM67 46h5v6h-5zM59 60h5v6h-5zM67 60h5v6h-5zM59 74h5v6h-5zM67 74h5v6h-5zM10 56h5v6h-5zM18 56h5v6h-5zM10 70h5v6h-5zM18 70h5v6h-5zM83 66h6v7h-6z" fill={CREME} strokeWidth="1.5" />
      <path d="M12 96V84h8v12zM37 96V84h9v12zM83 96V84h7v12z" fill={NUIT} strokeWidth="1.5" />
    </>
  ),
} as const satisfies Readonly<Record<string, ReactElement>>;

export type NomDeGravure = keyof typeof GRAVURES;

export function Gravure({ nom }: { readonly nom: NomDeGravure }): ReactElement {
  return (
    <svg className="dessin-du-mot__trait" viewBox="-2 -2 104 104" aria-hidden="true" focusable="false"
      fill="none" stroke={NUIT} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      {GRAVURES[nom]}
    </svg>
  );
}
