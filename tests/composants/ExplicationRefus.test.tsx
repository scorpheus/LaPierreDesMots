/** T81 — après une erreur, Gobi dit quoi regarder. Le passage de la phrase, du moteur à Gobi. */
import { act, cleanup, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { FournisseurExplicationRefus, useExplicationRefus } from '@client/activite/ExplicationRefus';
import { Gobi } from '@client/composants/Gobi';
import { FournisseurJeu } from '@client/etat/services';
import { creerMagasin } from '@client/etat/magasin';
import { lireJson, servicesDeTest } from '../configuration/preparation.js';
import type { SeuilsCascade } from '@pierre/partage';

afterEach(cleanup);

const PHRASE = 'Dans « midi », je lis un i. Il n’y a pas de a.';

function MoteurFactice({ texte, marque }: { readonly texte: string | null; readonly marque: number }): ReactElement {
  const ditParGobi = useExplicationRefus(texte, marque);
  return <p data-pied="oui">{ditParGobi ? '' : texte}</p>;
}

function Ecran({ texte, marque }: { readonly texte: string | null; readonly marque: number }): ReactElement {
  const [explication, fixer] = useState<string | null>(null);
  return (
    <>
      <FournisseurExplicationRefus recevoir={fixer}><MoteurFactice texte={texte} marque={marque} /></FournisseurExplicationRefus>
      <Gobi aide={null} niveau="aucune" explication={explication} surDemande={() => fixer(null)} />
    </>
  );
}

function dans(noeud: ReactElement): ReactElement {
  const services = servicesDeTest() as never;
  const magasin = creerMagasin(services, 1, lireJson<SeuilsCascade>('contenu/referentiel/parametres-recompenses.json'));
  return <FournisseurJeu valeur={{ services, magasin }}>{noeud}</FournisseurJeu>;
}

const gobi = (): HTMLElement => document.querySelector('aside.gobi') as HTMLElement;
/** L’affichage pose des espaces insécables autour des guillemets. */
const ditGobi = (): string => (gobi().textContent ?? '').replace(/[\u00a0\u202f]/gu, ' ');

describe('T81 — la phrase du refus passe par Gobi', () => {
  it('Gobi la dit, hésite, et le pied du moteur se tait', () => {
    render(dans(<Ecran texte={PHRASE} marque={1} />));
    expect(ditGobi()).toContain(PHRASE);
    expect(gobi().dataset['gobiDit']).toBe('erreur');
    expect(gobi().dataset['animationGobi']).toBe('hesitation');
    expect(document.querySelector('[data-pied]')?.textContent).toBe('');
  });

  it('elle s’efface quand l’enfant reprend, ou quand le moteur s’en va', () => {
    const rendu = render(dans(<Ecran texte={PHRASE} marque={1} />));
    rendu.rerender(dans(<Ecran texte={null} marque={0} />));
    expect(ditGobi()).not.toContain(PHRASE);
    expect(gobi().dataset['gobiDit']).toBe('invite');
  });

  it('« Aide-moi ! » passe devant, et la même erreur refaite est dite à nouveau', () => {
    const rendu = render(dans(<Ecran texte={PHRASE} marque={1} />));
    act(() => screen.getByRole('button', { name: /aide/iu }).click());
    expect(ditGobi()).not.toContain(PHRASE);
    rendu.rerender(dans(<Ecran texte={PHRASE} marque={2} />));
    expect(ditGobi()).toContain(PHRASE);
  });

  it('un moteur monté seul garde sa phrase dans son pied', () => {
    render(<MoteurFactice texte={PHRASE} marque={1} />);
    expect(document.querySelector('[data-pied]')?.textContent).toBe(PHRASE);
  });
});
