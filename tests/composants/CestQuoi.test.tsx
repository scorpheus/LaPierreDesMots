/** « C'est quoi ? » : la bonne technique pour chaque exercice, et des calculs justes dans les dessins. */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHEMINS } from '@pierre/partage/mathematiques';
import { CestQuoi } from '@client/mathematiques/explications/CestQuoi';
import { NOTIONS, notionDeLExercice } from '@client/mathematiques/explications/notions';

afterEach(cleanup);

describe('les explications des maths', () => {
  it('ouvre la technique de l’exercice : pair et impair, soustraction, dizaine cassée', () => {
    const exercices = CHEMINS.flatMap(({ pierres }) => pierres.flatMap((p) => p.exercices));
    const trouvees = new Set(exercices.map(notionDeLExercice));
    for (const { code } of NOTIONS) expect(trouvees, `aucun exercice n’ouvre « ${code} »`).toContain(code);
    for (const e of exercices) {
      if (e.type === 'pairs') expect(notionDeLExercice(e)).toBe('pairs');
      if (e.type === 'casser') expect(notionDeLExercice(e)).toBe('casser');
      if (e.type === 'pierres' && e.signe === '-') expect(notionDeLExercice(e)).toBe('soustraction');
    }
  });

  it('passe de la technique au carnet, puis à une autre, et se ferme', () => {
    const surFermer = vi.fn();
    render(<CestQuoi depart="casser" surFermer={surFermer} />);
    expect(document.querySelector('[data-panneau="notion-casser"]')?.textContent).toContain('Pour les grands');
    fireEvent.click(document.querySelector('[data-toutes]')!);
    expect(document.querySelectorAll('[data-notion]')).toHaveLength(NOTIONS.length);
    fireEvent.click(document.querySelector('[data-notion="pairs"]')!);
    expect(document.querySelector('[data-panneau="notion-pairs"]')).not.toBeNull();
    fireEvent.click(document.querySelector('.panneau__fermer')!);
    expect(surFermer).toHaveBeenCalledOnce();
  });

  it('n’écrit aucun calcul faux', () => {
    const calculs: string[] = [];
    for (const { code } of NOTIONS) {
      render(<CestQuoi depart={code} surFermer={() => undefined} />);
      for (const t of document.querySelectorAll('svg text')) {
        const egal = /^(\d+(?: [+−×] \d+)+) = (\d+(?: [+−×] \d+)*)$/u.exec((t.textContent ?? '').replaceAll(' €', ''));
        if (egal !== null) calculs.push(`${egal[1]!}=${egal[2]!}`);
      }
      cleanup();
    }
    const valeur = (texte: string): number => { const m = texte.split(' '); let v = Number(m[0]); for (let i = 1; i < m.length; i += 2) { const n = Number(m[i + 1]); v = m[i] === '+' ? v + n : m[i] === '−' ? v - n : v * n; } return v; };
    expect(calculs.length).toBeGreaterThan(10);
    for (const c of calculs) { const [g, d] = c.split('='); expect(valeur(g!), c).toBe(valeur(d!)); }
  });
});
