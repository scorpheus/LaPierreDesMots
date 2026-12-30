// L'histoire du début (T70) : trois scènes où l'enfant touche, et qui finit sur la carte.
//
// Quatre règles tiennent toujours :
//  1. PASSABLE DÈS LE PREMIER RENDU (D35, point 3) : la sortie est dans le DOM à t = 0.
//  2. AUCUN ÉTAT SANS ISSUE : séquence absente, illisible ou en chemin, une prise fait sortir.
//  3. RIEN N'AVANCE TOUT SEUL (R19) : ni minuteur, ni enchaînement. Seul le lecteur sait quand il a lu.
//  4. L'écran ne sait pas si c'est une première ou une relecture : il joue, puis rend la main.
//
// Le décor bouge, le texte jamais : les phrases sont posées sur le parchemin, sous le dessin.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import { PASSABLE_DES_MS, sequenceDuDocument } from '@pierre/partage/ouverture';
import type { MotAReparer, SequenceOuverture, TableauOuverture } from '@pierre/partage/ouverture';

import { lireMonde, urlAsset } from '../api/client.js';
import { PortraitDeGobi } from '../composants/Gobi.js';
import { useEtatJeu, useServices } from '../etat/services.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { LIEUX_CARTE } from '../monde/carte/modele.js';
import { eclatDeRegion } from '../monde/eclats.js';
import { IMAGE_CAMPEMENT_COUCHE, IMAGE_CAMPEMENT_DEBOUT } from '../monde/campement/decor.js';
import { IMAGE_MONDE_COULEURS, IMAGE_PIERRE_BRISEE, IMAGE_TROIS_MOTS } from '../monde/images-monde.js';
import '../styles/ouverture.css';

/** Le document de contenu, relatif à `contenu/`. */
const CHEMIN_SEQUENCE = 'monde/ouverture.json';

const image = (chemin: string): string => `url("${urlAsset(chemin)}")`;
const enStyle = (style: Readonly<Record<string, string>>): CSSProperties => style as CSSProperties;

/** Le morceau du dessin de chaque mot : où regarder, de 0 à 1, et la fenêtre qui reprend ses couleurs. */
const MORCEAU: Readonly<Record<MotAReparer['mot'], Readonly<{ readonly regard: number; readonly fenetre: string }>>> = {
  arbre: { regard: 0.19, fenetre: 'radial-gradient(ellipse 24% 42% at 19% 48%, #000 70%, transparent 100%)' },
  oiseau: { regard: 0.59, fenetre: 'radial-gradient(ellipse 15% 23% at 59% 22%, #000 66%, transparent 100%)' },
  maison: { regard: 0.81, fenetre: 'radial-gradient(ellipse 28% 34% at 81% 57%, #000 72%, transparent 100%)' }
};

/** Où brillent les six Éclats, en pour cent de la Pierre, du côté de leur lieu sur la carte. Tous tiennent à l'écran, téléphone compris. */
const AUTOUR_DE_LA_PIERRE: readonly (readonly [number, number])[] = [[-12, 4], [112, 86], [124, 45], [112, 4], [-12, 86], [-24, 45]];

export interface ProprietesEcranOuverture {
  /** Injectée par les tests ; chargée depuis `contenu/monde/ouverture.json` sinon. */
  readonly sequence?: SequenceOuverture | null;
  /** Rend la main. `passee` : l'enfant a sauté le récit. L'information sert au parent seulement. */
  readonly surFin?: (passee: boolean) => void;
}

interface ProprietesScene {
  readonly tableau: TableauOuverture;
  readonly rang: number;
  readonly surSuite: () => void;
}

