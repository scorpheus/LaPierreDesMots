/**
 * Les chemins à l'écran : choisir, jouer une pierre, se tromper, demander l'aide, garder ses étoiles.
 * La règle est vérifiée ailleurs (`tests/unitaires/mathematiques/chemins.test.ts`) ; ici, ce que l'enfant voit.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Profil } from '@pierre/partage';
import {
  CHEMINS, CODES_LIEUX, cheminDe, creerPartieChemin, exerciceCourant, jouerChemin, prochainGeste, refusChemin, regleDe,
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

function envelopper(enfant: React.ReactElement, calme = false) {
  const services = { ...servicesDeTest(), haptique: { vibrer(): void {}, disponible: false }, retour };
  const magasin = creerMagasin(services);
  if (calme) magasin.setState({ animationsDesactivees: true });
  render(<FournisseurJeu valeur={{ services, magasin }}>{enfant}</FournisseurJeu>);
  return services;
}
const ecran = (): HTMLElement => document.querySelector<HTMLElement>('[data-vue-maths="pierre"]')!;
/** Tout ce qui se touche porte sa valeur, bouton ou zone de la scène. */
const commande = (valeur: number): Element => {
  const trouvee = document.querySelector(`[data-valeur="${String(valeur)}"]`);
  if (trouvee === null) throw new Error(`Rien à toucher pour ${String(valeur)} (${ecran().dataset['exercice'] ?? '?'})`);
  return trouvee;
};
/** Une face cachée d'abord : l'enfant tourne le solide jusqu'à la voir (rien ne se touche derrière). */
const tournerJusquA = (valeur: number): void => {
  for (const tour of ['droite', 'droite', 'droite', 'bas', 'droite', 'droite', 'droite', 'droite']) {
    if (document.querySelector(`[data-valeur="${String(valeur)}"]`) !== null) return;
    const bouton = document.querySelector(`[data-tourner="${tour}"]`);
    if (bouton === null) return;
    fireEvent.click(bouton);
    act(() => { vi.advanceTimersByTime(600); });
  }
};
/** Avance jusqu'à la prochaine image stable : la scène fête ou montre l'erreur pendant un délai du jeu. */
const laisserVoir = (): void => { act(() => { vi.runOnlyPendingTimers(); }); };

function fausse(partie: PartieChemin): number | null {
  const e = exerciceCourant(partie), regle = regleDe(e), juste = prochainGeste(e, partie.poses);
  const candidats = [...document.querySelectorAll('[data-valeur]')].map((n) => Number((n as HTMLElement).dataset['valeur']));
  return candidats.find((v) => v !== juste && jouerChemin(partie, { type: 'toucher', valeur: v }).retour?.type === 'refus' && regle.mode !== 'paire') ?? null;
}

