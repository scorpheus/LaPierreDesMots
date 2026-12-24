import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import type { PaquetNoeud } from '@pierre/partage';
import { EcranChaudron } from '@client/ecrans/EcranChaudron';
import { DESSINS } from '@client/chaudron/dessins';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';
import { lireJson, servicesDeTest } from '../configuration/preparation.js';

const paquet = {
  noeud: lireJson('contenu/noeuds/galeries-12.json'),
  exercice: lireJson('contenu/exercices/galeries/paroi-libre-01.json'),
  habillage: lireJson('contenu/habillages/campement/chaudron.habillage.json'),
} as PaquetNoeud;

function monter(surRetour: () => void): void {
  const base = servicesDeTest();
  const haptique = creerHaptiqueMuette();
  const services = {
    ...base,
    haptique,
    retour: creerRetourSensoriel({
      audio: base.audio,
      haptique,
      animationsDesactivees: true,
      emettreParticules: () => undefined,
    }),
  };
  const magasin = creerMagasin(services);
  render(
    <FournisseurJeu valeur={{ services, magasin }}>
      <EcranChaudron surRetour={surRetour} />
    </FournisseurJeu>,
  );
}

/** Ouvre un dessin depuis le mur, une fois les dessins gardés relus. */
async function ouvrir(dessin: string): Promise<void> {
  const carte = document.querySelector<HTMLButtonElement>(`[data-dessin="${dessin}"]`)!;
  await waitFor(() => expect(carte.disabled).toBe(false));
  fireEvent.click(carte);
}

afterEach(() => cleanup());

describe('activité libre du chaudron', () => {
  it('interdit aussi la journalisation lorsque l’ancien nœud libre est lancé directement', () => {
    const base = servicesDeTest();
    const haptique = creerHaptiqueMuette();
    const magasin = creerMagasin({ ...base, haptique, retour: creerRetourSensoriel({
      audio: base.audio, haptique, animationsDesactivees: true, emettreParticules: () => undefined,
    }) });
    magasin.getState().demarrerNoeud(paquet);
    expect(magasin.getState().journalise).toBe(false);
    magasin.getState().demarrerNoeud({ ...paquet, noeud: { ...paquet.noeud, progression: true } });
    expect(magasin.getState().journalise).toBe(true);
  });

  it('T91 — offre plusieurs dessins, dont l’image existe', () => {
    monter(vi.fn());
    const cartes = [...document.querySelectorAll('[data-dessin]')];
    expect(cartes.map((carte) => carte.getAttribute('data-dessin'))).toEqual(DESSINS.map((dessin) => dessin.id));
    expect(DESSINS.length).toBeGreaterThanOrEqual(6);
    for (const dessin of DESSINS) expect(existsSync(`contenu/${dessin.image}`), dessin.image).toBe(true);
  });

  it('T91 — l’atelier est prêt au premier toucher : remplir, en rouge', async () => {
    monter(vi.fn());
    await ouvrir('chaudron');
    expect(document.querySelector('[data-moteur="libre"] canvas[data-plateau="regions"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Remplir' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'rouge' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Annuler' }).disabled).toBe(true);
  });

  it('T91 — la loupe attend un endroit, puis rend le dessin entier', async () => {
    monter(vi.fn());
    await ouvrir('cite');
    const page = () => document.querySelector('.chaudron-page')?.getAttribute('data-loupe');
    fireEvent.click(screen.getByRole('button', { name: 'Loupe' }));
    expect(page()).toBe('choisir');
    expect(screen.getByText('Touche ce que tu veux voir en grand.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Gomme' }));
    expect(page(), 'prendre un outil abandonne la loupe').toBe('non');
  });

  it('T91 — prendre une couleur rend le pinceau à qui tenait la gomme', async () => {
    monter(vi.fn());
    await ouvrir('chaudron');
    fireEvent.click(screen.getByRole('button', { name: 'Gomme' }));
    fireEvent.click(screen.getByRole('button', { name: 'bleu' }));
    expect(screen.getByRole('button', { name: 'Gros pinceau' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('ne démarre pas un nœud pédagogique et ne montre pas de récompense : « J’ai fini » encadre le dessin', async () => {
    const surRetour = vi.fn();
    monter(surRetour);
    await ouvrir('foret');
    fireEvent.click(screen.getByRole('button', { name: 'J’ai fini' }));

    expect(document.querySelector('[data-ecran="recompense"]')).toBeNull();
    expect(document.querySelector('[data-ecran="chaudron"]')?.getAttribute('data-vue')).toBe('fini');
    expect(screen.getByRole('img', { name: 'La forêt' })).toBeDefined();
    expect(surRetour).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Je continue celui-ci' }));
    expect(document.querySelector('[data-moteur="libre"]')).not.toBeNull();
  });

  it('la sortie reste à un toucher, à chaque moment', async () => {
    const surRetour = vi.fn();
    monter(surRetour);
    const sortir = (): void => { fireEvent.click(screen.getByRole('button', { name: '← Le campement' })); };
    sortir();
    await ouvrir('marais');
    sortir();
    fireEvent.click(screen.getByRole('button', { name: 'J’ai fini' }));
    sortir();
    expect(surRetour).toHaveBeenCalledTimes(3);
  });
});
