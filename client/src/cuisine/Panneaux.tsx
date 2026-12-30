/** Les panneaux de la cuisine : servir, regarder son ami goûter, l'étagère et le livre de recettes. */
import { useState, type ReactElement } from 'react';
import type { Compagnon } from '@pierre/partage';
import { PLAT_PREFERE, RECETTES, ingredientsPour, recetteDuCode, type CodeConvive, type EtatCuisine, type Recette } from '@pierre/partage/cuisine';
import type { CodeEspece } from '@pierre/partage/jardin';
import { PortraitDeGobi, type StadeAffiche } from '../composants/Gobi.js';
import { Panneau } from '../composants/Panneau.js';
import { SpriteCompagnon } from '../composants/SpriteCompagnon.js';
import { Vignette, saitBouger, type Geste } from '../composants/gestes/Gestes.js';
import { urlAsset } from '../api/client.js';
import type { Pouvoirs } from '../composants/pouvoirs/use-pouvoirs.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { DessinRecette, Ingredient, imageDuPlat } from './dessins.js';
import { TEXTES_CUISINE, mineDe, phraseDeGout, questionDeGout } from './textes.js';

export interface Convive { readonly code: CodeConvive; readonly nom: string; readonly ami: Compagnon | null }
export interface Tablee { readonly convives: readonly Convive[]; readonly stadeGobi: StadeAffiche; readonly pouvoirs: Pouvoirs }

function Portrait({ convive, tablee, pouvoir, geste }: { readonly convive: Convive; readonly tablee: Tablee; readonly pouvoir: Pouvoirs[CodeConvive]; readonly geste?: Geste | undefined }): ReactElement {
  return <span className="cuisine-portrait">{convive.ami === null ? <PortraitDeGobi stade={tablee.stadeGobi} pouvoir={pouvoir} />
    : <SpriteCompagnon code={convive.ami.code} assetStatique={String(convive.ami.asset)} pouvoir={pouvoir} geste={geste} />}</span>;
}
/** L'ami peint pendant qu'il mange (images du parent, 30 déc. 2026). */
export const imageQuiMange = (code: CodeConvive): string => `assets/cuisine/mange/${code}.webp`;
/** Gobi y porte sa crête de cristaux : à un autre stade, il garde son portrait, il ne gagne ni ne perd rien. */
const STADES_DE_L_IMAGE: readonly StadeAffiche[] = ['crete', 'couronne'];
const GESTES = { mange: 'mange', miam: 'miam', grimace: 'grimace', fete: 'bravo' } as const satisfies Readonly<Record<string, Geste>>;

const Coeur = (): ReactElement => <svg className="cuisine-coeur" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C3 14 1 10 2.500 6.500C4.500 2 10 2.500 12 6.500C14 2.500 19.500 2 21.500 6.500C23 10 21 14 12 21Z" fill="#ff5d8f" stroke="#1b2440" strokeWidth="1.800" /></svg>;

/** Le plat est prêt : on le regarde, et on choisit qui le goûte. Fermer le pose sur l'étagère. */
export function Servir({ recette, nouvelle, tablee, preferesTrouves, surDonner, surGarder }: {
  readonly recette: Recette;
  readonly nouvelle: boolean;
  readonly tablee: Tablee;
  readonly preferesTrouves: readonly CodeConvive[];
  readonly surDonner: (convive: Convive) => void;
  readonly surGarder: () => void;
}): ReactElement {
  return (
    <Panneau nom="servir" titre={mineDe(recette).nom} surFermer={surGarder} className="cuisine-servir">
      <div className="cuisine-plat" data-sorte={recette.sorte}>
        <i className="cuisine-plat__rayons" aria-hidden="true" /><DessinRecette recette={recette} /><Vignette nom="nuage" className="cuisine-plat__nuage" />
        {nouvelle ? <Vignette nom="etoiles" className="cuisine-plat__etoiles" /> : null}
        {nouvelle ? <b className="cuisine-nouvelle">Nouvelle recette !</b> : null}
      </div>
      <p className="cuisine-question"><TexteColore texte={questionDeGout(recette)} /></p>
      <div className="cuisine-convives" data-nombre={String(tablee.convives.length)}>
        {tablee.convives.map((convive) => (
          <button key={convive.code} type="button" className="cible cuisine-convive" data-convive={convive.code} onClick={() => { surDonner(convive); }}>
            <Portrait convive={convive} tablee={tablee} pouvoir={tablee.pouvoirs[convive.code]} /><span>{convive.nom}</span>
            {preferesTrouves.includes(convive.code) && PLAT_PREFERE[convive.code] === recette.code ? <Coeur /> : null}
          </button>
        ))}
      </div>
      <button type="button" className="cible cuisine-garder" data-garder="oui" onClick={surGarder}>Garder sur l’étagère</button>
    </Panneau>
  );
}