beforeEach(() => { vi.useFakeTimers(); retour = { ...retour, depotCorrect: vi.fn(async () => undefined), depotRefuse: vi.fn(async () => undefined), palierFranchi: vi.fn(async () => undefined) }; });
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
      tournerJusquA(juste);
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

  it.each(pierres)('$chemin, pierre $rang ($type) : juste après une erreur, l’enfant peut rejouer (T89)', ({ chemin, rang, type }) => {
    envelopper(<EcranPierre chemin={chemin} rang={rang} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    let partie = creerPartieChemin(chemin, rang);
    const faux = fausse(partie);
    if (faux === null) return;
    fireEvent.click(commande(faux));
    partie = jouerChemin(partie, { type: 'toucher', valeur: faux });
    // À la scie, la planche coupée doit d'abord revenir entière.
    act(() => { vi.advanceTimersByTime(type === 'scie' ? 1000 : 500); });
    const juste = prochainGeste(exerciceCourant(partie), partie.poses)!;
    fireEvent.click(commande(juste));
    partie = jouerChemin(partie, { type: 'toucher', valeur: juste });
    expect(ecran().dataset['poses']).toBe(partie.poses.join('-'));
    expect(ecran().dataset['refus']).toBe('non');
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

  it.each([['marche', 0, 500, 200], ['marche', 2, 200, 100], ['chantier', 2, 500, 100]] as const)(
    'T93 — %s, pierre %i : toucher ce qui est posé le reprend, et « Enlève tout » vide tout', (chemin, rang, a, b) => {
      envelopper(<EcranPierre chemin={chemin} rang={rang} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
      const vider = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('[data-tout-enlever]')!;
      expect(vider().disabled).toBe(true);
      fireEvent.click(commande(a));
      fireEvent.click(commande(b));
      expect(ecran().dataset['poses']).toBe(`${String(a)}-${String(b)}`);
      fireEvent.click(document.querySelector('[data-enlever="0"]')!);
      expect(ecran().dataset['poses']).toBe(String(b));
      fireEvent.click(commande(a));
      expect(vider().disabled).toBe(false);
      fireEvent.click(vider());
      expect(ecran().dataset['poses']).toBe('');
      expect(document.querySelectorAll('[data-enlever]')).toHaveLength(0);
      expect(retour.depotRefuse).not.toHaveBeenCalled();
    });

  it('T93 — au panier, l’objet posé se reprend ; un exercice où l’on écrit n’a rien à enlever', () => {
    envelopper(<EcranPierre chemin="marche" rang={1} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    fireEvent.click(commande(2));
    fireEvent.click(document.querySelector('[data-enlever="0"]')!);
    expect(ecran().dataset['poses']).toBe('');
    cleanup();
    envelopper(<EcranPierre chemin="riviere" rang={2} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    expect(document.querySelector('[data-tout-enlever]')).toBeNull();
  });

  it('ne montre ni voix, ni bouton « Vérifier », ni main', () => {
    envelopper(<EcranPierre chemin="horloge" rang={0} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /vérifier|écouter/iu })).toBeNull();
    expect(document.querySelector('[class*="main-"]')).toBeNull();
  });
});

describe('la scie', () => {
  // Au format tablette, un centimètre vaut 64 unités et la planche commence à 28.
  const CM = 64, X = 28;
  const jouerJusquA = (index: number): PartieChemin => {
    let partie = creerPartieChemin('chantier', rangScie);
    while (partie.index < index) {
      const juste = prochainGeste(exerciceCourant(partie), partie.poses)!;
      fireEvent.click(commande(juste));
      laisserVoir();
      partie = jouerChemin(jouerChemin(partie, { type: 'toucher', valeur: juste }), { type: 'suivant' });
    }
    return partie;
  };
  const rangScie = 5 - [...cheminDe('chantier').pierres].reverse().findIndex((p) => p.type === 'scie');
  const morceau = (): { readonly x: number; readonly l: number; readonly dx: string } => {
    const g = document.querySelector<SVGGElement>('.chemin-morceau')!, bois = g.querySelector('rect')!;
    return { x: Number(bois.getAttribute('x')), l: Number(bois.getAttribute('width')), dx: g.style.getPropertyValue('--dx') };
  };
  const reste = (): { readonly x: number; readonly l: number } => {
    const bois = document.querySelector('[data-reste] rect')!;
    return { x: Number(bois.getAttribute('x')), l: Number(bois.getAttribute('width')) };
  };

  it('coupée à 4, la planche de 2 à 10 bouche le trou avec son morceau de droite', () => {
    envelopper(<EcranPierre chemin="chantier" rang={rangScie} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    const partie = jouerJusquA(2);
    expect(exerciceCourant(partie)).toEqual({ type: 'scie', debut: 2, longueur: 6 });
    fireEvent.click(commande(4));
    expect(ecran().dataset).toMatchObject({ reussi: 'oui', refus: 'non' });
    // Six centimètres dans le trou, partis de 4 ; il reste les deux centimètres de gauche, de 2 à 4.
    expect(morceau()).toEqual({ x: X, l: 6 * CM, dx: `${String(4 * CM)}px` });
    expect(reste()).toEqual({ x: X + 2 * CM, l: 2 * CM - 6 });
  });

  it('coupée à 8, elle le bouche avec son morceau de gauche', () => {
    envelopper(<EcranPierre chemin="chantier" rang={rangScie} stade="oeuf" surQuitter={vi.fn()} surFinie={vi.fn()} />);
    jouerJusquA(2);
    fireEvent.click(commande(8));
    expect(ecran().dataset['reussi']).toBe('oui');
    expect(morceau()).toEqual({ x: X, l: 6 * CM, dx: `${String(2 * CM)}px` });
    expect(reste()).toEqual({ x: X + 8 * CM + 6, l: 2 * CM - 6 });
  });
});

describe('les neuf lieux', () => {
  const pretes = async (): Promise<void> => { await waitFor(() => { expect(document.querySelectorAll('.chemin-porte:not(:disabled)')).toHaveLength(9); }); };
  const etat = (pierres: readonly PierreFinie[] = []) => ({ ok: true as const, valeur: { generationMaths: 2, pierres } });
  const monter = (api: Port, surRetour = vi.fn(), calme = false) => { services = envelopper(<ParcoursChemins profil={profil} surRetour={surRetour} apiMaths={api} chargerStade={async () => 'oeuf'} />, calme); return surRetour; };
  let services: ReturnType<typeof envelopper>;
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

  it('l’enfant choisit parmi neuf lieux ouverts, et revient par le bouton de retour', async () => {
    const surRetour = monter({ lireChemins: vi.fn(async () => etat()), finirPierre: vi.fn() });
    await pretes();
    for (const code of CODES_LIEUX) {
      ouvrir(code);
      expect(document.querySelector('[data-vue-maths="chemin"]')?.getAttribute('data-chemin')).toBe(code);
      expect(document.querySelectorAll('.chemin-pierre')).toHaveLength(6);
      expect(document.querySelectorAll('.chemin-pierre:not(:disabled)')).toHaveLength(1);
      // La suite ne se montre qu'une fois le chemin fini.
      expect(document.querySelector('[data-action="autre-moitie"]')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Revenir à la Vallée' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à la carte' }));
    expect(surRetour).toHaveBeenCalledOnce();
  });

  it('le chemin fini ouvre sa suite, numérotée à partir de 7, et l’on revient au début quand on veut', async () => {
    const pierres = Array.from({ length: 6 }, (_, rang) => ({ chemin: 'moulin' as const, rang, etoiles: 3 }));
    monter({ lireChemins: vi.fn(async () => etat(pierres)), finirPierre: vi.fn() });
    await pretes();
    const carte = document.querySelector('.chemin-porte[data-chemin="moulin"]')!;
    expect(carte.getAttribute('aria-label')).toContain('6 pierres sur 12');
    ouvrir('moulin');
    const vueChemin = (): HTMLElement => document.querySelector<HTMLElement>('[data-vue-maths="chemin"]')!;
    const numeros = (): readonly string[] => [...document.querySelectorAll('.chemin-pierre')].map((n) => /\d+/u.exec(n.textContent ?? '')?.[0] ?? '');
    expect(vueChemin().dataset['chemin']).toBe('moulin-suite');
    expect(numeros()[0]).toBe('7');
    expect(document.querySelectorAll('.chemin-pierre:not(:disabled)')).toHaveLength(1);
    fireEvent.click(document.querySelector('[data-action="autre-moitie"]')!);
    expect(vueChemin().dataset['chemin']).toBe('moulin');
    expect(document.querySelectorAll('.chemin-pierre:not(:disabled)')).toHaveLength(6);
    fireEvent.click(document.querySelector('[data-action="autre-moitie"]')!);
    expect(vueChemin().dataset['chemin']).toBe('moulin-suite');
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
    expect(document.querySelector('.chemin-porte[data-chemin="moulin"]')?.getAttribute('aria-label')).toContain('1 pierre sur 12');
  });

  // ── T74 et T75 : la fête d'une pierre, et celle d'un chemin ──
  const etoilesDe = (chemin: CodeChemin, ...etoiles: readonly number[]): readonly PierreFinie[] => etoiles.map((n, rang) => ({ chemin, rang, etoiles: n }));
  /** Un carnet qui retient : la meilleure note de chaque pierre, comme le serveur. */
  const carnet = (depart: readonly PierreFinie[], gagnees: number): Port => {
    let pierres = depart;
    return { lireChemins: vi.fn(async () => etat(pierres)), finirPierre: vi.fn(async (c: FinirPierre) => {
      const avant = pierres.find((p) => p.chemin === c.chemin && p.rang === c.rang)?.etoiles ?? 0;
      pierres = [...pierres.filter((p) => p.chemin !== c.chemin || p.rang !== c.rang), { chemin: c.chemin, rang: c.rang, etoiles: Math.max(avant, gagnees) }];
      return etat(pierres);
    }) };
  };
  /** Les sons de la fête ; celui du passage d'un exercice au suivant appartient au repère d'étape. */
  const sons = (): readonly string[] => services.audio.effets.filter((effet) => effet !== 'transition-noeud');
  const vue = (): HTMLElement => document.querySelector<HTMLElement>('[data-vue-maths]')!;
  /** Ouvre un chemin où il ne manque que la sixième pierre, et la joue sans faute. */
  const finirDerniere = async (chemin: CodeChemin, depart: readonly PierreFinie[], calme = false): Promise<void> => {
    monter(carnet(depart, 3), vi.fn(), calme);
    await pretes();
    ouvrir(chemin);
    vi.useFakeTimers();
    fireEvent.click(document.querySelector('.chemin-pierre[data-rang="5"]')!);
    await jouerPierre(chemin, 5);
  };

  it('une pierre finie sonne, puis ses étoiles arrivent une à une avec leur son', async () => {
    monter(carnet([], 3));
    await pretes();
    ouvrir('riviere');
    vi.useFakeTimers();
    fireEvent.click(document.querySelector('.chemin-pierre[data-rang="0"]')!);
    await jouerPierre('riviere', 0);
    expect(vue().dataset).toMatchObject({ vueMaths: 'reussite', animations: 'vives' });
    expect(sons()).toEqual(['fin-noeud']);
    expect(document.querySelectorAll('.chemin-etoile-arrive')).toHaveLength(3);
    expect(document.querySelectorAll('.chemin-confettis > i').length).toBeGreaterThan(0);
    act(() => { vi.runAllTimers(); });
    expect(sons()).toEqual(['fin-noeud', 'etoile', 'etoile', 'etoile']);
    // La phrase lue ne bouge pas.
    expect(document.querySelector('.activite-consigne-texte')!.closest('[class*="arrive"], [class*="saute"]')).toBeNull();
  });

  it('quitter la fête d’une pierre arrête ses sons', async () => {
    monter(carnet([], 3));
    await pretes();
    ouvrir('riviere');
    vi.useFakeTimers();
    fireEvent.click(document.querySelector('.chemin-pierre[data-rang="0"]')!);
    await jouerPierre('riviere', 0);
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    act(() => { vi.runAllTimers(); });
    expect(sons()).toEqual(['fin-noeud']);
  });

  it('sans animations, la fête s’entend et ne bouge pas', async () => {
    await finirDerniere('horloge', etoilesDe('horloge', 3, 3, 3, 3, 3), true);
    expect(vue().dataset).toMatchObject({ vueMaths: 'chemin-fini', animations: 'calmes' });
    expect(document.querySelector('.chemin-confettis')).toBeNull();
    expect(retour.palierFranchi).toHaveBeenCalledExactlyOnceWith('rare');
    act(() => { vi.runAllTimers(); });
    expect(retour.palierFranchi).toHaveBeenCalledOnce();
    expect(sons()).toEqual([]);
  });

  it('la sixième pierre ouvre la fête du chemin : le total, ce qui reste, et la pierre à rejouer', async () => {
    await finirDerniere('riviere', etoilesDe('riviere', 3, 2, 1, 3, 2));
    expect(vue().dataset).toMatchObject({ vueMaths: 'chemin-fini', chemin: 'riviere', etoilesTotal: '14', couronne: 'non' });
    expect(document.querySelectorAll('.chemin-fete__pierres [data-etoiles]')).toHaveLength(6);
    expect(vue().textContent).toContain('Il reste 4 étoiles.');
    expect(retour.palierFranchi).not.toHaveBeenCalled();
    act(() => { vi.runAllTimers(); });
    expect(sons()).toEqual(Array.from({ length: 6 }, () => 'etoile'));
    expect(retour.palierFranchi).toHaveBeenCalledExactlyOnceWith('rare');
    // La moins étoilée, tout de suite, avec d'autres nombres.
    fireEvent.click(screen.getByRole('button', { name: 'Jouer la pierre 3' }));
    expect(vue().dataset).toMatchObject({ vueMaths: 'pierre', chemin: 'riviere', pierre: '2', index: '0' });
  });

  it('avec les dix-huit étoiles, une couronne reste sur le chemin et sur la carte du lieu', async () => {
    await finirDerniere('marche', etoilesDe('marche', 3, 3, 3, 3, 3));
    expect(vue().dataset).toMatchObject({ vueMaths: 'chemin-fini', etoilesTotal: '18', couronne: 'oui' });
    expect(screen.queryByRole('button', { name: /^Jouer la pierre/u })).toBeNull();
    expect(vue().textContent).toContain('Joue encore avec d’autres nombres.');
    fireEvent.click(screen.getByRole('button', { name: 'Jouer encore' }));
    expect(vue().dataset).toMatchObject({ vueMaths: 'chemin', chemin: 'marche' });
    expect(vue().querySelector('[data-couronne="oui"]')).not.toBeNull();
    expect(vue().querySelector('.chemin-pierre__gain')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à la Vallée' }));
    expect(document.querySelectorAll('.chemin-porte [data-couronne="oui"]')).toHaveLength(1);
    expect(document.querySelector('.chemin-porte[data-chemin="marche"]')!.getAttribute('aria-label')).toContain('une couronne');
  });

  it('gagner la dernière étoile en rejouant ouvre la fête de la couronne ; rejouer ensuite reste une pierre ordinaire', async () => {
    monter(carnet(etoilesDe('riviere', 2, 3, 3, 3, 3, 3), 3));
    await pretes();
    // Le chemin fini ouvre sa suite : l'étoile qui manque est au début.
    ouvrir('riviere');
    fireEvent.click(document.querySelector('[data-action="autre-moitie"]')!);
    expect(vue().textContent).toContain('Il reste 1 étoile.');
    vi.useFakeTimers();
    const rejouer = async (): Promise<void> => {
      fireEvent.click(document.querySelector('.chemin-pierre[data-rang="0"]')!);
      for (let index = 0; index < 4; index += 1) {
        const [, a, signe, b] = /(\d+) ([+−]) (\d+) =/u.exec(document.querySelector('.chemin-dessin')!.textContent!)!;
        fireEvent.click(commande(signe === '+' ? Number(a) + Number(b) : Number(a) - Number(b)));
        await act(async () => { vi.runOnlyPendingTimers(); });
      }
    };
    await rejouer();
    expect(vue().dataset).toMatchObject({ vueMaths: 'chemin-fini', etoilesTotal: '18', couronne: 'oui' });
    fireEvent.click(screen.getByRole('button', { name: 'Jouer encore' }));
    await rejouer();
    expect(vue().dataset['vueMaths']).toBe('reussite');
  });

  it('sur le chemin, une pierre finie dit les étoiles qui restent à prendre', async () => {
    monter(carnet(etoilesDe('jardin', 3, 2, 1), 3));
    await pretes();
    ouvrir('jardin');
    const gains = [...document.querySelectorAll('.chemin-pierres > li')].map((li) => li.querySelector('.chemin-pierre__gain')?.textContent ?? '');
    expect(gains).toEqual(['', '+1', '+2', '', '', '']);
    expect(document.querySelector('.chemin-pierre[data-rang="2"]')!.getAttribute('aria-label')).toBe('Pierre 3, réussie, il reste 2 étoiles');
    // Un chemin pas encore fini : la pierre jaune d'abord.
    expect(vue().textContent).toContain('Touche la pierre jaune pour jouer.');
    expect(vue().querySelector('[data-couronne]')).toBeNull();
  });
});
