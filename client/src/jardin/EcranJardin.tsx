/**
 * LE JARDIN DU CAMPEMENT (T48). Contrat : Docs/jardin-construction-2026-12-23.md.
 *
 * Toucher une parcelle fait le geste qu'elle attend, montré dans sa bulle ; seule la graine se choisit.
 * Les outils du bas montrent où ils servent, sans rien faire à la place de l'enfant. Rien ne meurt.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { Profil } from '@pierre/partage';
import { DUREE_STADE_MIN, type CodeEspece, type CodeGesteJardin, type EtatJardin, type EtatParcelle, type PortApiJardin } from '@pierre/partage/jardin';
import { ROLE_QUESTION } from '../activite/Question.js';
import { apiJardin, urlAsset } from '../api/client.js';
import { EnteteActivite } from '../composants/activite/EnteteActivite.js';
import { useEtatJeu, useServices } from '../etat/services.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { DecorJardin } from './Decor.js';
import { TERRES, imageBac } from './images.js';
import { Outil } from './outils.js';
import { AllerJouer, ChoixDesGraines, PanierDesRecoltes } from './Panneaux.js';
import { Parcelle, type EffetParcelle } from './Parcelle.js';
import { Recolte } from './plantes.js';
import { CONSIGNES_JARDIN, TEXTES_JARDIN, consigneJardin, gesteAttendu } from './textes.js';
import { useJardin } from './use-jardin.js';
import '../styles/activites.css';
import './jardin.css';

export interface ProprietesEcranJardin {
  readonly profil: Pick<Profil, 'id'>;
  readonly api?: PortApiJardin;
  readonly surRetour: () => void;
  /** Vers la carte, où les graines se gagnent. */
  readonly surJouer: () => void;
  /** Vers le chaudron, où les récoltes se cuisinent. */
  readonly surCuisiner: () => void;
}
type OutilMontre = Exclude<CodeGesteJardin, 'recolter'>;
type PanneauOuvert = { readonly nom: 'graines'; readonly parcelle: number } | { readonly nom: 'panier' } | { readonly nom: 'jouer' };

const OUTILS: readonly { readonly code: OutilMontre; readonly nom: string }[] = [
  { code: 'becher', nom: 'La bêche' }, { code: 'planter', nom: 'Les graines' }, { code: 'arroser', nom: 'L’arrosoir' },
];
/** Le son monte d'un cran à chaque étape de la plante. */
const HAUTEUR: Readonly<Record<EffetParcelle['type'], number>> = { caresse: 1, becher: 1, planter: 2, arroser: 3, grandir: 5, recolter: 6 };