const COEURS = [[12, 0], [30, 380], [52, 160], [72, 520], [88, 260]] as const;

/** L'ami mange d'abord, puis il réagit : le pouvoir n'arrive qu'à la dernière gorgée. */
export function Gouter({ recette, convive, tablee, avant, calme, surGoute, surFermer, surCampement }: {
  readonly recette: Recette;
  readonly convive: Convive;
  readonly tablee: Tablee;
  /** Le pouvoir que l'ami portait déjà. */
  readonly avant: Pouvoirs[CodeConvive];
  readonly calme: boolean;
  readonly surGoute: () => void;
  readonly surFermer: () => void;
  readonly surCampement: () => void;
}): ReactElement {
  const [fini, fixerFini] = useState(calme);
  const finir = (): void => { fixerFini(true); surGoute(); };
  const prefere = PLAT_PREFERE[convive.code] === recette.code;
  const humeur = !fini ? 'mange' : recette.effet !== null ? 'pouvoir' : prefere ? 'fete' : recette.sorte === 'drole' ? 'grimace' : 'miam';
  const pouvoir = fini && recette.effet !== null ? recette.effet : avant;
  // Qui n'a pas de planche, ou ne doit pas bouger, mange sur son image.
  const surImage = pouvoir === undefined && recette.effet === null && (humeur === 'mange' || humeur === 'miam')
    && (convive.ami === null ? STADES_DE_L_IMAGE.includes(tablee.stadeGobi) : calme || !saitBouger(convive.code));
  return (
    <Panneau nom="gouter" titre={mineDe(recette).nom} surFermer={surFermer} className="cuisine-gouter">
      <div className="cuisine-scene-gout" data-humeur={humeur} data-recette={recette.code}>
        {surImage ? <span className="cuisine-portrait"><img src={urlAsset(imageQuiMange(convive.code))} alt="" draggable={false} data-mange={convive.code} /></span>
          : <Portrait key={recette.effet !== null && fini ? 'apres' : 'avant'} convive={convive} tablee={tablee} pouvoir={pouvoir}
              geste={recette.effet !== null || humeur === 'pouvoir' ? undefined : GESTES[humeur]} />}
        {fini ? null : <span className="cuisine-bouchees" onAnimationEnd={(e) => { if (e.target === e.currentTarget) finir(); }}><DessinRecette recette={recette} /></span>}
        {humeur !== 'fete' && humeur !== 'miam' ? null : (
          <span className="cuisine-coeurs" aria-hidden="true">{COEURS.slice(0, prefere ? 5 : 2).map(([x, retard]) => <i key={x} style={{ left: `${String(x)}%`, animationDelay: `${String(retard)}ms` }}><Coeur /></i>)}</span>)}
        {humeur !== 'grimace' ? null : (
          <span className="cuisine-souffles" aria-hidden="true">{[18, 78, 30, 66].map((x, rang) => <i key={x} style={{ left: `${String(x)}%`, animationDelay: `${String(rang * 260)}ms` }} />)}</span>)}
      </div>
      <p className="cuisine-phrase" aria-live="polite">{fini ? <TexteColore texte={phraseDeGout(recette, convive.nom, prefere)} /> : '\u00a0'}</p>
      <div className="cuisine-suite">
        <button type="button" className="cible cible-appel" data-encore="oui" onClick={surFermer}>Encore une recette</button>
        {recette.effet === null ? null : <button type="button" className="cible" data-voir-campement="oui" onClick={surCampement}>Voir au campement</button>}
      </div>
    </Panneau>
  );
}

