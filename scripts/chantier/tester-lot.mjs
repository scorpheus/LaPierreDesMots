#!/usr/bin/env node
/**
 * Le « petit test » d'un agent du chantier français (plan du 18 déc. 2026, § 3.3 et § 4).
 *
 * Demande du parent (18-12) : « chaque agent pourra lancer son petit test ». Plusieurs agents
 * écrivent dans le même arbre : ce script ne prend JAMAIS les fichiers de `git status` (ceux des
 * autres agents), il ne teste que ce que l'agent nomme, et il isole ce qui se partagerait :
 *
 * - construction du client de test : dans `bac-a-sable/chantier-fr/<lot>/client-fige`, à lui ;
 * - artefacts Playwright : `bac-a-sable/chantier-fr/<lot>/pw`, rapport `line`, rien dans `tests/rapports/` ;
 * - `tsc -b` (écrit `partage/dist`, `serveur/dist`, partagés) : verrou de compilation, un à la fois ;
 * - navigateurs : jeton à 3 places (8 fils en priorité basse pour tous, `scripts/priorite-basse.mjs`).
 *
 * Usage :
 *   node scripts/chantier/tester-lot.mjs --lot <nom> [--moteurs m1,m2] [--noeuds id1,id2]
 *        [--specs tests/e2e/x.spec.ts,...] [--sans-navigateur] <fichiers touchés ou tests…>
 *
 *   fichiers : sources touchées (lint, tests portant leur nom, `vitest related` pour la logique)
 *              et fichiers de test Vitest à lancer.
 *   --moteurs : garde du socle (`socle-activite.spec.ts`) filtrée sur ces moteurs, 7 formats.
 *   --noeuds  : pilote tactile réel (`parcours-tactile-exhaustif.spec.ts`) sur ces nœuds,
 *               tablette et téléphone, avec rotation.
 *   --specs   : specs Playwright de plus (projets parcours, qualite, responsive).
 *
 * Sortie : une ligne par étape, les 25 dernières lignes d'une étape rouge, puis VERT ou ROUGE.
 * Code de sortie 0 seulement si tout est vert.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import '../priorite-basse.mjs';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = join(RACINE, 'bac-a-sable', 'chantier-fr');
const VERROUS = join(DOSSIER, 'verrous');
const PLACES_NAVIGATEUR = 3;

const debut = Date.now();
const argv = process.argv.slice(2);
function option(nom) {
  const i = argv.indexOf(nom);
  if (i < 0) return undefined;
  const valeur = argv[i + 1];
  argv.splice(i, 2);
  return valeur;
}
function drapeau(nom) {
  const i = argv.indexOf(nom);
  if (i < 0) return false;
  argv.splice(i, 1);
  return true;
}
const liste = (v) => (v === undefined ? [] : v.split(',').map((x) => x.trim()).filter(Boolean));

const lot = option('--lot');
const moteursGarde = liste(option('--moteurs'));
const noeuds = liste(option('--noeuds'));
const specs = liste(option('--specs'));
const sansNavigateur = drapeau('--sans-navigateur');
const fichiers = argv.filter((a) => !a.startsWith('--')).map((f) => f.replace(/\\/g, '/'));

if (lot === undefined || !/^[a-z0-9-]+$/.test(lot)) {
  console.error('tester-lot : --lot <nom> est obligatoire (lettres minuscules, chiffres, tirets).');
  process.exit(2);
}
const inconnus = fichiers.filter((f) => !existsSync(join(RACINE, f)));
if (inconnus.length > 0) {
  console.error(`tester-lot : fichiers introuvables : ${inconnus.join(', ')}`);
  process.exit(2);
}
if (fichiers.length === 0 && moteursGarde.length === 0 && noeuds.length === 0 && specs.length === 0) {
  console.error('tester-lot : rien à tester. Nommer des fichiers, --moteurs, --noeuds ou --specs.');
  process.exit(2);
}

const DOSSIER_LOT = join(DOSSIER, lot);
const CLIENT_FIGE = join(DOSSIER_LOT, 'client-fige');
mkdirSync(DOSSIER_LOT, { recursive: true });
mkdirSync(VERROUS, { recursive: true });

// ── Verrous : un dossier par place (mkdir est atomique). Une place tenue par un processus
//    mort se reprend : le pid est écrit dedans et vérifié.
function vivant(pid) {
  try { process.kill(pid, 0); return true; } catch (erreur) { return erreur.code === 'EPERM'; }
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function prendre(nom, places) {
  const t0 = Date.now();
  let annonce = false;
  for (;;) {
    for (let n = 1; n <= places; n += 1) {
      const chemin = join(VERROUS, `${nom}-${String(n)}`);
      try {
        mkdirSync(chemin);
        writeFileSync(join(chemin, 'pid'), `${String(process.pid)} ${lot}`);
        if (annonce) console.log(`  (${nom} obtenu après ${((Date.now() - t0) / 1000).toFixed(0)} s d'attente)`);
        return () => rmSync(chemin, { recursive: true, force: true });
      } catch {
        let pid = Number.NaN;
        try { pid = Number.parseInt(readFileSync(join(chemin, 'pid'), 'utf8'), 10); } catch { /* en cours d'écriture */ }
        const age = (() => { try { return Date.now() - statSync(chemin).mtimeMs; } catch { return 0; } })();
        if ((Number.isInteger(pid) && !vivant(pid)) || (Number.isNaN(pid) && age > 60_000)) {
          rmSync(chemin, { recursive: true, force: true });
        }
      }
    }
    if (!annonce) { console.log(`  … en attente d'une place « ${nom} » (${String(places)} en tout)`); annonce = true; }
    await attendre(3_000);
  }
}