export function EcranOuverture({ sequence: sequenceInjectee = null, surFin }: ProprietesEcranOuverture = {}): ReactElement {
  const animationsDesactivees = useEtatJeu((etat) => etat.animationsDesactivees);
  const [sequence, fixerSequence] = useState<SequenceOuverture | null>(sequenceInjectee);
  const [indice, fixerIndice] = useState(0);
  /** `surFin` n'est appelé qu'une fois, même si deux gestes se croisent. */
  const termine = useRef(false);

  useEffect(() => {
    if (sequenceInjectee !== null) {
      fixerSequence(sequenceInjectee);
      return;
    }
    let vivant = true;
    void fetch(urlAsset(CHEMIN_SEQUENCE), { headers: { Accept: 'application/json' } })
      .then(async (reponse) => (reponse.ok ? sequenceDuDocument(await reponse.json()) : null))
      // Un récit manquant est une déception ; un écran figé serait une impasse.
      .catch(() => null)
      .then((lue) => { if (vivant) fixerSequence(lue); });
    return () => { vivant = false; };
  }, [sequenceInjectee]);

  const tableaux = sequence?.tableaux ?? [];
  const tableau = tableaux[indice] ?? null;
  const finir = useCallback((passee: boolean): void => {
    if (termine.current) return;
    termine.current = true;
    surFin?.(passee);
  }, [surFin]);
  const suite = (): void => { if (indice >= tableaux.length - 1) finir(false); else fixerIndice(indice + 1); };
  const scene = tableau === null ? null : { tableau, rang: indice, surSuite: suite };

  return (
    <main
      data-ecran="ouverture"
      data-passable-des-ms={String(PASSABLE_DES_MS)}
      data-tableau-courant={tableau === null ? 'aucun' : tableau.code}
      data-calme={animationsDesactivees ? 'oui' : 'non'}
      className="ecran-ouverture"
    >
      <h1 className="ouverture-titre">La Pierre des Mots</h1>
      {scene === null ? <>
        <div className="ouverture-toile" />
        <section className="ouverture-recit">
          <p>L’histoire arrive. Tu peux déjà partir jouer.</p>
          <button type="button" className="cible ouverture-bt" data-suite="ouverture" onClick={() => finir(false)}>On y va&nbsp;!</button>
        </section>
      </> : scene.tableau.code === 'pierre' ? <ScenePierre key="pierre" {...scene} />
        : scene.tableau.code === 'mots' ? <SceneMots key="mots" {...scene} />
          : <SceneGobi key="gobi" {...scene} />}
      <div className="ouverture-haut">
        {indice === 0 || tableau === null ? <span /> : <button type="button" className="cible ouverture-bt ouverture-bt--petit" data-retour="ouverture" aria-label="Revoir le tableau précédent" onClick={() => fixerIndice(indice - 1)}>
          <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M24 7 11 20l13 13" fill="none" stroke="var(--trait)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>}
        {tableau === null ? null : <button type="button" className="cible ouverture-bt ouverture-bt--petit" data-passer="ouverture" aria-label="Passer l’histoire et partir jouer" onClick={() => finir(true)}>Passer</button>}
      </div>
    </main>
  );
}

/** Le bandeau de lecture : parchemin, Andika, rien n'y bouge. Un lecteur d'écran entend chaque nouvelle phrase. */
function Recit({ tableau, rang, texte, geste = null, surSuite = null, libelleSuite = tableau.suite, children }: {
  readonly tableau: TableauOuverture;
  readonly rang: number;
  readonly texte: string | null;
  readonly geste?: string | null;
  readonly surSuite?: (() => void) | null;
  readonly libelleSuite?: string;
  readonly children?: ReactNode;
}): ReactElement {
  return <section className="ouverture-recit" data-lecture="oui">
    <div aria-live="polite" className="ouverture-recit__phrases">
      {texte === null ? null : <p data-texte-tableau={tableau.code}><TexteColore texte={texte} /></p>}
      {geste === null ? null : <p className="ouverture-recit__geste" data-geste-tableau={tableau.code}><TexteColore texte={geste} /></p>}
    </div>
    {children}
    {surSuite === null ? null : <button type="button" className="cible ouverture-bt" data-suite="ouverture" onClick={surSuite}>{libelleSuite.replace(/ (?=[!?])/gu, '\u00A0')}</button>}
    <div className="ouverture-points" data-progression-ouverture={String(rang + 1)} aria-hidden="true">{[0, 1, 2].map((point) => <i key={point} data-passe={point <= rang ? 'oui' : 'non'} />)}</div>
  </section>;
}