export function EcranJardin({ profil, api = apiJardin, surRetour, surJouer, surCuisiner }: ProprietesEcranJardin): ReactElement {
  const services = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const [effets, fixerEffets] = useState<Readonly<Record<number, EffetParcelle>>>({});
  const [outil, fixerOutil] = useState<OutilMontre | null>(null);
  const [panneau, fixerPanneau] = useState<PanneauOuvert | null>(null);
  const [nouvelle, fixerNouvelle] = useState<CodeEspece | null>(null);
  const tour = useRef(0);
  // Un coup de bêche change la terre d'un coup : les quatre images sont là avant.
  useEffect(() => { for (const terre of TERRES) new Image().src = urlAsset(imageBac(terre)); }, []);

  const montrer = useCallback((parcelle: number, type: EffetParcelle['type'], espece: CodeEspece | null): void => {
    tour.current += 1;
    const effet = { type, tour: tour.current, espece };
    fixerEffets((e) => ({ ...e, [parcelle]: effet }));
    if (type === 'recolter') void services.retour.palierFranchi('etoile');
    else void services.retour.depotCorrect({ origine: [0, 0], serie: HAUTEUR[type] });
  }, [services.retour]);

  const surEtat = useCallback((avant: EtatJardin | null, apres: EtatJardin): void => {
    if (avant === null) return;
    for (const p of apres.parcelles) {
      const a = avant.parcelles[p.parcelle];
      if (a !== undefined && a.espece !== null && a.espece === p.espece && p.stade > a.stade) montrer(p.parcelle, 'grandir', p.espece);
    }
    const deplus = apres.especesOuvertes.find((espece) => !avant.especesOuvertes.includes(espece));
    if (deplus !== undefined) {
      fixerNouvelle(deplus);
      void services.retour.palierFranchi('intermediaire');
    }
  }, [montrer, services.retour]);
  const { etat, probleme, poser, reessayer } = useJardin(String(profil.id), api, services.horloge, surEtat);

  const faire = (p: EtatParcelle, geste: CodeGesteJardin, espece?: CodeEspece): void => {
    if (poser(p.parcelle, geste, espece)) montrer(p.parcelle, geste, espece ?? p.espece);
  };
  const toucher = (p: EtatParcelle): void => {
    fixerOutil(null);
    fixerNouvelle(null);
    const geste = gesteAttendu(p);
    if (geste === null) montrer(p.parcelle, 'caresse', p.espece);
    else if (geste === 'planter') fixerPanneau(etat?.graines === 0 ? { nom: 'jouer' } : { nom: 'graines', parcelle: p.parcelle });
    else faire(p, geste);
  };
  const prendre = (code: OutilMontre): void => {
    fixerNouvelle(null);
    if (code === 'planter' && etat?.graines === 0) { fixerPanneau({ nom: 'jouer' }); return; }
    fixerOutil(code);
  };
  const fermer = (): void => { fixerPanneau(null); };

  // Relu à chaque nouvel état seulement : entre deux, l'anneau avance tout seul en CSS.
  const pousses = useMemo(() => (etat?.parcelles ?? []).map((p) => {
    if (p.prochainStadeLe === null || p.espece === null) return null;
    const total = DUREE_STADE_MIN[p.espece] * 60_000;
    const resteMs = Math.min(total, Math.max(0, Date.parse(p.prochainStadeLe) - services.horloge.maintenantMs()));
    return { part: 1 - resteMs / total, resteMs };
  }), [etat, services.horloge]);

  const attendu = etat === null ? null : consigneJardin(etat);
  const outilUtile = outil !== null && etat?.parcelles.some((p) => gesteAttendu(p) === outil) === true;
  const consigne = nouvelle !== null ? TEXTES_JARDIN.nouvelle
    : attendu === null ? probleme === null ? '' : TEXTES_JARDIN.panneLecture : CONSIGNES_JARDIN[outilUtile ? outil : attendu];
  const total = Object.values(etat?.panier ?? {}).reduce((s, n) => s + n, 0);

  return (
    <main className="ecran-jardin" data-ecran="jardin" data-animations={calme ? 'calmes' : 'vives'} data-consigne={outilUtile ? outil : attendu ?? ''}
      aria-busy={etat === null && probleme === null ? 'true' : undefined}>
      <DecorJardin calme={calme} />
      <EnteteActivite className="jardin-entete" destination="campement" libelleRetour="Le campement" nomRetour="← Le campement" surRetour={surRetour}>
        <h1 className="jardin-titre">Mon jardin</h1>
        {consigne === '' ? null : <p className="activite-consigne-texte" aria-live="polite" {...ROLE_QUESTION}><TexteColore texte={consigne} /></p>}
      </EnteteActivite>

      <div className="jardin-scene">
        {etat === null ? null : (
          <div className="jardin-parcelles">
            {etat.parcelles.map((p, i) => (
              <Parcelle key={p.parcelle} p={p} effet={effets[p.parcelle] ?? null} appel={outil !== null && gesteAttendu(p) === outil}
                pousse={pousses[i] ?? null} calme={calme} surToucher={() => { toucher(p); }} />
            ))}
          </div>
        )}
        {nouvelle === null ? null : <div className="jardin-nouvelle" data-nouvelle-espece={nouvelle} aria-hidden="true"><Recolte espece={nouvelle} /></div>}
        {probleme === null ? null : (
          <div className="jardin-message" role="alert">
            <p>{probleme === 'lecture' ? TEXTES_JARDIN.panneLecture : TEXTES_JARDIN.panneEcriture}</p>
            <button type="button" className="cible" onClick={reessayer}>Réessayer</button>
          </div>
        )}
      </div>

      <nav className="jardin-outils" aria-label="Les outils">
        {OUTILS.map(({ code, nom }) => (
          <button key={code} type="button" className="cible jardin-outil-bouton" disabled={etat === null} data-outil={code} data-attendu={(outil ?? attendu) === code ? 'oui' : 'non'}
            aria-pressed={outil === code} aria-label={code === 'planter' && etat !== null ? `${nom} : ${String(etat.graines)}` : nom} onClick={() => { prendre(code); }}>
            <Outil code={code} />{code === 'planter' && etat !== null ? <b className="jardin-pastille" data-graines={String(etat.graines)}>{etat.graines}</b> : null}
          </button>
        ))}
        <button type="button" className="cible jardin-outil-bouton" disabled={etat === null} data-outil="panier" data-attendu={attendu === 'recolter' && outil === null ? 'oui' : 'non'}
          aria-label={`Le panier : ${String(total)}`} onClick={() => { fixerPanneau({ nom: 'panier' }); }}>
          <Outil code="recolter" />{total === 0 ? null : <b className="jardin-pastille">{total}</b>}
        </button>
        <button type="button" className="cible jardin-outil-bouton jardin-outil-bouton--carte" data-vers="carte" data-attendu={outil === null && (attendu === 'jouer' || attendu === 'pousser') ? 'oui' : 'non'}
          aria-label="Aller à la carte" onClick={surJouer}><span aria-hidden="true">🗺️</span></button>
      </nav>

      {etat === null || panneau === null ? null
        : panneau.nom === 'panier' ? <PanierDesRecoltes etat={etat} surCuisiner={surCuisiner} surFermer={fermer} />
        : panneau.nom === 'jouer' ? <AllerJouer surJouer={surJouer} surFermer={fermer} />
        : <ChoixDesGraines etat={etat} surFermer={fermer} surChoix={(espece) => {
          fermer();
          const p = etat.parcelles[panneau.parcelle];
          if (p?.terre === 'bechee') faire(p, 'planter', espece);
        }} />}
    </main>
  );
}
