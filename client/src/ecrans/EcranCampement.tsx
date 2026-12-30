// Le campement (T70, maquette validée par le parent le 23 déc. 2026) : le dessin remplit l'écran, un nom
// écrit dit où aller, et deux gros boutons font jouer. Rien ne s'y rate, rien ne s'y compte (R14).
import { useState } from 'react';
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Compagnon, EtatMonde } from '@pierre/partage';
import type { EtatJardin } from '@pierre/partage/jardin';
import { campementDuDocument } from '@pierre/partage/monde';
import type { DocumentCampement } from '@pierre/partage/monde';

import { apiJardin, lireMonde, urlAsset } from '../api/client.js';
import { PortraitDeGobi } from '../composants/Gobi.js';
import { SpriteCompagnon } from '../composants/SpriteCompagnon.js';
import { usePouvoirs } from '../composants/pouvoirs/use-pouvoirs.js';
import { GOBI_SEUL, lireCompagnonMemorise, memoriserCompagnon } from '../etat/compagnon-memorise.js';
import { useEtatJeu, useMagasin } from '../etat/services.js';
import { EntreeJardin } from '../jardin/EntreeJardin.js';
import { dessinDuButin } from '../monde/Butin.js';
import { IMAGE_CHEVALET, PANCARTES, PLACE_AMI, PLACE_CHEVALET, PLACE_GOBI, PLACE_OBJET } from '../monde/campement/decor.js';
import type { Pancarte } from '../monde/campement/decor.js';
import { FicheAmi } from '../monde/campement/FicheAmi.js';
import { SceneCampement } from '../monde/campement/SceneCampement.js';
import { mesuresDePancarte, mesuresDePlace } from '../monde/campement/mesures.js';
import { memoireDeCarte } from '../monde/carte/memoire-carte.js';
import { LIEUX_CARTE } from '../monde/carte/modele.js';
import { useDocumentGobi } from '../monde/coffre/document-gobi.js';
import { demanderOnglet } from '../monde/coffre/onglet-demande.js';
import { phraseDeGobi } from '../monde/coffre/OngletGobi.js';
import { useNoeudsFaits } from '../monde/noeuds-faits.js';
import { prochaineSortie } from '../monde/PastilleSortie.js';
import '../styles/campement.css';

export interface ProprietesEcranCampement {
  /** Le référentiel du campement. Injecté par les tests ; chargé sinon. */
  readonly campement?: DocumentCampement | null;
  /** Le monde du profil. Injecté par les tests ; chargé sinon. */
  readonly monde?: EtatMonde | null;
  readonly surAllerCarte?: () => void;
  readonly surAllerMaths?: () => void;
  readonly surReprendreLecture?: (() => void) | undefined;
  readonly surAllerCoffre?: () => void;
  /** Le chaudron ouvre la cuisine. */
  readonly surOuvrirCuisine?: () => void;
  /** Le chevalet ouvre le coloriage. */
  readonly surOuvrirChevalet?: () => void;
  /** Ouvre la page du jardin (T48). Sans elle, l'entrée n'existe pas. */
  readonly surOuvrirJardin?: () => void;
  /** Le jardin du profil. Injecté par les tests ; chargé sinon. */
  readonly jardin?: EtatJardin | null;
}

/** Un nom écrit sur le dessin : la porte d'un lieu. */
function Panneau({ pancarte, nom, marques, surAller }: {
  readonly pancarte: Pancarte;
  readonly nom: string;
  readonly marques: Readonly<Record<`data-${string}`, string>>;
  readonly surAller: () => void;
}): ReactElement {
  return (
    <button type="button" className="cible campement-porte" {...marques} onClick={surAller}
      style={mesuresDePancarte(pancarte)}>
      <b>{nom}</b>
    </button>
  );
}