/** 1. La Pierre est déjà brisée, un vent gris est passé. L'enfant la touche : elle brille, et les six Éclats répondent de loin (T104). */
function ScenePierre({ tableau, rang, surSuite }: ProprietesScene): ReactElement {
  const { retour } = useServices();
  const [aidee, fixerAidee] = useState(false);
  return <>
    <div className="ouverture-toile ouverture-toile--pierre" data-aidee={aidee ? 'oui' : 'non'}>
      <div className="ouverture-pierre__image" data-cadre="carte" data-gris="oui" style={{ backgroundImage: image(IMAGE_MONDE_COULEURS) }} />
      <div className="ouverture-pierre__image ouverture-couleurs" data-cadre="carte" data-visible={aidee ? 'oui' : 'non'} style={{ backgroundImage: image(IMAGE_MONDE_COULEURS) }} />
      <div className="ouverture-pierre__image" data-cadre="pierre" style={{ backgroundImage: image(IMAGE_PIERRE_BRISEE) }} />
      <div className="ouverture-pierre__prise">
        {LIEUX_CARTE.map((lieu, rang) => <img key={String(lieu.code)} src={urlAsset(eclatDeRegion(String(lieu.code)).asset)} alt="" draggable={false} className="ouverture-pierre__eclat"
          style={enStyle({
            left: `${String(AUTOUR_DE_LA_PIERRE[rang]![0])}%`, top: `${String(AUTOUR_DE_LA_PIERRE[rang]![1])}%`
          })} />)}
        {aidee ? null : <button type="button" className="ouverture-toucher" style={{ minBlockSize: 'var(--cible-min)' }} data-toucher="pierre" aria-label="Toucher la Pierre"
          onClick={() => { fixerAidee(true); void retour.palierFranchi('rare'); }} />}
      </div>
    </div>
    <Recit tableau={tableau} rang={rang} texte={aidee ? tableau.apres : tableau.texte} geste={aidee ? null : tableau.geste} surSuite={aidee ? surSuite : null} />
  </>;
}

