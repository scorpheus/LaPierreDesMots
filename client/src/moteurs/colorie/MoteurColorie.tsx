/**
 * `MoteurColorie` — le composant hôte du moteur `colorie`. Lot L-E.
 *
 * Il ne décide de RIEN. Toute la règle vit dans `moteurColorie` (paquet `partage`) ;
 * ce composant ne fait que trois choses : traduire un geste en `ActionColorie`, faire
 * battre l'horloge du moteur, et donner à voir l'état qu'on lui rend.
 *
 * Aucun `data-etat="echec"` n'est émis ici, ni ailleurs. C'est la traduction mécanique
 * de R14, et l'assertion centrale de `tests/e2e/cassecou.spec.ts`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { CouleurColoriage, IdRegionSvg } from '@pierre/partage';
import { DELAIS_AIDE, expliquerRefusColorie } from '@pierre/partage';
import type { ActionColorie, ContenuColorie, EtatColorie } from '@pierre/partage';
import type { ProprietesMoteur } from '../types.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { CadreQuestion } from '../../activite/Question.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { DUREE_ERREUR_MS } from '../commun/refus-nouveau.js';
import { CadreColoriage } from './CadreColoriage.js';
import { nuancierDansLOrdreCommun } from './nuancier.js';
import { PaletteConsigne } from './PaletteConsigne.js';
import { SceneSvg } from './SceneSvg.js';
import { urlAsset } from '../../api/client.js';
import { reecrireLiensAssetsDuSvg } from '../../habillages/chargeur.js';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** T81 — le temps pendant lequel la couleur refusée reste visible sur la partie touchée. */
const DUREE_ESSAI_MS = DUREE_ERREUR_MS;

/**
 * Le SVG d'habillage est un asset local du dépôt, servi par `urlAsset()` (`GET
 * /api/contenu/assets/*` en mode LAN, un chemin embarqué en mode autonome — contrat § 3.3) et
 * validé par `test:contenu` avant d'atteindre l'enfant. On en retire tout de même scripts et
 * gestionnaires d'événements avant injection : un asset ne doit jamais pouvoir exécuter du code.
 */
function extraireCorpsSvg(texte: string): string | null {
  const correspondance = /<svg[^>]*>([\s\S]*)<\/svg>/i.exec(texte);
  const corps = correspondance?.[1];
  if (corps === undefined) return null;
  const nettoye = corps
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '')
    .replace(/javascript:/gi, '');
  return nettoye.includes('calque-zones') ? nettoye : null;
}

