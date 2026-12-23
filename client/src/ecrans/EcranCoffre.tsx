// Le coffre (T70, maquette validée par le parent le 23 déc. 2026) : trois onglets, un seul à la fois.
// Rien n'en sort jamais (R14), et ce qui reste à gagner se montre toujours : en gris, en ombre.
import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { EtatMonde } from '@pierre/partage';
import { construireEtagere } from '@pierre/partage/monde';
import { jaugesDe } from '@pierre/partage/recompenses';

import { lireMonde, urlAsset } from '../api/client.js';
import { assetDeStadeGobi } from '../composants/Gobi.js';
import { useEtatJeu, useMagasin } from '../etat/services.js';
import { dessinDuButin } from '../monde/Butin.js';
import { memoireDeCarte } from '../monde/carte/memoire-carte.js';
import { useDocumentGobi } from '../monde/coffre/document-gobi.js';
import { ongletDemande, oublierOngletDemande } from '../monde/coffre/onglet-demande.js';
import type { OngletCoffre } from '../monde/coffre/onglet-demande.js';
import { OngletGobi } from '../monde/coffre/OngletGobi.js';
import { OngletLettres } from '../monde/coffre/OngletLettres.js';
import { OngletTresors } from '../monde/coffre/OngletTresors.js';
import { useNoeudsFaits } from '../monde/noeuds-faits.js';
import '../styles/collections.css';

export interface ProprietesEcranCoffre {
  /** Le monde du profil. Injecté par les tests et par un hôte qui l'a déjà ; chargé sinon. */
  readonly monde?: EtatMonde | null;
  readonly surRetour?: () => void;
}

/**
 * Le fond du coffre. L'image « coffre-dedans » de `Docs/prompts-images-gemini.md` se pose en
 * remplaçant ce seul `null` par son chemin, par exemple `assets/coffre/coffre-dedans.webp`.
 */
const FOND_COFFRE: string | null = null;

export function EcranCoffre({ monde: mondeInjecte = null, surRetour }: ProprietesEcranCoffre = {}): ReactElement {
  const magasin = useMagasin();
  const profil = useEtatJeu((etat) => etat.profil);
  const seuils = useEtatJeu((etat) => etat.seuils);
  const [onglet, fixerOnglet] = useState<OngletCoffre>(() => ongletDemande() ?? 'lettres');
  useEffect(oublierOngletDemande, []);

  const requete = useQuery({
    queryKey: ['monde', profil === null ? null : String(profil.id)],
    queryFn: () => {
      if (profil === null) throw new Error('Coffre demandé sans profil choisi.');
      return lireMonde(profil.id);
    },
    enabled: mondeInjecte === null && profil !== null
  });
  const monde: EtatMonde | null = mondeInjecte ?? requete.data ?? null;
  const { catalogue, stades } = useDocumentGobi();
  const noeudsFaits = useNoeudsFaits(profil);

  const etagere = construireEtagere(catalogue, monde?.gobi.formes ?? []);
  const regions = monde?.carte.regions ?? [];
  // T51 : « de dire voilà, on en attend ». La règle vient des seuils en données, jamais d'un chiffre écrit ici.
  const jauge = seuils === null || monde?.cascade === undefined
    ? null
    : (jaugesDe(monde.cascade, seuils).find((une) => une.palier === 'intermediaire') ?? null);

  const onglets: readonly { readonly code: OngletCoffre; readonly nom: string; readonly image: string | null; readonly gagnes: number; readonly total: number }[] = [
    { code: 'lettres', nom: 'Lettres', image: 'assets/coffre/formes/a.png', gagnes: etagere.nbObtenues, total: etagere.nbTotal },
    {
      code: 'tresors', nom: 'Trésors', image: dessinDuButin('fanion-clairiere').asset,
      gagnes: regions.filter((region) => region.eclatObtenuLe !== null).length, total: regions.length
    },
    {
      code: 'gobi', nom: 'Gobi', image: monde === null ? null : assetDeStadeGobi(monde.gobi.stade),
      gagnes: stades.find((stade) => stade.code === monde?.gobi.stade)?.rang ?? 0, total: stades.length
    }
  ];

  return (
    <main data-ecran="coffre" className="ecran-coffre"
      style={FOND_COFFRE === null ? undefined : { backgroundImage: `url("${urlAsset(FOND_COFFRE)}")` }}>
      <header className="coffre-titre">
        <button type="button" className="cible coffre-retour" data-vers="campement" aria-label="Revenir au campement" onClick={surRetour}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M24 7 11 20l13 13" /></svg>
          Le campement
        </button>
        <h1>Le coffre</h1>
        <img src={urlAsset('assets/coffre/coffre-ouvert-v1.png')} alt="" draggable={false} data-coffre-illustration="raster" />
      </header>

      <div className="coffre-onglets" role="tablist" aria-label="Le coffre">
        {onglets.map((un) => (
          <button key={un.code} type="button" role="tab" id={`coffre-onglet-${un.code}`} className="cible coffre-onglet"
            data-onglet={un.code} aria-selected={un.code === onglet} aria-controls="coffre-tiroir"
            onClick={() => { fixerOnglet(un.code); }}>
            {un.image === null ? null : <img src={urlAsset(un.image)} alt="" draggable={false} />}
            <span>{un.nom}<small>{un.total === 0 ? ' ' : `${String(un.gagnes)} sur ${String(un.total)}`}</small></span>
          </button>
        ))}
      </div>

      <section id="coffre-tiroir" className={`coffre-tiroir coffre-tiroir--${onglet}`} role="tabpanel"
        aria-labelledby={`coffre-onglet-${onglet}`} data-tiroir={onglet}>
        {monde === null ? null
          : onglet === 'lettres' ? <OngletLettres cases={etagere.cases} jauge={jauge} />
            : onglet === 'gobi' ? <OngletGobi gobi={monde.gobi} stades={stades} />
              : <OngletTresors monde={monde} noeudsFaits={noeudsFaits} profilId={profil === null ? null : String(profil.id)}
                  surVoir={() => { surRetour?.(); }} surYAller={(region) => {
                    if (profil !== null) memoireDeCarte(magasin, String(profil.id)).lieuChoisi = region;
                    magasin.getState().naviguer('carte');
                  }} />}
      </section>
    </main>
  );
}
