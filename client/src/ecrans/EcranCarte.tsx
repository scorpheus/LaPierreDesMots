// La carte (T70) : la carte peinte, la fiche du lieu choisi, et « Jouer ». Un seul appui pour jouer.
//
// L'écran compose ; il n'enregistre rien. Les couleurs, les Éclats de la Pierre et le lieu proposé se
// recalculent depuis le monde et la progression. Ce qui ne vit que le temps de la session (Éclats déjà
// fêtés, lieu choisi) est dans `monde/carte/memoire-carte.ts`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CodeCompagnon, CodeRegion, Compagnon, EtatMonde, EtatRegion, IdNoeud } from '@pierre/partage';
import type { PlanSortie } from '@pierre/partage/pedagogie';
import { conclusionCentraleAccessible, regionsOuvertes } from '@pierre/partage/monde';
import { lireMonde, lirePaquetNoeud, lireProgression, lireRevisions, urlAsset } from '../api/client.js';
import { PortraitDeGobi } from '../composants/Gobi.js';
import { SpriteCompagnon } from '../composants/SpriteCompagnon.js';
import { usePouvoirs } from '../composants/pouvoirs/use-pouvoirs.js';
import { lireLieuxAnnonces, memoriserLieuxAnnonces } from '../etat/lieux-annonces.js';
import { lieuxDecouverts } from '../monde/carte/lieux-a-decouvrir.js';
import type { CodeLieuADecouvrir, LieuADecouvrir } from '../monde/carte/lieux-a-decouvrir.js';
import { GOBI_SEUL, lireCompagnonMemorise, memoriserCompagnon } from '../etat/compagnon-memorise.js';
import { useEtatJeu, useMagasin, useServices } from '../etat/services.js';
import { repriseDeRegion } from '../monde/reprise.js';
import { composerDansLaRegion } from '../monde/sortie-de-region.js';
import { CarteMonde } from '../monde/carte/CarteMonde.js';
import { ChoixCompagnon } from '../monde/carte/ChoixCompagnon.js';
import { FeteEclat, FeteFinale } from '../monde/carte/FeteEclat.js';
import { FicheLieu } from '../monde/carte/FicheLieu.js';
import { PanneauCarte } from '../monde/carte/PanneauCarte.js';
import { PanneauPetitTour } from '../monde/carte/PanneauPetitTour.js';
import { choisirLePetitTour } from '../monde/carte/petit-tour.js';
import { eclatsDuMonde, eclatsNouveaux, marquerEclatsVus, memoireDeCarte } from '../monde/carte/memoire-carte.js';
import { LIEUX_CARTE } from '../monde/carte/modele.js';
import type { DestinationRegion, LieuCarte } from '../monde/carte/modele.js';
import { imageBouton } from '../monde/images-monde.js';
import { useGrandeFiche } from '../monde/carte/usage-grande-fiche.js';
import '../styles/carte.css';

export interface ProprietesEcranCarte {
  readonly surAllerCampement?: () => void;
  readonly surVoirOuverture?: () => void;
  readonly surAllerMaths?: () => void;
  readonly surOuvrirLivre?: () => void;
  readonly surAllerCabane?: () => void;
  readonly surAllerMontgolfiere?: () => void;
}

type Depart =
  | { readonly type: 'revisite'; readonly region: CodeRegion; readonly noeud: IdNoeud }
  | { readonly type: 'sortie'; readonly region: CodeRegion }
  | { readonly type: 'tour' };

/** Le vol de `carte-eclat-vole` (carte.css), et un temps pour le voir posé. */
const VOL_ECLAT_MS = 2300;
const lieuDe = (code: CodeRegion | null): LieuCarte | null => LIEUX_CARTE.find((lieu) => lieu.code === code) ?? null;

