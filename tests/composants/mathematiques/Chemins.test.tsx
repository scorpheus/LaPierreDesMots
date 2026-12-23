/**
 * Les six chemins à l'écran : choisir, jouer une pierre, se tromper, demander l'aide, garder ses étoiles.
 * La règle est vérifiée ailleurs (`tests/unitaires/mathematiques/chemins.test.ts`) ; ici, ce que l'enfant voit.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Profil } from '@pierre/partage';
import {
  CHEMINS, cheminDe, creerPartieChemin, exerciceCourant, jouerChemin, prochainGeste, refusChemin, regleDe,
  type CodeChemin, type FinirPierre, type PartieChemin, type PierreFinie, type PortApiMaths,
} from '@pierre/partage/mathematiques';
import { EcranPierre } from '@client/mathematiques/chemins/EcranPierre';
import { ParcoursChemins } from '@client/mathematiques/chemins/ParcoursChemins';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { profilDeTest } from '../donnees-ecrans.js';
import { servicesDeTest } from '../../configuration/preparation.js';

type Port = Pick<PortApiMaths, 'lireChemins' | 'finirPierre'>;
const profil = { ...profilDeTest('profil-chemins', 'Alma'), generationMaths: 2 } as Profil;
let retour = { depotCorrect: vi.fn(async () => undefined), depotRefuse: vi.fn(async () => undefined), palierFranchi: vi.fn(async () => undefined), reinitialiserSerie: vi.fn(), animationsDesactivees: true };

function envelopper(enfant: React.ReactElement) {
  const services = { ...servicesDeTest(), haptique: { vibrer(): void {}, disponible: false }, retour };
  return render(<FournisseurJeu valeur={{ services, magasin: creerMagasin(services) }}>{enfant}</FournisseurJeu>);
}
const ecran = (): HTMLElement => document.querySelector<HTMLElement>('[data-vue-maths="pierre"]')!;
/** Tout ce qui se touche porte sa valeur, bouton ou zone de la scène. */
const commande = (valeur: number): Element => {
  const trouvee = document.querySelector(`[data-valeur="${String(valeur)}"]`);
  if (trouvee === null) throw new Error(`Rien à toucher pour ${String(valeur)} (${ecran().dataset['exercice'] ?? '?'})`);
  return trouvee;
};
/** Avance jusqu'à la prochaine image stable : la scène fête ou montre l'erreur pendant un délai du jeu. */
const laisserVoir = (): void => { act(() => { vi.runOnlyPendingTimers(); }); };

function fausse(partie: PartieChemin): number | null {
  const e = exerciceCourant(partie), regle = regleDe(e), juste = prochainGeste(e, partie.poses);
  const candidats = [...document.querySelectorAll('[data-valeur]')].map((n) => Number((n as HTMLElement).dataset['valeur']));
  return candidats.find((v) => v !== juste && jouerChemin(partie, { type: 'toucher', valeur: v }).retour?.type === 'refus' && regle.mode !== 'paire') ?? null;
}