/** Ce qui est prêt et attend un ami. */
export function Etagere({ etat, surPrendre, surFermer }: { readonly etat: EtatCuisine; readonly surPrendre: (recette: Recette) => void; readonly surFermer: () => void }): ReactElement {
  const pretes = RECETTES.filter(({ code }) => (etat.etagere[code] ?? 0) > 0);
  return (
    <Panneau nom="etagere" titre={pretes.length === 0 ? TEXTES_CUISINE.etagereVide : TEXTES_CUISINE.etagere} surFermer={surFermer} taille={pretes.length > 8 ? 'grand' : 'petit'}>
      <div className="cuisine-planches">
        {pretes.length > 0 ? null : <img className="cuisine-bol-fini" src={urlAsset(imageDuPlat('bol-fini'))} alt="" draggable={false} />}
        {pretes.map((recette) => (
          <button key={recette.code} type="button" className="cible cuisine-pret" data-pret={recette.code} onClick={() => { surPrendre(recette); }}>
            <DessinRecette recette={recette} /><span><TexteColore texte={mineDe(recette).nom} /></span>
            {etat.etagere[recette.code] === 1 ? null : <b className="cuisine-pastille">{etat.etagere[recette.code]}</b>}
          </button>
        ))}
      </div>
    </Panneau>
  );
}

function Page({ recette, etat, tablee, surRefaire }: { readonly recette: Recette; readonly etat: EtatCuisine; readonly tablee: Tablee; readonly surRefaire: (ingredients: readonly [CodeEspece, CodeEspece]) => void }): ReactElement {
  const connue = etat.connues.includes(recette.code), ingredients = ingredientsPour(recette, etat.panier);
  const { nom } = mineDe(recette);
  const amateur = tablee.convives.find(({ code }) => etat.preferesTrouves.includes(code) && PLAT_PREFERE[code] === recette.code);
  const a = (espece: CodeEspece, nombre: number): string => (etat.panier[espece] ?? 0) >= nombre ? 'cuisine-duo__la' : 'cuisine-duo__manque';
  const contenu = <>
    <DessinRecette recette={recette} className={connue ? '' : 'plat--ombre'} />
    <span className="cuisine-page__nom">{connue ? <TexteColore texte={nom} /> : TEXTES_CUISINE.aTrouver}</span>
    <span className="cuisine-duo" aria-hidden="true">
      {recette.premier === null ? <b>{connue ? '✿' : '?'}</b> : connue ? <Ingredient espece={recette.premier} className={a(recette.premier, 1)} /> : <b>?</b>}
      <b>+</b><Ingredient espece={recette.second} className={a(recette.second, recette.premier === recette.second ? 2 : 1)} />
    </span>
    {amateur === undefined ? null : <span className="cuisine-amateur"><img src={urlAsset(imageQuiMange(amateur.code))} alt="" draggable={false} /><Coeur /></span>}
  </>;
  return connue && ingredients !== null
    ? <button type="button" className="cible cuisine-page" data-page={recette.code} data-connue="oui" aria-label={`${nom} : la refaire`} onClick={() => { surRefaire(ingredients); }}>{contenu}</button>
    : <div className="cuisine-page" data-page={recette.code} data-connue={connue ? 'oui' : 'non'}>{contenu}</div>;
}

const CHAPITRES: readonly { readonly titre: string; readonly recettes: readonly Recette[] }[] = [
  { titre: 'Les plats : deux légumes', recettes: RECETTES.filter(({ effet }) => effet === null) },
  { titre: 'Les potions : deux fleurs', recettes: RECETTES.filter(({ sorte }) => sorte === 'pouvoir') },
  { titre: 'Les potions ratées : une fleur et un légume', recettes: RECETTES.filter(({ sorte }) => sorte === 'farce') },
];

export function Livre({ etat, tablee, surRefaire, surFermer }: { readonly etat: EtatCuisine; readonly tablee: Tablee; readonly surRefaire: (ingredients: readonly [CodeEspece, CodeEspece]) => void; readonly surFermer: () => void }): ReactElement {
  const trouvees = etat.connues.filter((code) => recetteDuCode(code) !== null).length;
  return (
    <Panneau nom="livre" titre={`${TEXTES_CUISINE.livre} : ${String(trouvees)} sur ${String(RECETTES.length)}`} surFermer={surFermer} taille="grand">
      {CHAPITRES.map(({ titre, recettes }) => (
        <section key={titre} className="cuisine-chapitre">
          <h3><TexteColore texte={titre} /></h3>
          <div className="cuisine-pages">{recettes.map((recette) => <Page key={recette.code} recette={recette} etat={etat} tablee={tablee} surRefaire={surRefaire} />)}</div>
        </section>
      ))}
    </Panneau>
  );
}
