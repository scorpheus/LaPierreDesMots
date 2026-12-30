/**
 * LA CUISINE DU CAMPEMENT. Contrat : Docs/cuisine-construction-2026-12-30.md.
 *
 * Deux récoltes du jardin sautent dans le chaudron, la cuillère fait trois tours, et il en sort toujours quelque
 * chose : un plat, un pouvoir ou une farce, qu'un ami goûte tout de suite ou plus tard. Rien ne se rate.
 */
import { useCallback, useRef, useState, type ReactElement } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { EtatMonde, Profil } from '@pierre/partage';
import { CODES_ESPECES, type CodeEspece } from '@pierre/partage/jardin';
import { recetteDe, type PortApiCuisine, type Recette } from '@pierre/partage/cuisine';
import { ROLE_QUESTION } from '../activite/Question.js';
import { apiCuisine, lireMonde, urlAsset } from '../api/client.js';
import { EnteteActivite } from '../composants/activite/EnteteActivite.js';
import { CLE_CUISINE, parConvive, type Pouvoirs } from '../composants/pouvoirs/use-pouvoirs.js';
import { useEtatJeu, useServices } from '../etat/services.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { Chaudron, type Flottant } from './Chaudron.js';
import { DessinEtagere, DessinLivre, Ingredient } from './dessins.js';
import { Etagere, Gouter, Livre, Servir, type Convive, type Tablee } from './Panneaux.js';
import { TEINTES, TEXTES_CUISINE, UN_INGREDIENT, mineDe } from './textes.js';
import { useCuisine } from './use-cuisine.js';
import '../styles/activites.css';
import './cuisine.css';

export interface ProprietesEcranCuisine {
  readonly profil: Pick<Profil, 'id'>;
  readonly api?: PortApiCuisine;
  /** Injecté par les tests ; chargé sinon. */
  readonly monde?: EtatMonde | null;
  readonly surRetour: () => void;
  readonly surJardin: () => void;
}
type Vue = { readonly nom: 'pot' | 'livre' | 'etagere' }
  | { readonly nom: 'servir'; readonly recette: Recette; readonly nouvelle: boolean }
  | { readonly nom: 'gouter'; readonly recette: Recette; readonly convive: Convive; readonly avant: Pouvoirs[Convive['code']] };

const TOURS = 3;
const POT: Vue = { nom: 'pot' };
const BOUILLON = '#a9d6de';