export function MoteurColorie(
  proprietes: ProprietesMoteur<ContenuColorie, EtatColorie, ActionColorie>
): ReactElement {
  const { contenu, habillage, etat, emettre, services, animationsDesactivees } = proprietes;

  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);

  // --- le décor déclaratif, s'il est là ------------------------------------
  useEffect(() => {
    let annule = false;
    const fichier = habillage.scene.fichier;
    if (typeof fetch !== 'function' || fichier.length === 0) return undefined;
    fetch(urlAsset(fichier))
      .then((reponse) => (reponse.ok ? reponse.text() : null))
      .then((texte) => {
        if (annule || texte === null) return;
        const corps = extraireCorpsSvg(reecrireLiensAssetsDuSvg(texte));
        if (corps !== null) setSvgMarkup(corps);
      })
      .catch(() => {
        // Asset absent : on joue avec le décor bouchon. Le jeu reste jouable —
        // il n'existe aucun état sans issue (test `singe`).
      });
    return () => {
      annule = true;
    };
  }, [habillage]);

  // --- le battement, et la relecture automatique ---------------------------
  const refRelectures = useRef<{ consigne: string; faites: number }>({ consigne: '', faites: 0 });

  useEffect(() => {
    const identifiant = setInterval(() => {
      emettre({ type: 'battementHorloge' });
    }, PERIODE_BATTEMENT_MS);
    return () => {
      clearInterval(identifiant);
    };
  }, [emettre]);

  const etatConsigne = etat.consignes[etat.indexConsigne];

  useEffect(() => {
    // 20 s sans action sur la consigne active → relecture automatique.
    // RÉÉCOUTE, PAS AIDE (R15) : sans coût en étoiles, et sans borne.
    if (etatConsigne === undefined || etat.termineMs !== null) return;
    if (refRelectures.current.consigne !== etatConsigne.id) {
      refRelectures.current = { consigne: etatConsigne.id, faites: 0 };
    }
    const inactiviteMs = services.horloge.maintenantMs() - etatConsigne.derniereActionMs;
    const dues = Math.floor(inactiviteMs / DELAIS_AIDE.relectureMs);
    if (dues > refRelectures.current.faites) {
      refRelectures.current = { consigne: etatConsigne.id, faites: dues };
      emettre({ type: 'ecouterConsigne' });
    }
  }, [etat, etatConsigne, emettre, services]);

  // --- ce que la démonstration désigne -------------------------------------
  const regionEnDemonstration: IdRegionSvg | null =
    etat.aide !== null && etat.aide.niveau === 'demonstration' ? etat.aide.cible : null;

  const couleurEnDemonstration = useMemo<CouleurColoriage | null>(() => {
    if (regionEnDemonstration === null || etatConsigne === undefined) return null;
    const cible = etatConsigne.ciblesRestantes.find((c) => c.region === regionEnDemonstration);
    return cible === undefined ? null : cible.couleur;
  }, [regionEnDemonstration, etatConsigne]);

  /** La phrase à lire ; la dernière quand tout est colorié. */
  const consigneLue = (contenu.consignes[etat.indexConsigne] ?? contenu.consignes.at(-1))?.texte ?? '';

  const peindre = useCallback(
    (region: IdRegionSvg) => {
      emettre({ type: 'peindre', region });
    },
    [emettre]
  );

  const choisir = useCallback(
    (couleur: CouleurColoriage) => {
      emettre({ type: 'choisirCouleur', couleur });
    },
    [emettre]
  );

  // T81 — chaque refus a sa phrase, sur la couleur mise ou la partie touchée. Gobi la dit ; monté
  // seul, le moteur l'écrit dans son pied.
  const refus = etat.dernierRefus;
  const rappel = useMemo(() => {
    if (refus === null) return '';
    const region = habillage.scene.calques
      .filter((calque) => calque.role === 'coloriable')
      .flatMap((calque) => calque.regions)
      .find((entree) => entree.id === refus.region);
    return expliquerRefusColorie({ refus, libelleRegion: region?.libelle ?? null });
  }, [refus, habillage.scene.calques]);
  const ditParGobi = useExplicationRefus(rappel === '' ? null : rappel, refus?.instantMs ?? 0);

  /** La couleur refusée se voit sur le dessin, puis s'en va. Rien n'est peint pour de bon. */
  const [essaiVisible, fixerEssaiVisible] = useState(false);
  useEffect(() => {
    const montrer = refus !== null && refus.motif === 'couleur-fausse';
    fixerEssaiVisible(montrer);
    if (!montrer) return undefined;
    const minuterie = setTimeout(() => {
      fixerEssaiVisible(false);
    }, DUREE_ESSAI_MS);
    return () => {
      clearTimeout(minuterie);
    };
  }, [refus]);
  const essai = useMemo(
    () => (essaiVisible && refus !== null && refus.couleur !== null
      ? { region: refus.region, couleur: refus.couleur }
      : null),
    [essaiVisible, refus]
  );

  const nombreRegionsAttendues = useMemo(
    () => new Set(contenu.consignes.flatMap((consigne) => consigne.cibles.map((cible) => cible.region))).size,
    [contenu.consignes]
  );

  return (
    <DispositionMoteur
      moteur="colorie"
      data-habillage={habillage.id}
      data-termine={etat.termineMs === null ? 'non' : 'oui'}
      scene={
        <CadreColoriage
          enfants={(loupeActive) => (
            <SceneSvg
              habillage={habillage}
              remplissages={etat.remplissages}
              regionEnDemonstration={regionEnDemonstration}
              regionEnRefus={etat.dernierRefus === null ? null : etat.dernierRefus.region}
              essai={essai}
              marqueRefus={etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs}
              animationsDesactivees={animationsDesactivees}
              nombreRegionsAttendues={nombreRegionsAttendues}
              regionsActives={etatConsigne?.ciblesRestantes.map((cible) => cible.region) ?? []}
              loupeActive={loupeActive}
              svgMarkup={svgMarkup}
              onPeindre={peindre}
            />
          )}
        />
      }
      // T94 (parent, 30 déc. 2026) : la phrase écrite pour l'exercice (T80) se lit dans la plaque du haut, plus
      // au-dessus des couleurs. À la fin, la dernière reste : la plaque ne se replie pas sous les yeux.
      regle={
        <CadreQuestion
          cle={etat.indexConsigne}
          animationsDesactivees={animationsDesactivees}
          className="regle-du-moment"
          data-regle-du-moment="colorie"
          data-cible-colorie="oui"
          role="status"
          aria-live="polite"
          aria-label={consigneLue}
        >
          <TexteColore texte={consigneLue} />
        </CadreQuestion>
      }
      reserve={
        <>
        {/* T10 — le repère commun, affiché sous la consigne de l'écran. */}
        <RepereEtape
          moteur="colorie"
          rang={etat.indexConsigne + 1}
          total={contenu.consignes.length}
          animationsDesactivees={animationsDesactivees}
        />
        <PaletteConsigne
          consignes={contenu.consignes}
          indexConsigne={etat.indexConsigne}
          nombreRestant={etatConsigne?.ciblesRestantes.length ?? 0}
          nuancier={nuancierDansLOrdreCommun(contenu.nuancierAutorise)}
          couleurChoisie={etat.couleurChoisie}
          niveauAide={etatConsigne === undefined ? 'aucune' : etatConsigne.niveauAide}
          couleurEnDemonstration={couleurEnDemonstration}
          animationsDesactivees={animationsDesactivees}
          onChoisir={choisir}
        />
        </>
      }
      pied={
        <p role="status" aria-live="polite" data-rappel={rappel === '' ? 'non' : 'oui'}>
          {ditParGobi ? '' : rappel}
        </p>
      }
    />
  );
}