export function EcranCarte({ surAllerCampement, surVoirOuverture, surAllerMaths, surOuvrirLivre, surAllerCabane, surAllerMontgolfiere }: ProprietesEcranCarte = {}): ReactElement {
  const magasin = useMagasin();
  const services = useServices();
  const profil = useEtatJeu((etat) => etat.profil);
  const animationsDesactivees = useEtatJeu((etat) => etat.animationsDesactivees);
  const grande = useGrandeFiche();
  const idProfil = profil === null ? null : String(profil.id);
  const memoire = useMemo(() => memoireDeCarte(magasin, idProfil ?? ''), [idProfil, magasin]);
  const [lieuChoisi, fixerLieuChoisi] = useState<CodeRegion | null>(null);
  const [panneau, fixerPanneau] = useState<'compagnon' | 'pierre' | 'fete' | 'tour' | null>(null);
  const [compagnonVoulu, fixerCompagnonVoulu] = useState<string | null>(() => (idProfil === null ? null : lireCompagnonMemorise(idProfil)));
  const [enDepart, fixerEnDepart] = useState<Depart | null>(null);
  const [departRefuse, fixerDepartRefuse] = useState<Depart | null>(null);
  const [eclatPose, fixerEclatPose] = useState<CodeRegion | null>(null);
  /** L'Éclat vole jusqu'à la Pierre : rien ne passe devant pendant ce temps. */
  const [eclatVole, fixerEclatVole] = useState(false);
  const [annonces, fixerAnnonces] = useState<readonly string[]>(() => (idProfil === null ? [] : lireLieuxAnnonces(idProfil)));
  const demandeActive = useRef(0);

  useEffect(() => {
    if (!eclatVole) return undefined;
    const attente = window.setTimeout(() => { fixerEclatVole(false); }, VOL_ECLAT_MS);
    return () => { window.clearTimeout(attente); };
  }, [eclatVole]);

  useEffect(() => () => { demandeActive.current += 1; }, []);

  const annulerDemande = useCallback((): void => {
    demandeActive.current += 1;
    fixerEnDepart(null);
    fixerDepartRefuse(null);
  }, []);

  const pouvoirs = usePouvoirs(idProfil);
  const requeteMonde = useQuery({
    queryKey: ['monde', idProfil],
    queryFn: () => {
      if (profil === null) throw new Error('Monde demandé sans profil choisi.');
      return lireMonde(profil.id);
    },
    enabled: profil !== null
  });
  const requeteProgression = useQuery({
    queryKey: ['progression', idProfil],
    queryFn: () => {
      if (profil === null) throw new Error('Progression demandée sans profil choisi.');
      return lireProgression(profil.id);
    },
    enabled: profil !== null
  });

  const monde: EtatMonde | null = requeteMonde.data ?? null;
  const regions = useMemo<readonly EtatRegion[]>(() => [...(monde?.carte.regions ?? [])].sort((a, b) => a.ordre - b.ordre), [monde]);
  const etoilesParNoeud = useMemo(
    () => new Map((requeteProgression.data ?? []).map((ligne) => [String(ligne.noeud), Number(ligne.etoiles)])),
    [requeteProgression.data]
  );
  const noeudsAcquis = useMemo(
    () => new Set([...etoilesParNoeud].filter(([, etoiles]) => etoiles > 0).map(([noeud]) => noeud)),
    [etoilesParNoeud]
  );
  const compagnons = useMemo<readonly Compagnon[]>(() => (monde?.compagnons ?? []).filter((compagnon) => compagnon.rallieLe !== null), [monde]);
  // Le dernier choisi reste choisi ; sans choix, le premier ami de la bande, sinon Gobi seul.
  const compagnon = compagnonVoulu === GOBI_SEUL ? null : (compagnons.find(({ code }) => code === compagnonVoulu) ?? compagnons[0] ?? null);
  const codeCompagnon: CodeCompagnon | null = compagnon?.code ?? null;

  // ── Les Éclats gagnés depuis le début de la session, un par un.
  const nouveaux = monde === null ? [] : eclatsNouveaux(memoire, monde);
  const entiere = monde !== null && conclusionCentraleAccessible(monde.carte);
  const eclatEnMain = nouveaux[0] ?? null;

  // ── Le petit tour de Gobi, quand les six lieux sont finis. Sans les révisions, il se fait quand même.
  const requeteRevisions = useQuery({
    // Sous la clé de la progression : une réussite enregistrée relit les deux.
    queryKey: ['progression', idProfil, 'revisions'],
    queryFn: () => {
      if (profil === null) throw new Error('Révisions demandées sans profil choisi.');
      return lireRevisions(profil.id);
    },
    enabled: profil !== null && entiere,
    retry: false
  });
  const tour = useMemo(
    () => (entiere ? choisirLePetitTour(regions, requeteProgression.data ?? [], requeteRevisions.data ?? [], services.horloge.maintenant()) : []),
    [entiere, regions, requeteProgression.data, requeteRevisions.data, services]
  );

  // ── Le lieu montré : celui que l'enfant a choisi, même fini ; sinon le lieu à finir. Un Éclat posé l'oublie.
  const conseillee = monde === null ? null : regionsOuvertes(monde.carte)[0] ?? null;
  const reste = (region: EtatRegion): number => region.noeuds.filter((noeud) => !noeudsAcquis.has(String(noeud))).length;
  const memorisee = regions.find((region) => region.region === memoire.lieuChoisi && region.ouverte);
  const choisie = lieuChoisi ?? memorisee?.region ?? conseillee ?? regions[0]?.region ?? null;

  const destinationDe = (code: CodeRegion | null): DestinationRegion | null => {
    const region = regions.find((candidate) => candidate.region === code);
    const lieu = lieuDe(code);
    if (region === undefined || lieu === null) return null;
    const reprise = repriseDeRegion(region.noeuds, noeudsAcquis);
    return { region, lieu, noeud: reprise.noeud, rang: reprise.rang, noeudsAcquis, etoilesParNoeud, jouable: region.ouverte };
  };
  const destination = destinationDe(choisie);

  const choisir = useCallback((code: CodeRegion): void => {
    annulerDemande();
    memoire.lieuChoisi = code;
    fixerLieuChoisi(code);
  }, [annulerDemande, memoire]);

  const partir = useCallback((depart: Depart): void => {
    if (profil === null || enDepart !== null) return;
    const region = depart.type === 'tour' ? undefined : regions.find((candidate) => candidate.region === depart.region);
    if (depart.type === 'tour' ? tour.length === 0 : region === undefined || !region.ouverte) return;
    const identifiant = demandeActive.current + 1;
    demandeActive.current = identifiant;
    if (depart.type !== 'tour') memoire.lieuChoisi = depart.region;
    fixerDepartRefuse(null);
    fixerEnDepart(depart);
    const perimee = (): boolean => demandeActive.current !== identifiant;
    const rejouer = async (noeud: IdNoeud): Promise<void> => {
      const paquet = await lirePaquetNoeud(noeud);
      if (!perimee()) magasin.getState().demarrerNoeud(paquet);
    };
    const lancerTour = async (): Promise<void> => {
      const paquets = await Promise.all(tour.map(({ noeud }) => lirePaquetNoeud(noeud)));
      const premier = paquets[0];
      if (perimee() || premier === undefined) return;
      magasin.getState().demarrerSortie({
        profil: profil.id, region: tour[0]!.region, compagnon: codeCompagnon, composeeLe: services.horloge.maintenant(),
        etapes: paquets.map((paquet, rang) => ({ rang: rang + 1, role: 'revision', noeud: paquet.noeud.id, habillage: paquet.habillage.id, competences: paquet.exercice.competences, revisions: [] }))
      });
      magasin.getState().demarrerNoeud(premier);
    };
    const lancerSortie = async (region: EtatRegion): Promise<void> => {
      try {
        // T45 : rester dans la région choisie tant qu'il y reste un exercice neuf.
        const aFaire = region.noeuds.filter((noeud) => !noeudsAcquis.has(String(noeud)));
        const plan = await composerDansLaRegion(profil.id, region.region, codeCompagnon, aFaire, services.horloge.maintenant());
        const premiere = plan.etapes[0];
        if (premiere === undefined) throw new Error('La sortie composée ne porte aucune étape.');
        const paquet = await lirePaquetNoeud(premiere.noeud);
        if (perimee()) return;
        magasin.getState().demarrerSortie(plan);
        magasin.getState().demarrerNoeud(paquet);
      } catch {
        // Sans sortie composée, l'exercice de reprise se joue seul, avec le même ami.
        const reprise = repriseDeRegion(region.noeuds, noeudsAcquis).noeud;
        if (reprise === null) throw new Error('Aucun exercice dans cette région.');
        const paquet = await lirePaquetNoeud(reprise);
        if (perimee()) return;
        const plan: PlanSortie = {
          profil: profil.id,
          region: region.region,
          compagnon: codeCompagnon,
          etapes: [{ rang: 1, role: 'synthese', noeud: paquet.noeud.id, habillage: paquet.habillage.id, competences: paquet.exercice.competences, revisions: [] }],
          composeeLe: services.horloge.maintenant()
        };
        magasin.getState().demarrerSortie(plan);
        magasin.getState().demarrerNoeud(paquet);
      }
    };
    void (depart.type === 'revisite' ? rejouer(depart.noeud) : region === undefined ? lancerTour() : lancerSortie(region))
      .catch(() => { if (!perimee()) fixerDepartRefuse(depart); })
      .finally(() => { if (!perimee()) fixerEnDepart(null); });
  }, [codeCompagnon, enDepart, magasin, memoire, noeudsAcquis, profil, regions, services, tour]);

  const choisirCompagnon = (code: CodeCompagnon | null): void => {
    const voulu = code === null ? GOBI_SEUL : String(code);
    fixerCompagnonVoulu(voulu);
    if (idProfil !== null) memoriserCompagnon(idProfil, voulu);
  };

  const poserEclat = (codes: readonly CodeRegion[]): void => {
    marquerEclatsVus(memoire, codes);
    fixerEclatPose(codes[0] ?? null);
    fixerEclatVole(!animationsDesactivees);
    void services.retour.palierFranchi('rare');
    memoire.lieuChoisi = null;
    fixerLieuChoisi(null);
  };

  const quitter = (suite: (() => void) | undefined): void => { annulerDemande(); suite?.(); };

  // ── Le livre, les mots croisés et l'anglais arrivent un par un, et se présentent la première fois.
  const decouverts = lieuxDecouverts(monde);
  const portes: Readonly<Record<CodeLieuADecouvrir, (() => void) | undefined>> = { cabane: surAllerCabane, livre: surOuvrirLivre, montgolfiere: surAllerMontgolfiere, 'petit-tour': tour.length === 0 ? undefined : () => fixerPanneau('tour') };
  const porteDe = (code: CodeLieuADecouvrir): (() => void) | undefined => {
    const porte = portes[code];
    return porte === undefined || !decouverts.some((lieu) => lieu.code === code) ? undefined : () => quitter(porte);
  };
  const aPresenter = eclatEnMain !== null || eclatVole || panneau !== null || enDepart !== null || departRefuse !== null ? null
    : decouverts.find(({ code }) => porteDe(code) !== undefined && !annonces.includes(code)) ?? null;
  const presenter = (lieu: LieuADecouvrir): void => {
    // Un lieu qui s'est refermé (remise à zéro) se présentera de nouveau.
    const vus = [...annonces.filter((code) => decouverts.some((d) => d.code === code)), lieu.code];
    fixerAnnonces(vus);
    if (idProfil !== null) memoriserLieuxAnnonces(idProfil, vus);
  };
  // Sans la progression, « Jouer » proposerait un exercice déjà réussi : on l'attend, sauf si elle manque.
  const progressionAttendue = requeteProgression.isPending && requeteProgression.failureCount === 0;
  const nbEclats = monde === null ? 0 : eclatsDuMonde(monde).length;
  const enCours = regions.filter((region) => region.ouverte && region.pourcentageColorie < 1 && region.noeuds.length > 0);
  const ouvert = enCours.length > 1 && reste(enCours.at(-1)!) === enCours.at(-1)!.noeuds.length ? lieuDe(enCours.at(-1)!.region) : null;
  const lieuEnMain = lieuDe(eclatEnMain);
  const ami = compagnons.find((candidat) => candidat.region === eclatEnMain) ?? null;

  return (
    <main data-ecran="carte" className="ecran-carte" data-calme={animationsDesactivees ? 'oui' : 'non'}>
      <h1 className="carte-titre">La carte du monde</h1>
      <CarteMonde regions={regions} memoire={memoire} choisie={choisie} stadeGobi={monde?.gobi.stade ?? null} eclatEnMain={eclatEnMain} eclatPose={eclatPose}
        entiere={entiere} surChoisir={choisir} surPierre={() => fixerPanneau('pierre')}
        surAllerMaths={surAllerMaths === undefined ? undefined : () => quitter(surAllerMaths)}
        surOuvrirLivre={porteDe('livre')} surAllerCabane={porteDe('cabane')} surAllerMontgolfiere={porteDe('montgolfiere')} surPetitTour={porteDe('petit-tour')} />
      <header className="entete-carte">
        <button type="button" className="cible carte-bt carte-bt--petit" data-vers="campement" aria-label="Revenir au campement" onClick={() => quitter(surAllerCampement)}>
          <span aria-hidden="true" className="carte-bt__image" style={{ backgroundImage: `url("${urlAsset(imageBouton('campement'))}")` }} />
          <span className="carte-bt__texte">Le campement</span>
        </button>
        <button type="button" className="cible carte-bt carte-bt--petit" aria-label="Changer de joueur" onClick={() => quitter(() => magasin.getState().quitterProfil())}>
          <span aria-hidden="true" className="carte-bt__image" style={{ backgroundImage: `url("${urlAsset(imageBouton('joueurs'))}")` }} />
          <span className="carte-bt__texte">{profil === null ? 'Les joueurs' : String(profil.prenom)}</span>
        </button>
      </header>
      {destination === null ? <section className="fiche-lieu" data-fiche-en-attente="oui">
        {requeteMonde.isError ? <div className="fiche-lieu__refus" role="status">
          <p>La Pierre n’a pas répondu. On réessaie&nbsp;?</p>
          <button type="button" className="cible carte-bt" onClick={() => { void requeteMonde.refetch(); }}>Réessayer</button>
        </div> : <p className="fiche-lieu__dire" role="status">On déplie la carte…</p>}
      </section> : <FicheLieu key={String(destination.region.region)} destination={destination} dAbord={lieuDe(conseillee === destination.region.region ? null : conseillee)} grande={grande}
        portrait={compagnon === null ? <PortraitDeGobi stade={monde?.gobi.stade ?? null} pouvoir={pouvoirs.gobi} /> : <SpriteCompagnon code={compagnon.code} assetStatique={String(compagnon.asset)} pouvoir={pouvoirs[compagnon.code]} />}
        occupe={enDepart !== null || progressionAttendue} enDepart={enDepart !== null}
        surChoisirCompagnon={() => fixerPanneau('compagnon')} surJouer={(region) => partir({ type: 'sortie', region })}
        surRevisiter={(region, noeud) => partir({ type: 'revisite', region, noeud })} surYAller={choisir} />}
      {enDepart === null ? null : <p role="status" className="carte-titre" data-depart-en-cours="oui">On prépare les sacs…</p>}
      {departRefuse === null ? null : <PanneauCarte titre="La Pierre n’a pas répondu." surFermer={annulerDemande} repere={{ 'data-depart-refuse': 'oui' }}>
        <p>On réessaie&nbsp;?</p>
        <div className="carte-feuille__rang">
          <button type="button" className="cible carte-bt carte-bt--or" onClick={() => partir(departRefuse)}>Réessayer</button>
          <button type="button" className="cible carte-bt" data-fermer-panneau="oui" onClick={annulerDemande}>Fermer</button>
        </div>
      </PanneauCarte>}
      {aPresenter === null ? null : <PanneauCarte key={aPresenter.code} titre={aPresenter.nom} surFermer={() => presenter(aPresenter)} repere={{ 'data-nouveau-lieu': aPresenter.code }}>
        <img className="carte-nouveau" src={urlAsset(aPresenter.image)} alt="" />
        <p>{aPresenter.texte}</p>
        <div className="carte-feuille__rang">
          <button type="button" className="cible carte-bt carte-bt--or" data-y-aller="oui" onClick={() => { presenter(aPresenter); porteDe(aPresenter.code)?.(); }}>J’y vais</button>
          <button type="button" className="cible carte-bt" data-fermer-panneau="oui" onClick={() => presenter(aPresenter)}>Plus tard</button>
        </div>
      </PanneauCarte>}
      {panneau !== 'compagnon' ? null : <ChoixCompagnon stadeGobi={monde?.gobi.stade ?? null} compagnons={compagnons} choisi={codeCompagnon} pouvoirs={pouvoirs} surChoisir={choisirCompagnon} surFermer={() => fixerPanneau(null)} />}
      {panneau !== 'tour' ? null : <PanneauPetitTour tour={tour} occupe={enDepart !== null} surPartir={() => { fixerPanneau(null); partir({ type: 'tour' }); }} surFermer={() => fixerPanneau(null)} />}
      {panneau !== 'pierre' ? null : <PanneauCarte titre="La Pierre des Mots" surFermer={() => fixerPanneau(null)} repere={{ 'data-panneau-pierre': 'oui', ...(entiere ? { 'data-conclusion-pierre': 'oui' } : {}) }}>
        <p data-eclats-poses={String(nbEclats)}>{entiere ? 'Elle est entière\u00A0!' : `Elle a ${String(nbEclats)} Éclat${nbEclats > 1 ? 's' : ''} sur ${String(LIEUX_CARTE.length)}. Finis un lieu pour en gagner un.`}</p>
        <div className="carte-feuille__rang">
          {/* La fin se revoit depuis la Pierre (décision du 4 sept. 2026) : fermer le jeu juste avant la perdait. */}
          {!entiere ? null : <button type="button" className="cible carte-bt carte-bt--or" data-revoir-fete="oui" onClick={() => fixerPanneau('fete')}>Revoir la fête</button>}
          {porteDe('livre') === undefined ? null : <button type="button" className="cible carte-bt" data-vers="livre" onClick={porteDe('livre')}>Ouvrir le livre</button>}
          {surVoirOuverture === undefined ? null : <button type="button" className="cible carte-bt" data-vers="ouverture" onClick={() => quitter(surVoirOuverture)}>Revoir l’histoire</button>}
          <button type="button" className="cible carte-bt" data-fermer-panneau="oui" onClick={() => fixerPanneau(null)}>Fermer</button>
        </div>
      </PanneauCarte>}
      {panneau !== 'fete' || lieuEnMain !== null ? null
        : <FeteFinale prenom={profil === null ? 'toi' : String(profil.prenom)} calme={animationsDesactivees} surFermer={() => fixerPanneau(null)} />}
      {lieuEnMain === null ? null : entiere
        ? <FeteFinale prenom={profil === null ? 'toi' : String(profil.prenom)} calme={animationsDesactivees} surFermer={() => poserEclat(nouveaux)} />
        : <FeteEclat key={String(lieuEnMain.code)} lieu={lieuEnMain} ami={ami === null ? null : { libelle: ami.libelle, asset: String(ami.asset) }} ouvert={nouveaux.length > 1 ? null : ouvert} calme={animationsDesactivees} surPoser={() => poserEclat([lieuEnMain.code])} />}
    </main>
  );
}
