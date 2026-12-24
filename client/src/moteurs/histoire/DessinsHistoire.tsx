/**
 * L'HISTOIRE SE JOUE DANS LE LIEU — T82, puis T88 (24 décembre 2026).
 *
 * À chaque bonne réponse, le lieu répond (`lieux.ts` : feu, livre, bassin…) et, si le dépôt a l'image juste,
 * un personnage ou un objet vient jouer la réponse (`question.dessin`, dans l'exercice). Le même dessin posé
 * deux fois change de place : il n'y a jamais deux lapins.
 */
import type { ReactElement } from 'react';
import type { ContenuHistoire, EtatHistoire } from '@pierre/partage';

import { urlAsset } from '../../api/client.js';
import { LieuDuJeu } from '../../scene-jeu/LieuDuJeu.js';
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';
import { reponseDuLieu } from './lieux.js';
import type { ReponseDuLieu } from './lieux.js';

/** L'illustration fait 3:2 ; le dessin se compte en 150 × 100, pour que les ronds restent ronds. */
const en150 = ([x, y]: PointDuLieu): PointDuLieu => [x * 1.5, y];

/** `nb` points répartis de `de` à `a`, le premier et le dernier compris. */
function repartir([de, a]: readonly [PointDuLieu, PointDuLieu], nb: number): readonly PointDuLieu[] {
  const [x1, y1] = en150(de);
  const [x2, y2] = en150(a);
  return Array.from({ length: nb }, (_, i): PointDuLieu => {
    const part = nb <= 1 ? 0.5 : i / (nb - 1);
    return [x1 + (x2 - x1) * part, y1 + (y2 - y1) * part];
  });
}

function Halo({ id, couleur }: { readonly id: string; readonly couleur: string }): ReactElement {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor={couleur} stopOpacity="0.95" /><stop offset="1" stopColor={couleur} stopOpacity="0" />
    </radialGradient>
  );
}

function Feu({ foyer, taille, part }: { readonly foyer: PointDuLieu; readonly taille: number; readonly part: number }): ReactElement | null {
  if (part === 0) return null;
  const [x, y] = en150(foyer);
  // La flamme est dessinée haute de 20 : elle va de la moitié de sa taille à sa taille entière.
  const echelle = (taille / 20) * (0.45 + 0.55 * part);
  return (
    <g transform={`translate(${String(x)} ${String(y)})`}>
      <circle className="histoire-lueur" cy={-taille * 0.3} r={taille * (0.6 + 0.7 * part)} fill="url(#histoire-halo-feu)" opacity={0.35 + 0.35 * part} />
      <g className="histoire-grandit" style={{ transform: `scale(${String(echelle)})` }}>
        <g className="histoire-flamme">
          <path fill="#f0682a" d="M-1 0 C-8 -2 -8 -9 -4 -13 C-4 -10 -2 -9 -1 -11 C0 -15 -1 -17 1 -20 C3 -15 8 -11 7 -5 C6 -1 3 0 1 0 Z" />
          <path fill="#ffc93c" d="M-0.5 0 C-5 -1 -5 -5 -2.5 -8 C-2 -6 -0.5 -6 0 -7.5 C1 -10 0.5 -11 1.5 -13 C3 -9 5 -7 4 -3 C3.5 -1 2 0 0.8 0 Z" />
          <path fill="#fff3c4" d="M0 0 C-2.5 -1 -2 -3 -0.5 -5 C1.5 -4 2.5 -2 1 0 Z" />
        </g>
      </g>
    </g>
  );
}

/** Le grand livre : deux pages, un passage écrit par réponse. Des traits, jamais de faux mots. */
function Livre({ milieu, lutrin, nb, total }: { readonly milieu: PointDuLieu; readonly lutrin: PointDuLieu; readonly nb: number; readonly total: number }): ReactElement {
  const [x, y] = en150(milieu);
  const [lx, ly] = en150(lutrin);
  const parPage = Math.ceil(total / 2);
  return (
    <>
      <path d={`M${String(lx - 11)} ${String(ly)} L${String(x - 24)} ${String(y + 15)} L${String(x + 24)} ${String(y + 15)} L${String(lx + 11)} ${String(ly)} Z`}
        fill="#ffe9a8" opacity={0.12 + (0.4 * nb) / total} />
      <g transform={`translate(${String(x)} ${String(y)})`}>
        <path d="M-26 -15 L26 -15 L28 18 L-28 18 Z" fill="#2f4f8f" stroke="#1b2440" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M0 -13 C-6 -18 -18 -18 -24 -16 L-25 14 C-18 12 -6 12 0 16 Z" fill="#fffaf0" stroke="#1b2440" strokeWidth="0.8" />
        <path d="M0 -13 C6 -18 18 -18 24 -16 L25 14 C18 12 6 12 0 16 Z" fill="#fffaf0" stroke="#1b2440" strokeWidth="0.8" />
        {Array.from({ length: nb }, (_, i) => {
          const gauche = i < parPage;
          const haut = -11.5 + (i % parPage) * (23 / parPage);
          const debut = gauche ? -21 : 4;
          return (
            <g key={i} className="histoire-nait" data-passage-ecrit="oui" fill="none" stroke="#3b5f9a" strokeWidth="1.5" strokeLinecap="round">
              <path d={`M${String(debut)} ${String(haut)} h16`} /><path d={`M${String(debut)} ${String(haut + 2.7)} h${i % 2 === 0 ? '11' : '13'}`} />
            </g>
          );
        })}
      </g>
    </>
  );
}