beforeEach(() => { vi.useFakeTimers(); retour = { ...retour, depotCorrect: vi.fn(async () => undefined), depotRefuse: vi.fn(async () => undefined) }; });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('une pierre du chemin', () => {
  const pierres = CHEMINS.flatMap((c) => c.pierres.map((p, rang) => ({ chemin: c.code, rang, type: p.type })));
  it.each(pierres)('$chemin, pierre $rang ($type) : se joue en entier, avec une erreur qui ne reprend rien', ({ chemin, rang }) => {
    const surFinie = vi.fn();
    envelopper(<EcranPierre chemin={chemin} rang={rang} stade="oeuf" surQuitter={vi.fn()} surFinie={surFinie} />);
    let partie = creerPartieChemin(chemin, rang), erreurs = 0;
    for (let gestes = 0; !partie.terminee && gestes < 80; gestes += 1) {
      const e = exerciceCourant(partie);
      expect(ecran().dataset['index']).toBe(String(partie.index));
      expect(ecran().dataset['poses']).toBe(partie.poses.join('-'));
      const faux = erreurs === 0 ? fausse(partie) : null;
      if (faux !== null) {
        const avant = partie.poses;
        fireEvent.click(commande(faux));
        partie = jouerChemin(partie, { type: 'toucher', valeur: faux });
        erreurs += 1;
        expect(partie.poses).toEqual(avant);
        expect(document.body.textContent).toContain(refusChemin(e, partie.retour?.type === 'refus' ? partie.retour.essai : [], partie.poses));
        laisserVoir();
        expect(ecran().dataset['refus']).toBe('non');
        expect(ecran().dataset['poses']).toBe(avant.join('-'));
      }
      const juste = prochainGeste(e, partie.poses)!;
      fireEvent.click(commande(juste));
      partie = jouerChemin(partie, { type: 'toucher', valeur: juste });
      if (!partie.reussi) continue;
      expect(ecran().dataset['reussi']).toBe('oui');
      expect(document.body.textContent).toContain('Bien joué');
      laisserVoir();
      if (!partie.terminee) partie = jouerChemin(partie, { type: 'suivant' });
    }
    expect(surFinie).toHaveBeenCalledOnce();
    expect(surFinie.mock.calls[0]![0]).toMatchObject({ terminee: true, erreurs, aideUtilisee: false });
  });

  it('Gobi aide en deux temps : une phrase, puis la bonne réponse entourée de bleu', () => {
    envelopper(<EcranPierre chemin="riviere" rang={0} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    // Un bouton porte le bleu commun à tous les jeux, une zone de la scène son équivalent dessiné.
    const entouree = () => document.querySelectorAll('.aide-cible, .chemin-touchable--cible');
    expect(entouree()).toHaveLength(0);
    const demander = (): void => { fireEvent.click(screen.getByRole('button', { name: /Aide-moi|aide/iu })); };
    demander();
    expect(ecran().dataset['aide']).toBe('1');
    expect(entouree()).toHaveLength(0);
    demander();
    expect(ecran().dataset['aide']).toBe('2');
    expect(entouree()).toHaveLength(1);
    const partie = creerPartieChemin('riviere', 0);
    expect(entouree()[0]!.getAttribute('data-valeur')).toBe(String(prochainGeste(exerciceCourant(partie), [])));
  });

  it('se joue aussi au clavier quand il faut écrire des chiffres', () => {
    const rang = cheminDe('riviere').pierres.findIndex((p) => p.type === 'porte');
    envelopper(<EcranPierre chemin="riviere" rang={rang} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    const premier = prochainGeste(exerciceCourant(creerPartieChemin('riviere', rang)), [])!;
    fireEvent.keyDown(window, { key: String(premier), code: `Digit${String(premier)}` });
    expect(ecran().dataset['poses']).toBe(String(premier));
  });

  it('ne montre ni voix, ni bouton « Vérifier », ni main', () => {
    envelopper(<EcranPierre chemin="horloge" rang={0} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /vérifier|écouter/iu })).toBeNull();
    expect(document.querySelector('[class*="main-"]')).toBeNull();
  });
});

