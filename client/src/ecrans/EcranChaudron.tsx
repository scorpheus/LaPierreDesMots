/**
 * Le chaudron du campement (T91) : un mur de dessins, un atelier pour les peindre, et le dessin fini dans son
 * cadre. Activité libre : aucune tentative, étoile ni récompense n'entre dans le journal de l'enfant.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { urlAsset } from '../api/client.js';
import { Atelier } from '../chaudron/Atelier.js';
import { DESSINS, garderDessin, lireDessin } from '../chaudron/dessins.js';
import type { Dessin, DessinPeint } from '../chaudron/dessins.js';
import { EnteteActivite } from '../composants/activite/EnteteActivite.js';
import { useEtatJeu } from '../etat/services.js';
import { effacerParticules } from '../gamefeel/particules.js';
import { INVITE_LIBRE } from '../moteurs/libre/MoteurLibre.js';
import '../styles/activites.css';
import '../chaudron/chaudron.css';

type Vue = 'mur' | 'atelier' | 'fini';

const CONSIGNES: Readonly<Record<Vue, string>> = {
  mur: 'Choisis un dessin.',
  atelier: INVITE_LIBRE,
  fini: 'Quel beau dessin !',
};

export function EcranChaudron({ surRetour }: { readonly surRetour: () => void }): ReactElement {
  const animationsDesactivees = useEtatJeu((etat) => etat.animationsDesactivees);
  const profil = useEtatJeu((etat) => (etat.profil === null ? 'sans-joueur' : String(etat.profil.id)));
  const [peints, fixerPeints] = useState<Readonly<Record<string, DessinPeint>>>({});
  const [lus, fixerLus] = useState(false);
  const [choisi, fixerChoisi] = useState<Dessin | null>(null);
  const [vue, fixerVue] = useState<Vue>('mur');
  /** Les écritures se suivent : la dernière peinture est toujours celle qui reste. */
  const ecriture = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    // Une gerbe née sur l'écran précédent ne doit pas traverser l'entrée du chaudron.
    effacerParticules();
    let vivant = true;
    fixerLus(false);
    void Promise.all(DESSINS.map(async ({ id }) => [id, await lireDessin(profil, id)] as const)).then((liste) => {
      if (!vivant) return;
      fixerPeints(Object.fromEntries(liste.filter((entree): entree is readonly [string, DessinPeint] => entree[1] !== null)));
      fixerLus(true);
    });
    return () => { vivant = false; };
  }, [profil]);

  const garder = useCallback((id: string, peint: DessinPeint): void => {
    fixerPeints((avant) => ({ ...avant, [id]: peint }));
    ecriture.current = ecriture.current.then(() => garderDessin(profil, id, peint)).catch(() => undefined);
  }, [profil]);

  const peint = choisi === null ? undefined : peints[choisi.id];

  return (
    <main data-ecran="chaudron" data-activite="libre" data-vue={vue} className="ecran-activite ecran-chaudron"
      style={{ '--decor-chaudron': `url("${urlAsset('assets/decors/monde-couleurs.webp')}")` } as CSSProperties}>
      <EnteteActivite className="entete-chaudron" destination="campement" libelleRetour="Le campement" nomRetour="← Le campement" surRetour={surRetour}>
        <h1 className="titre activite-titre">{vue === 'mur' || choisi === null ? 'Le chaudron à couleurs' : choisi.titre}</h1>
        <p className="activite-consigne-texte">{CONSIGNES[vue]}</p>
      </EnteteActivite>

      {vue === 'mur' ? (
        <div className="chaudron-mur" data-pret={lus ? 'oui' : 'non'}>
          {DESSINS.map((dessin) => {
            const apercu = peints[dessin.id]?.apercu;
            return (
              <button key={dessin.id} type="button" className="chaudron-carte" data-dessin={dessin.id}
                data-peint={apercu === undefined ? 'non' : 'oui'} disabled={!lus}
                onClick={() => { fixerChoisi(dessin); fixerVue('atelier'); }}>
                <img src={apercu ?? urlAsset(dessin.image)} alt="" draggable={false} />
                <span className="titre">{dessin.titre}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {vue === 'atelier' && choisi !== null ? (
        <Atelier key={choisi.id} dessin={choisi} depart={peint ?? null} animationsDesactivees={animationsDesactivees}
          surPeint={(nouveau) => { garder(choisi.id, nouveau); }} surFini={() => { fixerVue('fini'); }} />
      ) : null}

      {vue === 'fini' && choisi !== null ? (
        <div className="chaudron-fin" data-animations={animationsDesactivees ? 'calmes' : 'vives'}>
          <div className="chaudron-cadre">
            <img src={peint?.apercu ?? urlAsset(choisi.image)} alt={choisi.titre} />
          </div>
          <div className="chaudron-suite">
            <button type="button" className="cible chaudron-fini" data-action="autre-dessin" onClick={() => { fixerVue('mur'); }}>Un autre dessin</button>
            <button type="button" className="cible" data-action="continuer" onClick={() => { fixerVue('atelier'); }}>Je continue celui-ci</button>
          </div>
        </div>
      ) : null}
    </main>
  );
}