function Reponse({ lieu, nb, total }: { readonly lieu: ReponseDuLieu; readonly nb: number; readonly total: number }): ReactElement {
  const part = nb / Math.max(1, total);
  switch (lieu.genre) {
    case 'feu':
      return <Feu foyer={lieu.foyer} taille={lieu.taille} part={part} />;
    case 'feuilles':
      return (
        <>
          <Feu foyer={lieu.foyer} taille={lieu.taille} part={part} />
          {repartir(lieu.feuilles, total).slice(0, nb).map(([x, y], i) => (
            <g key={i} transform={`translate(${String(x)} ${String(y - (i % 2) * 5)}) rotate(${String(-18 + i * 13)})`}>
              <g className="histoire-nait" data-feuille-gardee="oui">
                <circle r="6" fill="url(#histoire-halo-feu)" opacity="0.8" />
                <path d="M0 4.6 C-5 1.6 -4 -3 0 -5.4 C4 -3 5 1.6 0 4.6 Z M0 4.6 L0 6.6" fill="#ffc93c" stroke="#7a4a12" strokeWidth="0.7" strokeLinecap="round" />
                <path d="M0 4 L0 -3.4 M0 1.4 L-2 -0.4 M0 1.4 L2 -0.4" fill="none" stroke="#7a4a12" strokeWidth="0.5" />
              </g>
            </g>
          ))}
        </>
      );
    case 'livre':
      return <Livre milieu={lieu.milieu} lutrin={lieu.lutrin} nb={nb} total={total} />;
    case 'theatre': {
      const [[x1, y1], [x2, y2]] = [en150(lieu.drap[0]), en150(lieu.drap[1])];
      return (
        <>
          <rect className="histoire-lueur" x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill="#ffe7a0" opacity={0.55 * part} />
          {repartir(lieu.rampe, total).map(([x, y], i) => (
            <g key={i} transform={`translate(${String(x)} ${String(y)})`} data-lampe={i < nb ? 'allumee' : 'eteinte'}>
              {i < nb ? <circle className="histoire-nait" r="6" fill="url(#histoire-halo-feu)" /> : null}
              <circle r="1.9" fill={i < nb ? '#fff3c4' : '#4a4f63'} stroke="#1b2440" strokeWidth="0.7" />
            </g>
          ))}
        </>
      );
    }
    case 'bassin': {
      const [x, y] = en150(lieu.milieu);
      const [cx, cy] = en150(lieu.cristal);
      return (
        <>
          <circle className="histoire-lueur" cx={cx} cy={cy} r={6 + 12 * part} fill="url(#histoire-halo-eau)" opacity={part} />
          <ellipse className="histoire-lueur" cx={x} cy={y} rx={27} ry={8} fill="url(#histoire-halo-eau)" opacity={0.75 * part} />
          {Array.from({ length: nb }, (_, i) => {
            const rx = 3.5 + (i * 20) / Math.max(1, total - 1);
            return <ellipse key={i} className="histoire-nait" data-rond="oui" cx={x} cy={y} rx={rx} ry={rx * 0.29} fill="none" stroke="#dffbff" strokeWidth="0.9" />;
          })}
        </>
      );
    }
  }
}

export function DessinsHistoire({ contenu, etat, habillage, secousse, animationsDesactivees }: {
  readonly contenu: ContenuHistoire;
  readonly etat: EtatHistoire;
  readonly habillage: string;
  /** Le rang de la dernière erreur : le lieu secoue une demi-seconde. */
  readonly secousse: number;
  readonly animationsDesactivees: boolean;
}): ReactElement {
  const trouvees = contenu.questions.filter((_, i) => (etat.etapes[i]?.finMs ?? null) !== null);
  // Un dessin par image, à sa dernière place ; le dernier venu passe devant (le hibou est DANS le nid).
  const dessins = trouvees.flatMap(({ dessin }) => (dessin === undefined ? [] : [dessin]));
  const poses = dessins.filter((dessin, i) => !dessins.slice(i + 1).some(({ asset }) => asset === dessin.asset));
  const dernier = trouvees.at(-1)?.dessin;
  const lieu = reponseDuLieu(habillage);
  return (
    <LieuDuJeu secousse={secousse} animationsDesactivees={animationsDesactivees}>
      <div className="histoire__scene-jouee" aria-hidden="true" data-reponse-du-lieu={lieu.genre} data-trouvees={String(trouvees.length)}
        data-animations={animationsDesactivees ? 'calmes' : 'vives'}>
        <svg viewBox="0 0 150 100">
          <defs><Halo id="histoire-halo-feu" couleur="#ffb347" /><Halo id="histoire-halo-eau" couleur="#7fe6ff" /></defs>
          <Reponse lieu={lieu} nb={trouvees.length} total={contenu.questions.length} />
        </svg>
        {poses.map((dessin) => (
          <img
            key={`${String(dessin.asset)}-${String(dessin.x)}-${String(dessin.bas)}`}
            data-dessin-histoire={dessin.asset}
            data-vient={dessin === dernier ? 'oui' : 'non'}
            src={urlAsset(dessin.asset)}
            alt=""
            draggable={false}
            style={{ left: `${String(dessin.x)}%`, bottom: `${String(100 - dessin.bas)}%`, width: `${String(dessin.largeur)}%` }}
          />
        ))}
      </div>
    </LieuDuJeu>
  );
}
