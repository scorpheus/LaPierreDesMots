import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface ElementRecette { id: string; paire?: string; voisines?: string[] }
interface ConsigneRecette {
  id: string; texte: string; options?: string[]; ordre?: string[]; parcours?: string[];
  aApparier?: string[]; aAttraper?: string[]; reponse?: string; cibles?: { region: string }[];
}
type ContenuRecette = Partial<Record<
  'cartes' | 'options' | 'elements' | 'cibles' | 'blocs' | 'etiquettes' | 'vignettes' | 'cases',
  ElementRecette[]
>> & { consignes?: ConsigneRecette[]; questions?: ConsigneRecette[] };
interface ExerciceRecette { id: string; jeu: { habillage: string; contenu: ContenuRecette } }
interface HabillageRecette {
  scene: { fichier: string; calques: { role: string; regions?: { id: string }[] }[] };
}
const RACINE = process.cwd();
const REGIONS = ['marais-jumeau', 'volcan', 'cite-des-histoires'] as const;
// Chaque région reçoit 4 exercices CE1-CE2 le 18 déc. 2026 (« Ajouter, garder »).
// La Cité reçoit en plus les 4 nœuds de compréhension déplacés (« met les dans la cité »).
const NOMBRE_ATTENDU = { 'marais-jumeau': 20, volcan: 20, 'cite-des-histoires': 25 } as const;

function lire<T>(chemin: string): T {
  return JSON.parse(readFileSync(join(RACINE, chemin), 'utf8')) as T;
}

function contenuDe(region: string): Array<{ chemin: string; exercice: ExerciceRecette }> {
  return readdirSync(join(RACINE, 'contenu/exercices', region))
    .filter((nom) => nom.endsWith('.json'))
    .sort()
    .map((nom) => ({ chemin: `contenu/exercices/${region}/${nom}`, exercice: lire<ExerciceRecette>(`contenu/exercices/${region}/${nom}`) }));
}

describe('recette ciblée Marais / Volcan / Cité', () => {
  it('sert exactement les 65 exercices des trois régions', () => {
    const exercices = REGIONS.flatMap((region) => contenuDe(region));
    expect(exercices).toHaveLength(65);
    for (const region of REGIONS) expect(contenuDe(region)).toHaveLength(NOMBRE_ATTENDU[region]);
  });

  it('garde chaque étape atteignable et chaque référence interne résolue', () => {
    for (const region of REGIONS) {
      for (const { chemin, exercice } of contenuDe(region)) {
        const contenu = exercice.jeu.contenu;
        const elements = [
          ...(contenu.cartes ?? []), ...(contenu.options ?? []), ...(contenu.elements ?? []),
          ...(contenu.cibles ?? []), ...(contenu.blocs ?? []), ...(contenu.etiquettes ?? []),
          ...(contenu.vignettes ?? []), ...(contenu.cases ?? []),
        ];
        const ids = new Set(elements.map((element) => element.id));
        for (const consigne of contenu.consignes ?? contenu.questions ?? []) {
          for (const id of [...(consigne.options ?? []), ...(consigne.ordre ?? []), ...(consigne.parcours ?? [])]) {
            expect(ids.has(id), `${chemin}:${consigne.id} référence ${id}`).toBe(true);
          }
          for (const paire of consigne.aApparier ?? []) {
            expect(elements.filter((element) => element.paire === paire), `${chemin}:${consigne.id} paire ${paire}`).toHaveLength(2);
          }
          for (const cible of consigne.aAttraper ?? []) expect(ids.has(cible), `${chemin}:${consigne.id} cible ${cible}`).toBe(true);
          if (consigne.reponse !== undefined) expect(consigne.options).toContain(consigne.reponse);
        }
        for (const element of elements) {
          for (const voisine of element.voisines ?? []) expect(ids.has(voisine), `${chemin}:${element.id} voisine ${voisine}`).toBe(true);
        }
      }
    }
  });

  it('associe chaque habillage livré à ses trois calques et garde les voix synchronisées', () => {
    const manifeste = lire<{ clips: { cle: string; empreinteTexte: string }[] }>('production/voix.lock.json');
    const empreintes = new Map(manifeste.clips.map((clip) => [clip.cle, clip.empreinteTexte.slice(0, 8)]));
    for (const region of REGIONS) {
      for (const { chemin, exercice } of contenuDe(region)) {
        const nomHabillage = exercice.jeu.habillage.split('.')[1];
        const fichierHabillage = `contenu/habillages/${region}/${nomHabillage}.habillage.json`;
        const habillage = lire<HabillageRecette>(fichierHabillage);
        const nomsCalques = new Set(habillage.scene.calques.map((calque) => calque.role));
        expect(nomsCalques, fichierHabillage).toEqual(new Set(['fond', 'coloriable', 'trait']));
        const zones = new Set(
          habillage.scene.calques.flatMap((calque) => (calque.regions ?? []).map((zone) => zone.id)),
        );
        for (const consigne of exercice.jeu.contenu.consignes ?? []) {
          for (const cible of consigne.cibles ?? []) expect(zones.has(cible.region), `${chemin}:${cible.region}`).toBe(true);
        }
        const fichierSvg = join(RACINE, 'contenu', habillage.scene.fichier);
        expect(statSync(fichierSvg).size, fichierSvg).toBeGreaterThan(1000);
        const textes = exercice.jeu.contenu.consignes ?? exercice.jeu.contenu.questions ?? [];
        for (const consigne of textes) {
          const empreinte = createHash('sha256').update(consigne.texte).digest('hex').slice(0, 8);
          // Décision du parent, 18 déc. 2026 : « Enlève les voix. » Aucune voix n'est plus exigée ; un clip qui existe doit rester juste.
          if (empreintes.has(`${exercice.id}/${consigne.id}`)) expect(empreintes.get(`${exercice.id}/${consigne.id}`), `${chemin}:${consigne.id}`).toBe(empreinte);
        }
      }
    }
  });
});
