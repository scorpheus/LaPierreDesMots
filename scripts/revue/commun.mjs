// Outils communs du banc de revue du parent (`revue.bat`).
//
// Le banc tourne sur SA base (`bac-a-sable/revue/revue.db`) et SES ports : le jeu de l'enfant
// (`demarrer.bat`, port 8080, `donnees/pierre.db`) n'est jamais touché.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DOSSIER_REVUE = join(RACINE, 'bac-a-sable', 'revue');
export const BASE_REVUE = join(DOSSIER_REVUE, 'revue.db');
export const CLIENT_TEST_REVUE = join(DOSSIER_REVUE, 'client-test');
export const PORT_JEU = Number(process.env['PIERRE_REVUE_PORT_JEU'] ?? 8091);
export const PORT_REVUE = Number(process.env['PIERRE_REVUE_PORT'] ?? 8090);

/** Lance le vrai serveur du jeu sur la base du banc, avec le client demandé. */
export function lancerServeurJeu({ client, port = PORT_JEU, base = BASE_REVUE }) {
  const fils = spawn(process.execPath, ['serveur/dist/index.js'], {
    cwd: RACINE,
    env: {
      ...process.env,
      PIERRE_PORT: String(port),
      PIERRE_HOTE: '127.0.0.1',
      PIERRE_BASE: base,
      PIERRE_CONTENU: 'contenu',
      PIERRE_CLIENT: client,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let erreurs = '';
  fils.stderr.on('data', (morceau) => { erreurs += morceau; });
  const pret = (async () => {
    for (let essai = 0; essai < 200; essai += 1) {
      if (fils.exitCode !== null) throw new Error(`le serveur du jeu s'est arrêté (code ${fils.exitCode}) : ${erreurs.slice(-800)}`);
      try {
        const reponse = await fetch(`http://127.0.0.1:${port}/api/sante`);
        if (reponse.ok) return;
      } catch { /* pas encore à l'écoute */ }
      await new Promise((r) => { setTimeout(r, 100); });
    }
    throw new Error(`le serveur du jeu ne répond pas sur ${port}`);
  })();
  const arreter = () => new Promise((r) => {
    if (fils.exitCode !== null) { r(); return; }
    fils.once('exit', () => r());
    fils.kill();
  });
  return { fils, pret, arreter, url: `http://127.0.0.1:${port}` };
}

/** Les 76 nœuds dans l'ordre du tableau des retours (E01 → E76), qui suit l'ordre des régions. */
export function noeudsDansLOrdre() {
  const tableau = readFileSync(join(RACINE, 'Docs', 'tableau-retours.md'), 'utf8');
  const lignes = [...tableau.matchAll(/^\| (E\d{2,3}) \| ([a-z-]+-\d{2}) \| ([a-z]+) \| ([^|]+)\|[^|]*\| ([^|]+)\|/gmu)];
  const connus = new Set(readdirSync(join(RACINE, 'contenu', 'noeuds')).map((f) => f.replace(/\.json$/u, '')));
  const noeuds = lignes.map((l) => ({
    numero: l[1], noeud: l[2], moteur: l[3], titre: l[4].trim(), statut: l[5].trim(),
  }));
  const absents = noeuds.filter((n) => !connus.has(n.noeud));
  if (absents.length > 0) throw new Error(`tableau des retours : nœuds inconnus ${absents.map((n) => n.noeud).join(', ')}`);
  if (noeuds.length !== connus.size) throw new Error(`tableau des retours : ${noeuds.length} lignes pour ${connus.size} nœuds livrés`);
  return noeuds;
}

export function existe(chemin) { return existsSync(chemin); }