export function EcranCampement({
  campement: campementInjecte = null,
  monde: mondeInjecte = null,
  surAllerCarte,
  surAllerMaths,
  surReprendreLecture,
  surAllerCoffre,
  surOuvrirCuisine,
  surOuvrirChevalet,
  surOuvrirJardin,
  jardin: jardinInjecte = null
}: ProprietesEcranCampement = {}): ReactElement {
  const magasin = useMagasin();
  const profil = useEtatJeu((etat) => etat.profil);
  const idProfil = profil === null ? null : String(profil.id);
  const [amiVoulu, fixerAmiVoulu] = useState<string | null>(() => (idProfil === null ? null : lireCompagnonMemorise(idProfil)));
  const [amiRegarde, fixerAmiRegarde] = useState<Compagnon | null>(null);

  const requeteCampement = useQuery({
    queryKey: ['monde', 'campement'],
    queryFn: async () => {
      const reponse = await fetch(urlAsset('monde/campement.json'), { headers: { Accept: 'application/json' } });
      if (!reponse.ok) throw new Error(`Campement introuvable (réponse ${String(reponse.status)}).`);
      return campementDuDocument((await reponse.json()) as unknown);
    },
    enabled: campementInjecte === null
  });
  const requeteMonde = useQuery({
    queryKey: ['monde', idProfil],
    queryFn: () => {
      if (profil === null) throw new Error('Monde demandé sans profil choisi.');
      return lireMonde(profil.id);
    },
    enabled: mondeInjecte === null && profil !== null
  });
  // Au jardin, le temps passe sans l'enfant : l'état se relit à chaque retour au campement.
  const requeteJardin = useQuery({
    queryKey: ['jardin', idProfil],
    queryFn: () => {
      if (idProfil === null) throw new Error('Jardin demandé sans profil choisi.');
      return apiJardin.lireJardin(idProfil);
    },
    enabled: jardinInjecte === null && idProfil !== null && surOuvrirJardin !== undefined,
    refetchOnMount: 'always',
    retry: false
  });

  const points = (campementInjecte ?? requeteCampement.data)?.points ?? [];
  const monde = mondeInjecte ?? requeteMonde.data ?? null;
  const { stades } = useDocumentGobi();
  const noeudsFaits = useNoeudsFaits(profil);
  const pouvoirs = usePouvoirs(idProfil);

  // La même règle qu'au départ de la carte : le dernier ami choisi, sinon le premier gagné.
  const amis = (monde?.compagnons ?? []).filter((compagnon) => compagnon.rallieLe !== null);
  const avec = amiVoulu === GOBI_SEUL ? null : (amis.find(({ code }) => code === amiVoulu) ?? amis[0] ?? null);

  const allerCarte = (): void => {
    if (surAllerCarte === undefined) magasin.getState().naviguer('carte');
    else surAllerCarte();
  };

  // « Lire » mène à la carte, sur le lieu dont il porte le nom. Une lecture en pause reprend d'abord.
  const sortie = prochaineSortie(monde, noeudsFaits);
  const lieu = sortie === null || noeudsFaits.has(String(sortie.noeud)) ? undefined : LIEUX_CARTE.find(({ code }) => code === sortie.region);
  const lire = (): void => {
    if (surReprendreLecture !== undefined) { surReprendreLecture(); return; }
    if (lieu !== undefined && idProfil !== null) memoireDeCarte(magasin, idProfil).lieuChoisi = lieu.code;
    allerCarte();
  };

  return (
    <main data-ecran="campement" className="campement-page">
      <h1 className="lecture-accessible">Le campement</h1>
      <SceneCampement points={points}>
        <Panneau pancarte={PANCARTES.carte} nom="La carte" marques={{ 'data-vers': 'carte' }} surAller={allerCarte} />
        {surAllerCoffre === undefined ? null : (
          <Panneau pancarte={PANCARTES.coffre} nom="Le coffre" marques={{ 'data-vers': 'coffre' }} surAller={surAllerCoffre} />
        )}
        {surOuvrirCuisine === undefined ? null : (
          <div data-chaudron="oui">
            <Panneau pancarte={PANCARTES.chaudron} nom="Le chaudron" marques={{ 'data-chaudron-entree': 'oui' }} surAller={surOuvrirCuisine} />
          </div>
        )}
        {surOuvrirChevalet === undefined ? null : (
          <div data-chevalet="oui">
            <button type="button" className="cible campement-ami campement-chevalet" data-chevalet-entree="oui" onClick={surOuvrirChevalet} style={mesuresDePlace(PLACE_CHEVALET)}>
              <img src={urlAsset(IMAGE_CHEVALET)} alt="" draggable={false} /><b>Le chevalet</b>
            </button>
          </div>
        )}
        {surOuvrirJardin === undefined ? null : (
          <EntreeJardin etat={jardinInjecte ?? requeteJardin.data ?? null} surOuvrir={surOuvrirJardin} />
        )}

        {(monde?.campement ?? []).map((objet) => {
          const place = PLACE_OBJET[String(objet.region)];
          return objet.placeLe === null || place === undefined ? null : (
            <img key={String(objet.code)} className="campement-objet" data-objet-rapporte={String(objet.code)}
              src={urlAsset(dessinDuButin(String(objet.code)).asset)} alt={objet.libelle} draggable={false} style={mesuresDePlace(place)} />
          );
        })}
        {amis.map((ami, rang) => {
          const place = PLACE_AMI[String(ami.code)];
          return place === undefined ? null : (
            <button key={String(ami.code)} type="button" className="cible campement-ami" data-compagnon={String(ami.code)}
              data-avec={ami === avec ? 'oui' : 'non'} onClick={() => { fixerAmiRegarde(ami); }} style={mesuresDePlace(place)}>
              <SpriteCompagnon code={ami.code} assetStatique={String(ami.asset)} pouvoir={pouvoirs[ami.code]} geste="attend" rang={rang} />
              <b>{ami.libelle}</b>
            </button>
          );
        })}
        <button type="button" className="cible campement-ami campement-ami--gobi" data-ouvrir-evolutions-gobi="oui"
          data-avec={monde !== null && avec === null ? 'oui' : 'non'}
          onClick={() => { demanderOnglet('gobi'); surAllerCoffre?.(); }}
          style={mesuresDePlace(PLACE_GOBI)}>
          <PortraitDeGobi stade={monde?.gobi.stade ?? null} pouvoir={pouvoirs.gobi} />
          <b>Gobi</b>
        </button>
      </SceneCampement>

      <button type="button" className="cible campement-joueur" data-changer-joueur="oui"
        aria-label={profil === null ? 'Changer de joueur' : `${profil.prenom} : changer de joueur`} onClick={() => { magasin.getState().quitterProfil(); }}>
        {profil?.prenom ?? 'Joueur'}
      </button>

      <footer className="campement-quai" data-campement-sorties="oui">
        <p className="campement-bulle" data-formes-gagnees={String(monde?.gobi.formes.length ?? 0)}>
          {monde === null || stades.length === 0 || monde.gobi.formes.length === 0 ? 'Touche un nom pour y aller.' : phraseDeGobi(monde.gobi, stades)}
        </p>
        <div className="campement-jeux">
          <button type="button" className="cible cible-appel" data-vers={surReprendreLecture === undefined ? 'lire' : 'reprise-lecture'} onClick={lire}>
            Lire
            <small>{surReprendreLecture !== undefined ? 'Retrouver ma place' : monde === null ? '\u00a0' : (lieu?.libelle ?? 'Rejouer')}</small>
          </button>
          {surAllerMaths === undefined ? null : (
            <button type="button" className="cible cible-appel campement-compter" data-vers="mathematiques" onClick={surAllerMaths}>
              Compter
              <small>La Vallée des Nombres</small>
            </button>
          )}
        </div>
      </footer>

      {amiRegarde === null ? null : (
        <FicheAmi ami={amiRegarde} avec={amiRegarde.code === avec?.code} pouvoir={pouvoirs[amiRegarde.code]} surFermer={() => { fixerAmiRegarde(null); }}
          surChoisir={() => {
            fixerAmiVoulu(String(amiRegarde.code));
            if (idProfil !== null) memoriserCompagnon(idProfil, String(amiRegarde.code));
            fixerAmiRegarde(null);
          }} />
      )}
    </main>
  );
}
