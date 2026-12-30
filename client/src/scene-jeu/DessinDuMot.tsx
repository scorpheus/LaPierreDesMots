/**
 * LE DESSIN D'UN MOT — partagé par `grave` et `assemble`, T88 (24 décembre 2026).
 *
 * Le contenu ne dit que le mot : cette table dit quel dessin du dépôt le montre VRAIMENT. Un mot qui n'y est
 * pas n'a pas de dessin, et le jeu ne montre jamais une image approchante (`chat-gris-table` est surtout une table ;
 * « joues » est ici le verbe jouer, pas les joues d'un visage). Une image de plus = une ligne de plus.
 */
import { useEffect } from 'react';
import type { ReactElement } from 'react';

import { urlAsset } from '../api/client.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { Place } from './LieuDuJeu.js';
import type { PointDuLieu } from './LieuDuJeu.js';
import { Gravure } from './gravures.js';
import type { NomDeGravure } from './gravures.js';
import './dessins.css';

type Dessin =
  /** Une découpe sans fond, posée telle quelle. */
  | { readonly image: string; readonly fois?: 2 }
  /** Une carte illustrée, avec son fond clair : elle garde un cadre. */
  | { readonly carte: string; readonly fois?: 2 }
  | { readonly gravure: NomDeGravure; readonly fois?: 2 };

const decoupe = (nom: string): Dessin => ({ image: `assets/decoupes/${nom}.webp` });
const carte = (nom: string): Dessin => ({ carte: `assets/cartes/${nom}.png` });

const DESSINS: Readonly<Record<string, Dessin>> = {
  ballon: decoupe('ballon'), cadeau: decoupe('cadeau'), cartable: decoupe('cartable'),
  citron: decoupe('citron'), cochon: decoupe('cochon'), gâteau: decoupe('gateau-fete'), lapin: decoupe('lapin'),
  tomate: decoupe('tomate'), agneau: decoupe('agneau'), barbe: decoupe('barbe'), bol: decoupe('bol'), chemin: decoupe('chemin'),
  danse: decoupe('danse'), domino: decoupe('domino'), dos: decoupe('dos'), lavabo: decoupe('lavabo'), moto: decoupe('moto'),
  moulin: decoupe('moulin'), moustique: decoupe('moustique'), mouton: decoupe('mouton'), noix: decoupe('noix'), papier: decoupe('papier'),
  poule: decoupe('poule'), sardine: decoupe('sardine'), savon: decoupe('savon'), serpent: decoupe('serpent'), sirène: decoupe('sirene'),
  télé: decoupe('tele'), tortue: decoupe('tortue'), vélo: decoupe('velo'), radis: { image: 'assets/jardin/objet-radis.webp' },
  chevaux: { ...decoupe('cheval'), fois: 2 }, pommes: { ...carte('cite/pomme-panier'), fois: 2 },
  bille: carte('volcan/bille'), dame: carte('cite/maitresse'), dauphin: carte('volcan/dauphin'), école: carte('cite/ecole'),
  famille: carte('volcan/famille'), fille: carte('volcan/fille'), jardin: carte('marais/jardin'), matin: carte('marais/matin'),
  quille: carte('volcan/quille'),
  balle: { gravure: 'balle' }, banc: { gravure: 'banc' }, bateau: { gravure: 'bateau' }, bateaux: { gravure: 'bateau', fois: 2 },
  bus: { gravure: 'bus' }, cabane: { gravure: 'cabane' }, chat: { gravure: 'chat' }, chapeau: { gravure: 'chapeau' },
  drapeau: { gravure: 'drapeau' }, jupe: { gravure: 'jupe' }, maison: { gravure: 'toit' }, pic: { gravure: 'pic' },
  pied: { gravure: 'pied' }, rideau: { gravure: 'rideau' }, robe: { gravure: 'robe' },
  tapis: { gravure: 'tapis' }, toit: { gravure: 'toit' }, ville: { gravure: 'ville' },
};

export const MOTS_DESSINES: readonly string[] = Object.keys(DESSINS);
export const aUnDessin = (mot: string): boolean => Object.hasOwn(DESSINS, mot);

export const fichierDe = (mot: string): string | null => {
  const dessin = aUnDessin(mot) ? DESSINS[mot] : undefined;
  if (dessin === undefined || 'gravure' in dessin) return null;
  return 'image' in dessin ? dessin.image : dessin.carte;
};

/** Une réussite dure moins d'une seconde : son image doit être là avant. */
export function usePrechargerDessins(mots: readonly string[]): void {
  const liste = mots.join('|');
  useEffect(() => {
    for (const mot of liste.split('|')) {
      const fichier = fichierDe(mot);
      if (fichier !== null) new Image().src = urlAsset(fichier);
    }
  }, [liste]);
}

function UnDessin({ dessin }: { readonly dessin: Dessin }): ReactElement {
  if ('gravure' in dessin) return <Gravure nom={dessin.gravure} />;
  const estCarte = 'carte' in dessin;
  return (
    <img className={estCarte ? 'dessin-du-mot__carte' : 'dessin-du-mot__image'} alt="" draggable={false}
      src={urlAsset(estCarte ? dessin.carte : dessin.image)} />
  );
}

/**
 * Le dessin du mot, gris comme la pierre ou vivant. Sans dessin : rien, à l'appelant de montrer autre chose.
 * Il ne se nomme jamais aux lecteurs d'écran : ce serait donner le mot.
 */
export function DessinDuMot({ mot, vivant }: { readonly mot: string; readonly vivant: boolean }): ReactElement | null {
  const dessin = aUnDessin(mot) ? DESSINS[mot] : undefined;
  if (dessin === undefined) return null;
  return (
    <span className="dessin-du-mot" data-dessin-du-mot={vivant ? 'vivant' : 'pierre'} data-fois={String(dessin.fois ?? 1)} aria-hidden="true">
      <UnDessin dessin={dessin} />
      {dessin.fois === 2 ? <UnDessin dessin={dessin} /> : null}
    </span>
  );
}

/** Les mots déjà trouvés restent dans le lieu, en petit : il se peuple. Un mot sans dessin reste écrit. */
export function Souvenirs({ mots, places, largeur }: {
  readonly mots: readonly string[];
  readonly places: readonly PointDuLieu[];
  readonly largeur: number;
}): ReactElement {
  return (
    <>
      {mots.slice(0, places.length).map((mot, rang) => {
        const point = places[rang];
        if (point === undefined) return null;
        return (
          <Place key={mot} point={point} ancre="pied" className="souvenir-du-mot" data-souvenir={mot}
            {...(aUnDessin(mot) ? { largeur } : {})}>
            {aUnDessin(mot) ? <DessinDuMot mot={mot} vivant /> : <span className="mot-garde"><TexteColore texte={mot} /></span>}
          </Place>
        );
      })}
    </>
  );
}
