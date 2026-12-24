/**
 * T80 et T81 — moteurs `assemble`, `attrape`, `colorie` : la consigne écrite dit quoi faire sans donner
 * la réponse, et chaque mauvaise réponse possible reçoit une phrase courte, permise et VRAIE.
 *
 * Tous les exercices LIVRÉS, tous les refus que l'écran laisse faire, par le vrai réducteur. La vérité
 * d'une phrase est revérifiée par un autre chemin : les lettres du mot, ou les sons notés à la main.
 */
import { readdirSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';

import type { ContexteMoteur, Exercice, Habillage } from '@pierre/partage';
import { creerAlea } from '@partage/alea';
import { expliquerRefusAssemble } from '@partage/moteurs/assemble/explication';
import { moteurAssemble } from '@partage/moteurs/assemble/moteur';
import type { ContenuAssemble, EtatAssemble } from '@partage/moteurs/assemble/types';
import { expliquerRefusAttrape } from '@partage/moteurs/attrape/explication';
import { moteurAttrape } from '@partage/moteurs/attrape/moteur';
import type { ContenuAttrape, EtatAttrape } from '@partage/moteurs/attrape/types';
import { expliquerRefusColorie } from '@partage/moteurs/colorie/explication';
import type { ContenuColorie, MotifRefus } from '@partage/moteurs/colorie/types';
import type { ContenuGrave } from '@partage/moteurs/grave/types';
import { estAuLexique } from '../../scripts/generer-phonologie.mjs';
import { MOTS_DE_GOBI } from '../configuration/mots-de-gobi.js';
import { horlogeDeTest, lireJson } from '../configuration/preparation.js';

interface Livre<T> { readonly id: string; readonly habillage: string; readonly contenu: T }

function livres<T>(moteur: string): readonly Livre<T>[] {
  return readdirSync('contenu/exercices', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .map((f) => lireJson<Exercice>(`contenu/exercices/${f.replace(/\\/gu, '/')}`))
    .filter((e) => String(e.jeu.moteur) === moteur)
    .map((e) => ({ id: String(e.id), habillage: String(e.jeu.habillage), contenu: e.jeu.contenu as T }));
}

const ASSEMBLE = livres<ContenuAssemble>('assemble');
const GRAVE = livres<ContenuGrave>('grave');
const ATTRAPE = livres<ContenuAttrape>('attrape');
const COLORIE = livres<ContenuColorie>('colorie');

function validerContenu(schema: unknown, contenu: unknown): readonly unknown[] {
  const ajv = new (Ajv2020 as unknown as {
    new (options?: Record<string, unknown>): { compile(s: unknown): ((d: unknown) => boolean) & { errors?: unknown[] | null } };
  })({ allErrors: true, strict: false });
  const valider = ajv.compile(schema);
  return valider(contenu) ? [] : (valider.errors ?? ['refusé']);
}

const contexte = (graine = 1): ContexteMoteur => ({ alea: creerAlea(graine), horloge: horlogeDeTest() });
const mots = (texte: string): string[] =>
  texte.toLocaleLowerCase('fr-FR').replace(/\b(\p{L}|qu)’/gu, ' ').match(/\p{L}+/gu) ?? [];
const cites = (phrase: string): string[] => [...phrase.matchAll(/« ([^»]+) »/gu)].map((m) => m[1] ?? '');

/** Ce que toute phrase respecte ; `exercice` : les textes dont les mots sont permis. */
function controler(phrase: string, ou: string, exercice: string): void {
  expect(phrase, ou).not.toBe('');
  expect(phrase.length, `${ou} : ${phrase}`).toBeLessThanOrEqual(60);
  expect(phrase, ou).not.toMatch(/\bfaux|fausse|raté|erreur|perdu\b/iu);
  const permis = new Set([...mots(exercice), ...cites(phrase).flatMap(mots), ...MOTS_DE_GOBI]);
  const hors = mots(phrase).filter((m) => m.length > 1 && !permis.has(m) && !estAuLexique(m));
  expect(hors, `${ou} : ${phrase}`).toEqual([]);
}

describe('T80 — la consigne écrite, sans la réponse', () => {
  it.each(ASSEMBLE)('$id : la phrase dit quel mot écrire, sans l’écrire', ({ contenu }) => {
    for (const { texte, mot } of contenu.consignes) {
      expect(mots(texte)).not.toContain(mot);
      expect(texte).not.toMatch(/^(Assemble|Range) les syllabes pour écrire/u);
    }
    expect(new Set(contenu.consignes.map((c) => c.texte)).size).toBe(contenu.consignes.length);
  });

  it('les devinettes tiennent dans la liste CE1', () => {
    const hors = ASSEMBLE.filter((e) => !/enseigne|verbes/u.test(e.id)).flatMap((e) =>
      e.contenu.consignes.flatMap((c) => mots(c.texte))
        .filter((m) => m.length > 1 && !estAuLexique(m) && !MOTS_DE_GOBI.includes(m)));
    expect(hors).toEqual([]);
  });

  // T88 : le mot n'est plus écrit à recopier. Sans devinette honnête, l'enfant ne saurait pas quel mot écrire.
  it.each(GRAVE)('$id : grave — une devinette par mot, au lexique CE1, sans le mot', ({ contenu }) => {
    for (const { texte, mot, motsCles } of contenu.consignes) {
      expect(mots(texte)).not.toContain(mot);
      expect(texte).not.toMatch(/écrire ce mot|lettre/u);
      expect(mots(texte).filter((m) => m.length > 1 && !estAuLexique(m) && !MOTS_DE_GOBI.includes(m)), texte).toEqual([]);
      for (const cle of motsCles) expect(mots(texte), `${mot} : ${cle}`).toContain(cle);
    }
    expect(new Set(contenu.consignes.map((c) => c.texte)).size).toBe(contenu.consignes.length);
  });

  // « Les lucioles à attraper » demande de retrouver UN mot écrit : la consigne le donne, exprès.
  it.each(ATTRAPE.filter((e) => e.id !== 'clairiere-lucioles-attrape-01'))(
    '$id : la règle ne nomme aucun mot à attraper', ({ contenu }) => {
      for (const { texte } of contenu.consignes) {
        // « les mots » dit ce qu'on attrape ; « mots » est aussi une feuille, qui n'est pas désignée.
        const nommes = contenu.cibles.filter((c) => c.bonne && mots(texte.replace('les mots', '')).includes(c.libelle));
        expect(nommes.map((c) => c.libelle), texte).toEqual([]);
      }
    });

  it('les contenus passent le schéma que leur moteur publie', () => {
    for (const { id, contenu } of ASSEMBLE) expect(validerContenu(moteurAssemble.schemaContenu, contenu), id).toEqual([]);
    for (const { id, contenu } of ATTRAPE) expect(validerContenu(moteurAttrape.schemaContenu, contenu), id).toEqual([]);
    // Un seul bloc sans début écrit n'est pas un mot à assembler.
    const pluriels = ASSEMBLE.find((e) => e.id === 'volcan-train-pluriels-assemble-01')?.contenu as ContenuAssemble;
    const sansDebut = { ...pluriels, consignes: pluriels.consignes.map(({ debut: _debut, ...reste }) => reste) };
    expect(validerContenu(moteurAssemble.schemaContenu, sansDebut)).not.toEqual([]);
  });

  it('le train des pluriels : le début est écrit, la fin se choisit parmi trois', () => {
    const { contenu } = ASSEMBLE.find((e) => e.id === 'volcan-train-pluriels-assemble-01') as Livre<ContenuAssemble>;
    const etat = moteurAssemble.creerEtat({ contenu, habillage: {} as Habillage, ...contexte() });
    contenu.consignes.forEach((consigne, i) => {
      const libelles = (etat.etapes[i]?.ordreAvecIntrus ?? []).map((id) => contenu.blocs.find((b) => b.id === id)?.libelle);
      expect(libelles).toHaveLength(3);
      expect(new Set(libelles).size).toBe(3);
      expect(`${consigne.debut ?? ''}${contenu.blocs.find((b) => b.id === consigne.solution[0])?.libelle ?? ''}`).toBe(consigne.mot);
      expect([etat.etapes[i]?.modeReponse, etat.etapes[i]?.nbElements]).toEqual(['qcm-3', null]);
    });
  });
});

describe('T80 — attrape : une cible qui répond à la règle affichée se prend', () => {
  it.each(ATTRAPE)('$id : dans n’importe quel ordre, sans refus, jusqu’au bout', ({ contenu }) => {
    for (let graine = 1; graine <= 40; graine += 1) {
      const c = contexte(graine);
      let etat: EtatAttrape = moteurAttrape.creerEtat({ contenu, habillage: {} as Habillage, ...c });
      const tailles = etat.etapes.map((e) => e.restantes.length);
      while (etat.termineMs === null) {
        const regle = contenu.consignes[etat.indexEtape]?.texte;
        const permises = contenu.consignes.filter((k) => k.texte === regle).flatMap((k) => k.aAttraper)
          .filter((id) => etat.acquis[id] === undefined);
        const cible = c.alea.melanger(permises)[0] ?? '';
        etat = moteurAttrape.reduire(etat, { type: 'toucher', cible }, c);
        expect(etat.dernierRefus, `${String(regle)} ${cible}`).toBeNull();
        expect(etat.acquis[cible]).toBe('attrapee');
      }
      expect(Object.keys(etat.acquis)).toHaveLength(tailles.reduce((a, b) => a + b, 0));
      expect(etat.etapes.every((e) => e.nbErreurs === 0 && e.finMs !== null)).toBe(true);
    }
  });

  it('une cible d’une AUTRE règle reste refusée, sans rien changer', () => {
    const { contenu } = ATTRAPE.find((e) => e.id === 'foret-muette-feuilles-attrape-01') as Livre<ContenuAttrape>;
    const etat = moteurAttrape.creerEtat({ contenu, habillage: {} as Habillage, ...contexte() });
    const apres = moteurAttrape.reduire(etat, { type: 'toucher', cible: 'feuille-tapis' }, contexte());
    expect(apres.dernierRefus?.motif).toBe('cible-hors-consigne');
    expect(apres.etapes.map((e) => e.restantes)).toEqual(etat.etapes.map((e) => e.restantes));
  });
});

describe('T81 — assemble', () => {
  it.each(ASSEMBLE)('$id : une phrase vraie pour chaque mauvaise pose', ({ contenu }) => {
    const c = contexte();
    let etat: EtatAssemble = moteurAssemble.creerEtat({ contenu, habillage: {} as Habillage, ...c });
    let vues = 0;
    contenu.consignes.forEach((consigne, indexEtape) => {
      const n = consigne.solution.length;
      const libelle = (id: string): string => contenu.blocs.find((b) => b.id === id)?.libelle ?? '';
      // Toutes les façons d'avoir déjà rangé une partie du mot.
      for (let masque = 0; masque < 2 ** n - 1; masque += 1) {
        const ranges = consigne.solution.filter((_, i) => (masque >> i) % 2 === 1);
        const avant = ranges.reduce((e, id) =>
          moteurAssemble.reduire(e, { type: 'poser', bloc: id, case: consigne.solution.indexOf(id) }, c), etat);
        for (const bloc of avant.etapes[indexEtape]?.ordreAvecIntrus ?? []) for (let rang = 0; rang < n; rang += 1) {
          if (ranges.includes(bloc)) continue;
          const { dernierRefus, acquis } = moteurAssemble.reduire(avant, { type: 'poser', bloc, case: rang }, c);
          if (dernierRefus === null) continue;
          const phrase = expliquerRefusAssemble({ contenu, indexEtape, acquis, bloc, rangCase: rang, motif: dernierRefus.motif });
          const ou = `${consigne.mot} : ${libelle(bloc)} en case ${String(rang + 1)}`;
          controler(phrase, ou, '');
          vues += 1;
          const [cite = ''] = cites(phrase);
          if (dernierRefus.motif === 'case-occupee') { expect(cite).toBe(''); continue; }
          expect(cite, ou).not.toBe(consigne.mot);
          expect(cite, ou).not.toBe(libelle(consigne.solution[rang] ?? ''));
          if (phrase.includes('ne commence pas par')) expect(consigne.mot.startsWith(cite), ou).toBe(false);
          else if (phrase.includes('ne finit pas par')) expect(consigne.mot.endsWith(cite), ou).toBe(false);
          else if (phrase.startsWith('Ici, tu lis')) {
            expect(cite).toBe(`${consigne.debut ?? ''}${consigne.solution.map((id, i) => libelle(i === rang ? bloc : id)).join('')}`);
          } else expect(cite, ou).toBe(libelle(bloc));
        }
      }
      etat = consigne.solution.reduce((e, id, i) => moteurAssemble.reduire(e, { type: 'poser', bloc: id, case: i }, c), etat);
    });
    expect(etat.termineMs).not.toBeNull();
    expect(vues).toBeGreaterThan(0);
  });
});

/** La prononciation des mots des règles de son, notée à la main (`~` : voyelle nasale, `S` : ch). */
const SONS: Readonly<Record<string, string>> = {
  dent: 'd a~', vent: 'v a~', grand: 'g r a~', enfant: 'a~ f a~', orange: 'o r a~ Z', viande: 'v j a~ d',
  bonbon: 'b o~ b o~', lapin: 'l a p e~',
  roi: 'r w a', noix: 'n w a', soir: 's w a r', étoile: 'e t w a l', poire: 'p w a r', toit: 't w a', loup: 'l u', four: 'f u r',
  cheval: 'S @ v a l', cochon: 'k o S o~', bouche: 'b u S', vache: 'v a S', quille: 'k i j', queue: 'k 2', musique: 'm y z i k',
  quatre: 'k a t r', phare: 'f a r', dauphin: 'd o f e~', phrase: 'f r a z', éléphant: 'e l e f a~', lune: 'l y n', robe: 'r o b',
};
const SON_DE_LA_REGLE: Readonly<Record<string, string>> = { an: 'a~', oi: 'w a', ch: 'S', c: 'k', f: 'f' };
const VERBES = ['jouer', 'manger', 'lire', 'rire', 'regarder', 'écrire'];
const porte = (mot: string, son: string): boolean => {
  if (SONS[mot] === undefined) throw new Error(`prononciation à noter : ${mot}`);
  return ` ${SONS[mot]} `.includes(` ${SON_DE_LA_REGLE[son] ?? '?'} `);
};

describe('T81 — attrape', () => {
  it.each(ATTRAPE)('$id : une phrase vraie pour chaque mauvaise cible, à chaque étape', ({ contenu }) => {
    const c = contexte();
    let etat: EtatAttrape = moteurAttrape.creerEtat({ contenu, habillage: {} as Habillage, ...c });
    let vues = 0;
    contenu.consignes.forEach((consigne, indexEtape) => {
      for (const { id, libelle } of contenu.cibles.filter((k) => etat.acquis[k.id] === undefined)) {
        const { dernierRefus } = moteurAttrape.reduire(etat, { type: 'toucher', cible: id }, c);
        const son = /le son (\p{L}+) (?:comme|de «)/u.exec(consigne.texte)?.[1];
        const finale = /finissent par un (\p{L})\b/u.exec(consigne.texte)?.[1];
        // La règle affichée et le verdict disent la même chose, pour TOUTES les cibles à l'écran.
        const repond = son !== undefined ? porte(libelle, son)
          : finale !== undefined ? libelle.endsWith(finale)
            : consigne.texte.includes('verbes') ? VERBES.includes(libelle)
              : consigne.texte.includes('un s') ? libelle.includes('s')
                : consigne.texte.includes('« eau »') ? libelle.endsWith('eau')
                  : cites(consigne.texte).includes(libelle);
        expect(dernierRefus === null, `${consigne.texte} / ${libelle}`).toBe(repond);
        if (dernierRefus === null) continue;
        const phrase = expliquerRefusAttrape({ contenu, indexEtape, cible: id, motif: dernierRefus.motif });
        controler(phrase, `${consigne.texte} / ${libelle}`, consigne.texte);
        vues += 1;
        expect(cites(phrase)).toEqual([libelle]);
        const lettre = /finit par un (\p{L})\./u.exec(phrase)?.[1];
        if (lettre !== undefined) expect(libelle.endsWith(lettre)).toBe(true);
        const absente = /pas de (\p{L}) dans/u.exec(phrase)?.[1];
        if (absente !== undefined) expect(libelle).not.toContain(absente);
      }
      etat = consigne.aAttraper.reduce((e, cible) => moteurAttrape.reduire(e, { type: 'toucher', cible }, c), etat);
    });
    expect(etat.termineMs).not.toBeNull();
    expect(vues).toBeGreaterThan(0);
  });

  it('un double toucher ne fait rien dire', () => {
    const { contenu } = ATTRAPE[0] as Livre<ContenuAttrape>;
    expect(expliquerRefusAttrape({ contenu, indexEtape: 0, cible: contenu.cibles[0]?.id ?? null, motif: 'cible-deja-attrapee' })).toBe('');
  });
});

describe('T81 — colorie', () => {
  const HABILLAGES = readdirSync('contenu/habillages', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.habillage.json'))
    .map((f) => lireJson<Habillage>(`contenu/habillages/${f.replace(/\\/gu, '/')}`));

  it.each(COLORIE)('$id : une phrase pour chaque couleur et chaque partie', ({ contenu, habillage }) => {
    const regions = HABILLAGES.find((h) => String(h.id) === habillage)?.scene.calques
      .filter((calque) => calque.role === 'coloriable').flatMap((calque) => calque.regions) ?? [];
    expect(regions.length).toBeGreaterThan(0);
    const dire = (motif: MotifRefus, region: (typeof regions)[number], couleur: ContenuColorie['nuancierAutorise'][number] | null): string => {
      const phrase = expliquerRefusColorie({ refus: { region: region.id, couleur, motif, instantMs: 1 }, libelleRegion: region.libelle });
      controler(phrase, `${region.libelle} ${String(couleur)}`, region.libelle);
      return phrase;
    };
    for (const { cibles } of contenu.consignes) for (const cible of cibles) {
      const region = regions.find((r) => r.id === cible.region);
      if (region === undefined) throw new Error(`région absente : ${cible.region}`);
      for (const couleur of contenu.nuancierAutorise.filter((k) => k !== cible.couleur)) {
        const phrase = dire('couleur-fausse', region, couleur);
        expect(mots(phrase)).toContain(couleur);
        expect(mots(phrase)).not.toContain(cible.couleur);
      }
    }
    for (const region of regions) {
      dire('region-hors-consigne', region, 'rouge');
      dire('region-deja-peinte', region, 'rouge');
      dire('aucune-couleur-choisie', region, null);
    }
  });
});