/** 2. Trois mots en morceaux : l'enfant les répare, et chaque dessin reprend ses couleurs. */
function SceneMots({ tableau, rang, surSuite }: ProprietesScene): ReactElement {
  const { retour } = useServices();
  const [rangMot, fixerRangMot] = useState(0);
  const [posees, fixerPosees] = useState(0);
  const [aRevoir, fixerARevoir] = useState(false);
  const mot = tableau.mots[rangMot] ?? null;
  const repare = mot !== null && posees === mot.syllabes.length;
  const dernier = rangMot === tableau.mots.length - 1;
  const poser = (syllabe: number, bouton: HTMLElement): void => {
    if (mot === null) return;
    fixerARevoir(syllabe !== posees);
    if (syllabe !== posees) { void retour.depotRefuse(); return; }
    fixerPosees(posees + 1);
    const { left, top, width, height } = bouton.getBoundingClientRect();
    void retour.depotCorrect({ origine: [left + width / 2, top + height / 2], serie: 0 });
    if (posees + 1 === mot.syllabes.length) void retour.palierFranchi('etoile');
  };
  return <>
    <div className="ouverture-toile">
      <div className="ouverture-plan" style={enStyle({ '--regard': String(mot === null ? 0.5 : MORCEAU[mot.mot].regard) })}>
        <div className="ouverture-plan__image" data-gris="oui" style={{ backgroundImage: image(IMAGE_TROIS_MOTS) }} />
        {tableau.mots.map((entree, index) => <div key={entree.mot} className="ouverture-plan__image ouverture-couleurs" data-morceau={entree.mot}
          data-visible={index < rangMot || (index === rangMot && repare) ? 'oui' : 'non'} style={{ backgroundImage: image(IMAGE_TROIS_MOTS), maskImage: MORCEAU[entree.mot].fenetre }} />)}
        <div className="ouverture-plan__image ouverture-couleurs" data-visible={mot === null ? 'oui' : 'non'} style={{ backgroundImage: image(IMAGE_TROIS_MOTS) }} />
      </div>
    </div>
    {mot === null ? <Recit tableau={tableau} rang={rang} texte={tableau.apres} surSuite={surSuite} />
      : repare ? <Recit tableau={tableau} rang={rang} texte={`C’est ${mot.avecArticle} ! Regarde, ses couleurs reviennent.`}
        surSuite={() => { fixerRangMot(rangMot + 1); fixerPosees(0); fixerARevoir(false); }} libelleSuite={dernier ? 'Regarde !' : 'Encore un mot'} />
        : <Recit tableau={tableau} rang={rang} texte={aRevoir ? null : rangMot === 0 ? tableau.texte : 'Répare encore ce mot.'} geste={aRevoir ? tableau.geste : null}>
          <div className="ouverture-atelier" data-mot-a-reparer={mot.mot}>
            <div className="ouverture-syllabes" aria-hidden="true">{mot.syllabes.map((syllabe, index) => <span key={syllabe} className="ouverture-case" data-case={index < posees ? 'posee' : index === posees ? 'ici' : 'apres'}>{index < posees ? syllabe : ''}</span>)}</div>
            <div className="ouverture-syllabes">{mot.ordre.map((syllabe) => <button key={`${mot.mot}-${String(syllabe)}`} type="button" className="cible ouverture-tuile" data-syllabe-a-poser={String(syllabe)}
              data-posee={syllabe < posees ? 'oui' : 'non'} disabled={syllabe < posees} onClick={(evenement) => poser(syllabe, evenement.currentTarget)}>{mot.syllabes[syllabe]}</button>)}</div>
          </div>
        </Recit>}
  </>;
}

/** 3. Gobi, tel qu'il est aujourd'hui dans la partie de l'enfant. On lui dit bonjour, et on y va. */
function SceneGobi({ tableau, rang, surSuite }: ProprietesScene): ReactElement {
  const { retour } = useServices();
  const profil = useEtatJeu((etat) => etat.profil);
  const monde = useQuery({
    queryKey: ['monde', profil === null ? null : String(profil.id)],
    queryFn: () => {
      if (profil === null) throw new Error('Monde demandé sans profil choisi.');
      return lireMonde(profil.id);
    },
    enabled: profil !== null
  });
  const [bonjours, fixerBonjours] = useState(0);
  const salue = bonjours > 0;
  return <>
    <div className="ouverture-toile" data-scene-gobi="oui">
      <div className="ouverture-campement" style={enStyle({ '--couche': image(IMAGE_CAMPEMENT_COUCHE), '--debout': image(IMAGE_CAMPEMENT_DEBOUT) })} />
      <button type="button" className="ouverture-gobi" style={{ minBlockSize: 'var(--cible-min)' }} data-toucher="gobi" aria-label="Toucher Gobi"
        onClick={() => { fixerBonjours(bonjours + 1); void retour.palierFranchi('etoile'); }}>
        <span key={bonjours} className="ouverture-gobi__dessin" data-saute={salue ? 'oui' : 'non'}><PortraitDeGobi stade={monde.data?.gobi.stade ?? (monde.isFetching ? null : 'oeuf')} /></span>
      </button>
    </div>
    <Recit tableau={tableau} rang={rang} texte={salue ? tableau.apres : tableau.texte} geste={salue ? null : tableau.geste} surSuite={salue ? surSuite : null} />
  </>;
}