describe('les six chemins', () => {
  const pretes = async (): Promise<void> => { await waitFor(() => { expect(document.querySelectorAll('.chemin-porte:not(:disabled)')).toHaveLength(6); }); };
  const etat = (pierres: readonly PierreFinie[] = []) => ({ ok: true as const, valeur: { generationMaths: 2, pierres } });
  const monter = (api: Port, surRetour = vi.fn()) => { envelopper(<ParcoursChemins profil={profil} surRetour={surRetour} apiMaths={api} chargerStade={async () => 'oeuf'} />); return surRetour; };
  const ouvrir = (chemin: CodeChemin): void => { fireEvent.click(document.querySelector(`.chemin-porte[data-chemin="${chemin}"]`)!); };
  /** Joue la première pierre sans faute, au doigt. */
  const jouerPierre = async (chemin: CodeChemin, rang: number): Promise<void> => {
    let partie = creerPartieChemin(chemin, rang);
    for (let gestes = 0; !partie.terminee && gestes < 80; gestes += 1) {
      const juste = prochainGeste(exerciceCourant(partie), partie.poses)!;
      fireEvent.click(commande(juste));
      partie = jouerChemin(partie, { type: 'toucher', valeur: juste });
      if (!partie.reussi) continue;
      await act(async () => { vi.runOnlyPendingTimers(); });
      if (!partie.terminee) partie = jouerChemin(partie, { type: 'suivant' });
    }
  };
  beforeEach(() => { vi.useRealTimers(); });

  it('l’enfant choisit parmi six chemins ouverts, et revient par le bouton de retour', async () => {
    const surRetour = monter({ lireChemins: vi.fn(async () => etat()), finirPierre: vi.fn() });
    await pretes();
    for (const c of CHEMINS) {
      ouvrir(c.code);
      expect(document.querySelector('[data-vue-maths="chemin"]')?.getAttribute('data-chemin')).toBe(c.code);
      expect(document.querySelectorAll('.chemin-pierre')).toHaveLength(6);
      expect(document.querySelectorAll('.chemin-pierre:not(:disabled)')).toHaveLength(1);
      fireEvent.click(screen.getByRole('button', { name: 'Revenir à la Vallée' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à la carte' }));
    expect(surRetour).toHaveBeenCalledOnce();
  });

  it('une pierre finie s’inscrit une fois, donne ses étoiles et ouvre la suivante', async () => {
    const finirPierre = vi.fn(async (c: FinirPierre) => etat([{ chemin: c.chemin, rang: c.rang, etoiles: 3 }]));
    monter({ lireChemins: vi.fn(async () => etat()), finirPierre });
    await pretes();
    ouvrir('riviere');
    fireEvent.click(document.querySelector('.chemin-pierre[data-rang="0"]')!);
    vi.useFakeTimers();
    await jouerPierre('riviere', 0);
    vi.useRealTimers();
    expect(document.querySelector('[data-vue-maths="reussite"] [data-etoiles]')?.getAttribute('data-etoiles')).toBe('3');
    expect(finirPierre).toHaveBeenCalledOnce();
    expect(finirPierre.mock.calls[0]![0]).toMatchObject({ profilId: 'profil-chemins', generationMaths: 2, chemin: 'riviere', rang: 0, erreurs: 0, aideUtilisee: false });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(document.querySelector('.chemin-pierre[data-rang="0"]')?.getAttribute('data-etat')).toBe('finie');
    expect(document.querySelector<HTMLButtonElement>('.chemin-pierre[data-rang="1"]')?.disabled).toBe(false);
  });

  it('une pierre finie se rejoue avec d’autres nombres, depuis la réussite ou le chemin, sans perdre ses étoiles', async () => {
    const finirPierre = vi.fn(async (c: FinirPierre) => etat([{ chemin: c.chemin, rang: c.rang, etoiles: 3 }]));
    monter({ lireChemins: vi.fn(async () => etat()), finirPierre });
    await pretes();
    ouvrir('riviere');
    const calcul = (): string => document.querySelector('.chemin-dessin')!.textContent!;
    const premiere = (): void => { fireEvent.click(document.querySelector('.chemin-pierre[data-rang="0"]')!); };
    premiere();
    expect(calcul()).toContain('6 + 4 =');
    vi.useFakeTimers();
    await jouerPierre('riviere', 0);
    fireEvent.click(screen.getByRole('button', { name: 'Encore une fois' }));
    expect(ecran().dataset).toMatchObject({ vueMaths: 'pierre', chemin: 'riviere', pierre: '0', index: '0' });
    const vus = new Set<string>();
    for (let partie = 0; partie < 3; partie += 1) {
      vus.add(calcul());
      let erreur = partie === 0;
      for (let index = 0; index < 4; index += 1) {
        const [, a, b] = /(\d+) \+ (\d+) =/u.exec(calcul())!;
        if (erreur) { fireEvent.click(commande(Number(a) + Number(b) + 1)); await act(async () => { vi.runOnlyPendingTimers(); }); erreur = false; }
        fireEvent.click(commande(Number(a) + Number(b)));
        await act(async () => { vi.runOnlyPendingTimers(); });
      }
      expect(document.querySelector('[data-vue-maths="reussite"]')).not.toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
      // Deux étoiles cette fois : les trois déjà gagnées restent.
      expect(document.querySelector('.chemin-pierres [data-etoiles]')?.getAttribute('data-etoiles')).toBe('3');
      if (partie < 2) premiere();
    }
    vi.useRealTimers();
    expect(vus.size).toBeGreaterThan(1);
    expect(finirPierre).toHaveBeenCalledTimes(4);
    expect(finirPierre.mock.calls[1]![0]).toMatchObject({ chemin: 'riviere', rang: 0, erreurs: 1 });
    expect(new Set(finirPierre.mock.calls.map(([c]) => c.cleGeste)).size).toBe(4);
  });

  it('une sauvegarde qui échoue ne reprend pas la pierre, et se retente avec la même clé', async () => {
    const finirPierre = vi.fn<Port['finirPierre']>()
      .mockResolvedValueOnce({ ok: false, erreur: { code: 'stockage', message: 'plein' } })
      .mockImplementation(async (c) => etat([{ chemin: c.chemin, rang: c.rang, etoiles: 3 }]));
    monter({ lireChemins: vi.fn(async () => etat()), finirPierre });
    await pretes();
    ouvrir('horloge');
    fireEvent.click(document.querySelector('.chemin-pierre[data-rang="0"]')!);
    vi.useFakeTimers();
    await jouerPierre('horloge', 0);
    vi.useRealTimers();
    await screen.findByText('La sauvegarde attend encore.');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(document.querySelector('.chemin-pierre[data-rang="0"]')?.getAttribute('data-etat')).toBe('finie');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    await waitFor(() => { expect(screen.queryByText('La sauvegarde attend encore.')).toBeNull(); });
    expect(finirPierre).toHaveBeenCalledTimes(2);
    expect(finirPierre.mock.calls[1]![0].cleGeste).toBe(finirPierre.mock.calls[0]![0].cleGeste);
  });

  it('un carnet illisible se dit et se retente, sans carte qui répond dans le vide', async () => {
    const lireChemins = vi.fn<Port['lireChemins']>().mockRejectedValueOnce(new Error('hors ligne')).mockResolvedValue(etat([{ chemin: 'moulin', rang: 0, etoiles: 2 }]));
    monter({ lireChemins, finirPierre: vi.fn() });
    await screen.findByText('Le carnet des nombres ne s’ouvre pas encore.');
    expect(document.querySelectorAll('.chemin-porte:not(:disabled)')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    await pretes();
    expect(document.querySelector('.chemin-porte[data-chemin="moulin"]')?.getAttribute('aria-label')).toContain('1 pierre sur 6');
  });
});
