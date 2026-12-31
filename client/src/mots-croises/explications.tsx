/** « C'est quoi ? » des mots croisés et de l'anglais : trois dessins, une phrase chacun, et un mot pour l'adulte. */
import type { ReactElement, ReactNode } from 'react';
import { urlAsset } from '../api/client.js';
import { PageExplication } from '../mathematiques/explications/CestQuoi.js';

const image = (nom: string, x: number, y: number, t: number): ReactElement => <image href={urlAsset(`assets/decoupes/${nom}.webp`)} x={x} y={y} width={t} height={t} />;
const Case = ({ x, y, lettre = '', fond = '#fffaf0' }: { readonly x: number; readonly y: number; readonly lettre?: string; readonly fond?: string }): ReactElement => <g>
  <rect x={x} y={y} width="52" height="52" rx="4" fill={fond} stroke="var(--trait)" strokeWidth="4" />
  <text x={x + 26} y={y + 38} textAnchor="middle" fontSize="34" fill="var(--trait)">{lettre}</text></g>;
const Vue = ({ children }: { readonly children: ReactNode }): ReactElement => <svg viewBox="0 0 320 200" aria-hidden="true" focusable="false">{children}</svg>;
const Mot = ({ children, anglais = false }: { readonly children: string; readonly anglais?: boolean }): ReactElement => <g>
  <rect x="80" y="146" width="160" height="50" rx="16" fill={anglais ? '#d3ecfa' : 'var(--parchemin)'} stroke="var(--trait)" strokeWidth="4" />
  <text x="160" y="181" textAnchor="middle" fontSize="32" fill="var(--trait)">{children}</text></g>;

const PAGES = {
  croises: {
    titre: 'Les mots croisés, c’est quoi ?',
    etapes: [
      { dessin: <Vue>{image('ours', 4, 60, 80)}<path d="M88 86l16 12-16 12z" fill="var(--trait)" />{[...'ours'].map((x, i) => <Case key={x} x={106 + i * 52} y={72} lettre={x} />)}</Vue>, texte: 'Un dessin, un mot. Une lettre dans chaque case.' },
      { dessin: <Vue>{image('lune', 132, 0, 52)}<path d="M146 52h26l-13 13z" fill="var(--trait)" />{[...'lun'].map((x, i) => <Case key={x} x={133} y={64 + i * 46} lettre={x} />)}</Vue>, texte: 'La flèche montre où va le mot : vers la droite, ou vers le bas.' },
      { dessin: <Vue>{image('robe', 0, 66, 66)}{[...'robe'].map((x, i) => <Case key={x} x={74 + i * 52} y={74} lettre={x} fond={i === 1 ? 'var(--soleil)' : '#fffaf0'} />)}<Case x={126} y={22} lettre="m" /><Case x={126} y={126} lettre="t" /></Vue>, texte: 'Ici, deux mots se croisent. La lettre « o » est dans les deux !' },
    ],
    grands: 'L’enfant commence par le mot qu’il veut. Un mot difficile devient plus facile quand les autres lui ont déjà donné des lettres. Les accents comptent : « é » et « e » sont deux lettres différentes.',
  },
  anglais: {
    titre: 'L’anglais, c’est quoi ?',
    etapes: [
      { dessin: <Vue>{image('renard', 90, 0, 140)}<Mot>renard</Mot></Vue>, texte: 'En France, on dit « renard ».' },
      { dessin: <Vue>{image('renard', 90, 0, 140)}<Mot anglais>fox</Mot></Vue>, texte: 'En Angleterre, on dit « fox ».' },
      { dessin: <Vue>{image('hibou', 90, 0, 140)}<Mot anglais>owl</Mot></Vue>, texte: 'En anglais, les lettres ne font pas les mêmes sons. Un grand peut te lire le mot.' },
    ],
    grands: 'Dites le mot, l’enfant le répète, puis il le regarde écrit. S’il le lit à la française, redites-le simplement. Il n’y a pas de règle à apprendre.',
  },
} as const;

export function ExplicationMots({ page, surFermer }: { readonly page: keyof typeof PAGES; readonly surFermer: () => void }): ReactElement {
  return <PageExplication nom={`mots-${page}`} {...PAGES[page]} surFermer={surFermer}>
    <button type="button" className="cible cible-primaire explication-toutes" data-compris="oui" onClick={surFermer}>J’ai compris</button>
  </PageExplication>;
}