export function EcranCuisine({ profil, api = apiCuisine, monde: mondeInjecte = null, surRetour, surJardin }: ProprietesEcranCuisine): ReactElement {
  const services = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const file = useQueryClient();
  const idProfil = String(profil.id);
  const { etat, probleme, occupee, poser, reessayer } = useCuisine(idProfil, api, services.horloge);
  const requeteMonde = useQuery({ queryKey: ['monde', idProfil], queryFn: () => lireMonde(profil.id), enabled: mondeInjecte === null });
  const monde = mondeInjecte ?? requeteMonde.data ?? null;
  const [flottants, fixerFlottants] = useState<readonly Flottant[]>([]);
  const [tours, fixerTours] = useState(0);
  const [vue, fixerVue] = useState<Vue>(POT);
  const numero = useRef(0);
  const place = useRef<HTMLDivElement>(null);

  const dedans = (espece: CodeEspece): number => flottants.filter((f) => f.espece === espece).length;
  const reste = (espece: CodeEspece): number => (etat?.panier[espece] ?? 0) - dedans(espece);
  const vide = CODES_ESPECES.every((espece) => reste(espece) <= 0);
  const especes = flottants.map((f) => f.espece);
  const [une, deux] = especes;
  const recette = une === undefined || deux === undefined ? null : recetteDe(une, deux);

  const mettre = (espece: CodeEspece, depuis?: Element): void => {
    if (flottants.length >= 2 || reste(espece) <= 0) return;
    const but = place.current?.getBoundingClientRect(), source = depuis?.getBoundingClientRect();
    const depart = but === undefined || source === undefined ? [0, 0] as const
      : [source.left + source.width / 2 - but.left - but.width / 2, source.top + source.height / 2 - but.top - but.height * 0.36] as const;
    numero.current += 1;
    fixerFlottants([...flottants, { cle: numero.current, espece, depart }]);
    void services.retour.depotCorrect({ origine: [0, 0], serie: flottants.length + 1 });
  };
  const vider = useCallback((): void => { fixerFlottants([]); fixerTours(0); }, []);
  const remuer = (): void => {
    if (recette === null || une === undefined || deux === undefined || tours >= TOURS) return;
    fixerTours(tours + 1);
    void services.retour.depotCorrect({ origine: [0, 0], serie: tours + 3 });
    if (tours + 1 < TOURS) return;
    const nouvelle = etat?.connues.includes(recette.code) === false;
    poser({ geste: 'cuisiner', premier: une, second: deux }, () => {
      vider();
      fixerVue({ nom: 'servir', recette, nouvelle });
      void services.retour.palierFranchi(nouvelle ? 'intermediaire' : 'etoile');
    });
  };
  const donner = (choix: Recette, convive: Convive): void => {
    const avant = etat === null ? undefined : parConvive(etat.pouvoirs)[convive.code];
    poser({ geste: 'donner', recette: choix.code, convive: convive.code }, () => {
      fixerVue({ nom: 'gouter', recette: choix, convive, avant });
      // Le campement et la carte montrent le pouvoir dès qu'on y revient.
      void file.invalidateQueries({ queryKey: [CLE_CUISINE, idProfil] });
    });
  };
  const fermer = (): void => { fixerVue(POT); };
  const refaire = (ingredients: readonly CodeEspece[]): void => {
    fermer();
    fixerTours(0);
    fixerFlottants(ingredients.map((espece) => { numero.current += 1; return { cle: numero.current, espece, depart: [0, -120] as const }; }));
  };

  const tablee: Tablee = {
    stadeGobi: monde?.gobi.stade ?? null,
    pouvoirs: parConvive(etat?.pouvoirs ?? []),
    convives: [{ code: 'gobi', nom: 'Gobi', ami: null },
      ...(monde?.compagnons ?? []).filter((ami) => ami.rallieLe !== null).map((ami): Convive => ({ code: ami.code, nom: ami.libelle, ami }))],
  };
  const consigne = etat === null ? (probleme === null ? '' : TEXTES_CUISINE.panneLecture)
    : recette !== null ? (tours === 0 ? TEXTES_CUISINE.remuer : TEXTES_CUISINE.encore)
      : flottants.length === 1 ? (vide ? TEXTES_CUISINE.manque : TEXTES_CUISINE.encoreUne) : vide ? TEXTES_CUISINE.vide : TEXTES_CUISINE.choisir;
  const couleur = une === undefined ? BOUILLON : recette === null || deux === undefined ? TEINTES[une]
    : tours >= 2 ? mineDe(recette).couleur : TEINTES[tours === 0 ? deux : une];
  const pretes = Object.values(etat?.etagere ?? {}).reduce((somme, n) => somme + n, 0);
  const auJardin = etat !== null && recette === null && vide;

  return (
    <main className="ecran-cuisine" data-ecran="cuisine" data-vue={vue.nom} data-animations={calme ? 'calmes' : 'vives'} aria-busy={(etat === null && probleme === null) || occupee ? 'true' : undefined}>
      <div className="cuisine-decor" aria-hidden="true">
        <picture>
          <source media="(orientation: portrait)" srcSet={urlAsset('assets/cuisine/coin-debout.webp')} />
          <img src={urlAsset('assets/cuisine/coin-couche.webp')} alt="" draggable={false} />
        </picture>
        {calme ? null : <><i /><i /><i /><i /><i /></>}</div>
      <EnteteActivite className="cuisine-entete" destination="campement" libelleRetour="Le campement" nomRetour="← Le campement" surRetour={surRetour}>
        <h1 className="lecture-accessible">La cuisine</h1>
        {consigne === '' ? null : <p className="activite-consigne-texte" aria-live="polite" {...ROLE_QUESTION}><TexteColore texte={consigne} /></p>}
      </EnteteActivite>

      <div className="cuisine-scene">
        <button type="button" className="cible cuisine-meuble" data-ouvrir="livre" disabled={etat === null} aria-label={`${TEXTES_CUISINE.livre} : ${String(etat?.connues.length ?? 0)}`} onClick={() => { fixerVue({ nom: 'livre' }); }}>
          <DessinLivre /><span>Le livre</span></button>
        <div ref={place} className="cuisine-foyer">
          <Chaudron flottants={flottants} couleur={couleur} tours={tours} pret={recette !== null && !occupee} surTour={remuer}
            surReprendre={(cle) => { if (tours === 0) fixerFlottants(flottants.filter((f) => f.cle !== cle)); }} />
        </div>
        <button type="button" className="cible cuisine-meuble cuisine-meuble--etagere" data-ouvrir="etagere" disabled={etat === null} aria-label={`${TEXTES_CUISINE.etagere} : ${String(pretes)}`} onClick={() => { fixerVue({ nom: 'etagere' }); }}>
          <DessinEtagere /><span>L’étagère</span>{pretes === 0 ? null : <b key={pretes} className="cuisine-pastille">{pretes}</b>}</button>
        {auJardin ? <button type="button" className="cible cible-appel cuisine-vers-jardin" data-vers="jardin" onClick={surJardin}><Ingredient espece="carotte" /><span>Le jardin</span></button> : null}
        {probleme === null ? null : (
          <div className="cuisine-message" role="alert">
            <p>{probleme === 'lecture' ? TEXTES_CUISINE.panneLecture : TEXTES_CUISINE.panneEcriture}</p>
            <button type="button" className="cible" onClick={reessayer}>Réessayer</button>
          </div>
        )}
      </div>

      <div className="cuisine-panier" role="group" aria-label="Le panier">
        {CODES_ESPECES.map((espece) => {
          const nombre = Math.max(0, reste(espece));
          return (
            <button key={espece} type="button" className="cible cuisine-recolte" data-recolte={espece} data-nombre={String(nombre)} disabled={nombre === 0 || flottants.length === 2 || occupee}
              aria-label={`${UN_INGREDIENT[espece]}, il en reste ${String(nombre)}`} onClick={(e) => { mettre(espece, e.currentTarget); }}>
              <Ingredient espece={espece} />{nombre === 0 ? null : <b className="cuisine-pastille">{nombre}</b>}
            </button>
          );
        })}
      </div>

      {etat === null || vue.nom === 'pot' ? null
        : vue.nom === 'livre' ? <Livre etat={etat} tablee={tablee} surRefaire={refaire} surFermer={fermer} />
        : vue.nom === 'etagere' ? <Etagere etat={etat} surFermer={fermer} surPrendre={(choix) => { fixerVue({ nom: 'servir', recette: choix, nouvelle: false }); }} />
        : vue.nom === 'servir' ? <Servir recette={vue.recette} nouvelle={vue.nouvelle} tablee={tablee} preferesTrouves={etat.preferesTrouves} surGarder={fermer} surDonner={(convive) => { donner(vue.recette, convive); }} />
        : vue.nom !== 'gouter' ? null : <Gouter recette={vue.recette} convive={vue.convive} tablee={tablee} avant={vue.avant} calme={calme} surFermer={fermer} surCampement={surRetour}
            surGoute={() => { void services.retour.palierFranchi(vue.recette.effet === null ? 'etoile' : 'rare'); }} />}
    </main>
  );
}
