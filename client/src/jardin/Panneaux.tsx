/** Les trois petits panneaux du jardin : choisir ses graines, regarder son panier, aller jouer. */
import type { ReactElement } from 'react';
import { CODES_ESPECES, type CodeEspece, type EtatJardin } from '@pierre/partage/jardin';
import { Panneau } from '../composants/Panneau.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { Outil } from './outils.js';
import { Recolte } from './plantes.js';
import { CONSIGNES_JARDIN, NOMS_ESPECES, TEXTES_JARDIN } from './textes.js';

export function ChoixDesGraines({ etat, surChoix, surFermer }: { readonly etat: EtatJardin; readonly surChoix: (espece: CodeEspece) => void; readonly surFermer: () => void }): ReactElement {
  return (
    <Panneau nom="graines" titre={TEXTES_JARDIN.choix} surFermer={surFermer}>
      <div className="jardin-especes" data-nombre={String(etat.especesOuvertes.length)}>
        {etat.especesOuvertes.map((espece) => (
          <button key={espece} type="button" className="cible jardin-espece" data-choix-espece={espece} aria-label={NOMS_ESPECES[espece]} onClick={() => { surChoix(espece); }}>
            <Recolte espece={espece} /><span><TexteColore texte={NOMS_ESPECES[espece]} /></span>
          </button>
        ))}
      </div>
    </Panneau>
  );
}

/** Ce qui reste dans le panier, en silhouette ce qui est à découvrir, et le chemin du chaudron. */
export function PanierDesRecoltes({ etat, surCuisiner, surFermer }: { readonly etat: EtatJardin; readonly surCuisiner: () => void; readonly surFermer: () => void }): ReactElement {
  return (
    <Panneau nom="panier" titre={TEXTES_JARDIN.panier} surFermer={surFermer}>
      <ul className="jardin-especes" data-nombre={String(CODES_ESPECES.length)}>
        {CODES_ESPECES.map((espece) => {
          const nombre = etat.panier[espece] ?? 0, connue = (etat.recoltes[espece] ?? 0) > 0 || etat.especesOuvertes.includes(espece);
          return (
            <li key={espece} className="jardin-espece" data-recolte={espece} data-nombre={String(nombre)} data-connue={connue ? 'oui' : 'non'}
              aria-label={connue ? `${NOMS_ESPECES[espece]} : ${String(nombre)}` : 'Une plante à découvrir'}>
              <Recolte espece={espece} />{connue ? <b className="jardin-pastille">{nombre}</b> : null}
              <span aria-hidden="true">{connue ? <TexteColore texte={NOMS_ESPECES[espece]} /> : '?'}</span>
            </li>
          );
        })}
      </ul>
      {Object.values(etat.panier).some((n) => n > 0) ? <button type="button" className="cible cible-appel jardin-cuisiner" data-vers="cuisine" onClick={surCuisiner}>Au chaudron !</button> : null}
    </Panneau>
  );
}

export function AllerJouer({ surJouer, surFermer }: { readonly surJouer: () => void; readonly surFermer: () => void }): ReactElement {
  return (
    <Panneau nom="jouer" titre={CONSIGNES_JARDIN.jouer} surFermer={surFermer}>
      <div className="jardin-jouer"><Outil code="planter" />
        <button type="button" className="cible cible-appel" onClick={surJouer}><span aria-hidden="true">🗺️</span><span>La carte</span></button></div>
    </Panneau>
  );
}