const environnement = {
  ...process.env,
  FORCE_COLOR: '0',
  PIERRE_TRAVAILLEURS_VITEST: '2',
  PIERRE_CLIENT_TEST: CLIENT_FIGE,
};
function lancer(nom, commande, arguments_) {
  const t0 = Date.now();
  return new Promise((resoudre) => {
    const fils = spawn(commande, arguments_, { cwd: RACINE, env: environnement, shell: process.platform === 'win32' });
    let sortie = '';
    fils.stdout.on('data', (m) => { sortie += m; });
    fils.stderr.on('data', (m) => { sortie += m; });
    fils.on('close', (code) => {
      const duree = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`→ ${nom} … ${code === 0 ? 'VERT' : 'ROUGE'}  ${duree} s`);
      writeFileSync(join(DOSSIER_LOT, `${nom.replace(/[^a-z0-9]+/gi, '-')}.log`), sortie);
      if (code !== 0) {
        console.log(sortie.split(/\r?\n/).filter((l) => l.trim() !== '').slice(-25).map((l) => `    ${l}`).join('\n'));
      }
      resoudre({ nom, code: code ?? 1 });
    });
  });
}

// ── Ce que les fichiers nommés appellent.
const lintables = fichiers.filter((f) => /\.(ts|tsx|mjs|js)$/.test(f) && !f.startsWith('bac-a-sable/'));
const sourcesLogique = fichiers.filter((f) => /^(partage|serveur)\/src\/.*\.(ts|tsx)$/.test(f));
const testsVitest = fichiers.filter((f) => /^tests\/(unitaires|composants|api)\/.*\.test\.tsx?$/.test(f));
const nomsClient = fichiers.filter((f) => /^client\/src\/.*\.(ts|tsx)$/.test(f))
  .map((f) => f.split('/').at(-1).replace(/\.(ts|tsx)$/, ''))
  .concat(fichiers.map((f) => /^(?:partage|client)\/src\/moteurs\/([a-z]+)\//.exec(f)?.[1]).filter((m) => m && m !== 'commun')
    .map((m) => `Moteur${m[0].toUpperCase()}${m.slice(1)}`));
const testsDuClient = nomsClient.length === 0 ? [] : execFileSync('git', ['ls-files', 'tests/composants', 'tests/unitaires'], { cwd: RACINE, encoding: 'utf8' })
  .split(/\r?\n/).filter((f) => nomsClient.some((nom) => f.split('/').at(-1).startsWith(nom)) && /\.test\.tsx?$/.test(f));
const contenuTouche = fichiers.some((f) => f.startsWith('contenu/'));
const logiqueTouchee = fichiers.some((f) => /^(partage|serveur)\/src\//.test(f));
const navigateur = !sansNavigateur && (moteursGarde.length > 0 || noeuds.length > 0 || specs.length > 0);

console.log(`tester-lot ${lot} — ${String(fichiers.length)} fichier(s) ; garde : ${moteursGarde.join(', ') || '—'} ; nœuds : ${noeuds.join(', ') || '—'}\n`);

const etapes = [];
if (lintables.length > 0) etapes.push(lancer('lint', 'npx', ['eslint', ...lintables]));
if (contenuTouche || fichiers.length === 0) etapes.push(lancer('test-contenu', 'node', ['scripts/test-contenu.mjs']));
const projets = ['--project', 'unitaires', '--project', 'composants', '--project', 'api'];
if (sourcesLogique.length > 0) {
  etapes.push(lancer('vitest-related', 'npx', ['vitest', 'related', '--run', '--passWithNoTests',
    '--project', 'unitaires', '--project', 'api', ...sourcesLogique]));
}
const testsNommes = [...new Set([...testsVitest, ...testsDuClient])];
if (testsNommes.length > 0) {
  etapes.push(lancer(`vitest-${String(testsNommes.length)}-fichiers`, 'npx', ['vitest', 'run', '--passWithNoTests', ...projets, ...testsNommes]));
}

etapes.push((async () => {
  // `tsc -b` : toujours (le typage voit tout), sous verrou parce qu'il écrit des dossiers partagés.
  const rendre = await prendre('compilation', 1);
  let ts;
  try { ts = await lancer('typescript', 'npm', ['run', 'typescript']); } finally { rendre(); }
  if (!navigateur) return ts;
  if (ts.code !== 0) return { nom: 'navigateur (typescript rouge)', code: 1 };
  if (logiqueTouchee) console.log('  note : partage/serveur touchés — le serveur de test exécute serveur/dist, recompilé à l\'instant.');
  const construction = await lancer('construction-client', 'npm', ['run', 'construire:test', '-w', '@pierre/client', '--', '--outDir', CLIENT_FIGE, '--emptyOutDir']);
  if (construction.code !== 0) return construction;
  const rendreNav = await prendre('navigateur', PLACES_NAVIGATEUR);
  try {
    const commun = ['scripts/playwright.mjs', 'test', '--no-deps', '--workers=2', '--reporter=line', `--output=${join(DOSSIER_LOT, 'pw')}`];
    const suites = [];
    if (moteursGarde.length > 0) {
      suites.push(await lancer(`garde-socle-${moteursGarde.join('-')}`, 'node',
        [...commun, 'tests/qualite/socle-activite.spec.ts', '--project=qualite', '-g', `"socle — (${moteursGarde.join('|')}) —"`]));
    }
    if (noeuds.length > 0) {
      const motif = noeuds.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      suites.push(await lancer('pilote-tactile', 'node',
        [...commun, 'tests/e2e/parcours-tactile-exhaustif.spec.ts', '--project=parcours', '-g', `"(${motif}) \\("`]));
    }
    if (specs.length > 0) {
      suites.push(await lancer('specs', 'node', [...commun, ...specs, '--project=parcours', '--project=qualite', '--project=responsive']));
    }
    return { nom: 'navigateur', code: suites.some((s) => s.code !== 0) ? 1 : 0 };
  } finally { rendreNav(); }
})());

const resultats = await Promise.all(etapes);
const rouges = resultats.filter((r) => r.code !== 0);
console.log(`\n${rouges.length === 0 ? 'VERT' : `ROUGE — ${rouges.map((r) => r.nom).join(', ')}`} · ${((Date.now() - debut) / 1000).toFixed(1)} s · journaux : bac-a-sable/chantier-fr/${lot}/`);
process.exit(rouges.length === 0 ? 0 : 1);
