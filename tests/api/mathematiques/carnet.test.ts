import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { monterApplication, type ApplicationDeTest } from '../../configuration/preparation.js';

/**
 * Ce que l'ancienne Vallée a laissé en base (retirée le 23 déc. 2026) : plus rien n'y écrit, mais les
 * réussites et les trouvailles se lisent encore. Les lignes sont posées telles que l'ancien jeu les écrivait.
 */
describe('le carnet maths d’avant les six chemins', () => {
  let contexte: ApplicationDeTest;
  let profil: string;

  beforeEach(async () => {
    contexte = await monterApplication();
    profil = (await contexte.application.inject({ method: 'POST', url: '/api/profils', payload: { prenom: 'Alma' } })).json<{ id: string }>().id;
  });
  afterEach(async () => { await contexte.fermer(); });
  const lire = async (id: string) => contexte.application.inject({ method: 'GET', url: `/api/mathematiques/etat?profilId=${id}` });

  it('est vide pour un profil neuf, et refuse un profil inconnu ou absent de la demande', async () => {
    expect((await lire(profil)).json()).toEqual({ ok: true, valeur: { generationMaths: 0, recompenses: [], tentatives: [] } });
    expect((await lire('personne')).statusCode).toBe(404);
    expect((await contexte.application.inject({ method: 'GET', url: '/api/mathematiques/etat' })).statusCode).toBe(400);
  });

  it('rend les réussites et les trouvailles déjà gagnées, à leur profil seulement', async () => {
    const { base } = contexte;
    base.prepare(`INSERT INTO sessions_projets_maths (id, profil_id, generation_maths, cle_creation, empreinte_creation, projet_id,
      version_projet, variables_json, plan_json, transformation_id, cadeau_id, cadeau_type, cree_le)
      VALUES ('s1', ?, 0, 'cle', 'e', 'MAT-PON-P01', 1, '{}', '[]', 'pont', 'maths-souvenir-ponts', 'souvenir', '2026-10-01')`).run(profil);
    base.prepare(`INSERT INTO instances_maths (id, profil_id, generation_maths, cle_creation, empreinte_creation, famille, niveau,
      modele_id, version_modele, version_generateur, graine, signature, session_projet_id, projet_id, projet_etape, instance_json, cree_le)
      VALUES ('i1', ?, 0, 'cle', 'e', 'MAT-PON-01', 'exploration', 'planches', 1, 2, 42, 's', 's1', 'MAT-PON-P01', 0, '{}', '2026-10-01')`).run(profil);
    base.prepare(`INSERT INTO tentatives_maths (id, instance_id, profil_id, generation_maths, cle_geste, empreinte_requete, famille, niveau,
      session_projet_id, projet_id, projet_etape, nb_erreurs, aide_utilisee, etoiles, solution_json, notions_json, contexte_json, termine_le)
      VALUES ('t1', 'i1', ?, 0, 'fin', 'e', 'MAT-PON-01', 'exploration', 's1', 'MAT-PON-P01', 0, 1, 'indice', 1, '{"longueur":8}', '["math.mesure"]', '{}', '2026-10-02')`).run(profil);
    base.prepare(`INSERT INTO recompenses_maths (profil_id, projet_id, session_id, cadeau_id, categorie, attribue_le)
      VALUES (?, 'MAT-PON-P01', 's1', 'maths-souvenir-ponts', 'souvenir', '2026-10-02')`).run(profil);

    expect((await lire(profil)).json()).toEqual({ ok: true, valeur: { generationMaths: 0,
      recompenses: [{ projetId: 'MAT-PON-P01', cadeauId: 'maths-souvenir-ponts', categorie: 'souvenir', attribueLe: '2026-10-02' }],
      tentatives: [{ id: 't1', instanceId: 'i1', definition: { modeleId: 'planches', versionModele: 1, versionGenerateur: 2, graine: 42 },
        termineLe: '2026-10-02', famille: 'MAT-PON-01', niveau: 'exploration', projetId: 'MAT-PON-P01', erreursValidees: 1,
        aide: 'indice', solution: { longueur: 8 }, etoiles: 1, notions: ['math.mesure'], contexte: {} }] } });
    const autre = (await contexte.application.inject({ method: 'POST', url: '/api/profils', payload: { prenom: 'Lila' } })).json<{ id: string }>().id;
    expect((await lire(autre)).json()).toMatchObject({ valeur: { recompenses: [], tentatives: [] } });
  });
});
