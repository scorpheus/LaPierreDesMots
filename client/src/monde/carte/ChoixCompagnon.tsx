import type { ReactElement } from 'react';
import type { CodeCompagnon, Compagnon } from '@pierre/partage';
import { PortraitDeGobi } from '../../composants/Gobi.js';
import type { StadeAffiche } from '../../composants/Gobi.js';
import { SpriteCompagnon } from '../../composants/SpriteCompagnon.js';
import type { Pouvoirs } from '../../composants/pouvoirs/use-pouvoirs.js';
import { PanneauCarte } from './PanneauCarte.js';

export interface ProprietesChoixCompagnon {
  /** `null` tant que le monde n'est pas arrivé : place vide, jamais l'œuf (plan § 1.6). */
  readonly stadeGobi: StadeAffiche;
  readonly compagnons: readonly Compagnon[];
  /** `null` : Gobi seul. */
  readonly choisi: CodeCompagnon | null;
  readonly pouvoirs?: Pouvoirs;
  readonly surChoisir: (compagnon: CodeCompagnon | null) => void;
  readonly surFermer: () => void;
}

/** « Qui vient avec toi ? » : on touche un ami, il est choisi, et il le reste. */
export function ChoixCompagnon({ stadeGobi, compagnons, choisi, pouvoirs = {}, surChoisir, surFermer }: ProprietesChoixCompagnon): ReactElement {
  return <PanneauCarte titre={'Qui vient avec toi\u00A0?'} surFermer={surFermer} repere={{ 'data-choix-compagnon': 'carte' }}>
    <div className="choix-compagnon__liste">
      <button type="button" className="cible choix-compagnon__tuile" data-choisir-compagnon="gobi" aria-pressed={choisi === null} onClick={() => surChoisir(null)}>
        <span className="choix-compagnon__portrait" aria-hidden="true"><PortraitDeGobi stade={stadeGobi} pouvoir={pouvoirs.gobi} /></span><strong>Gobi</strong>
      </button>
      {compagnons.map((compagnon, rang) => <button key={String(compagnon.code)} type="button" className="cible choix-compagnon__tuile" data-choisir-compagnon={String(compagnon.code)} aria-pressed={choisi === compagnon.code} onClick={() => surChoisir(compagnon.code)}>
        <span className="choix-compagnon__portrait" aria-hidden="true"><SpriteCompagnon code={compagnon.code} assetStatique={String(compagnon.asset)} pouvoir={pouvoirs[compagnon.code]} geste="attend" rang={rang} /></span><strong>{compagnon.libelle}</strong>
      </button>)}
    </div>
    {compagnons.length > 0 ? null : <p>D’autres amis t’attendent sur le chemin.</p>}
    <button type="button" className="cible carte-bt carte-bt--or" data-fermer-panneau="oui" onClick={surFermer}>C’est bon</button>
  </PanneauCarte>;
}
