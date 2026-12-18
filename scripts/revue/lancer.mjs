// Banc de revue du parent — `revue.bat`.
//
// Demande du parent (18-12) : « utiliser un système où je puisse tester rapidement, faire un retour
// rapide de tout ce qui reste, quoi, tout ce qui n'est pas validé » ; « je valide sur l'ordinateur,
// mais il faudrait que ça soit valide sur tablette, mais ça je peux pas le tester ».
//
// Ce que fait ce script, dans l'ordre :
//   1. reconstruit le jeu (jamais une construction périmée) ;
//   2. lance le VRAI serveur du jeu sur SA base (`bac-a-sable/revue/revue.db`), jamais celle de
//      l'enfant, et y sème un profil par état de progression (`semer.mjs`) ;
//   3. relance ce serveur avec la construction de PRODUCTION, celle que l'enfant joue ;
//   4. sert sur http://localhost:8090/revue une page qui montre chaque élément non validé du tableau
//      des retours aux formats MESURÉS de la tablette (800×1100 en portrait, 1100×700 tournée), et
//      enregistre « bon » / « pas bon » + une note dans `bac-a-sable/revue/retours.jsonl`.
//
// La page et le jeu partagent une seule origine (8090) : tout ce qui n'est pas `/revue…` est relayé
// au serveur du jeu. C'est ce qui permet à la page de choisir le joueur de chaque cadre.
//
// Usage : node scripts/revue/lancer.mjs [--sans-construire] [--neuf] [--tout] [--progression] [--transverses]
//   --neuf  : nouvelle base (fichier daté), si des parties jouées ont fait dériver les profils.
//   --tout  : montre aussi les exercices déjà validés et ceux à corriger.
//   --a-corriger : montre aussi les exercices « 🔧 À corriger » (masqués : ils attendent du travail).
//   --progression : ajoute un élément campement, carte et coffre à trois moments de la partie.
//   --transverses : ajoute les points transverses (T…) non validés.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { join } from 'node:path';

import {
  BASE_REVUE, CLIENT_TEST_REVUE, DOSSIER_REVUE, PORT_JEU, PORT_REVUE, RACINE,
  lancerServeurJeu, noeudsDansLOrdre,
} from './commun.mjs';
import { semerEtats } from './semer.mjs';

const options = new Set(process.argv.slice(2));
mkdirSync(DOSSIER_REVUE, { recursive: true });
const FICHIER_RETOURS = join(DOSSIER_REVUE, 'retours.jsonl');
const base = options.has('--neuf')
  ? join(DOSSIER_REVUE, `revue-${new Date().toISOString().slice(0, 19).replace(/[:T]/gu, '-')}.db`)
  : BASE_REVUE;

function npm(...args) {
  const npmCli = join(process.execPath, '..', 'node_modules', 'npm', 'bin', 'npm-cli.js');
  const r = spawnSync(process.execPath, [npmCli, ...args], { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) {
    console.error(`${r.stdout}\n${r.stderr}`.split(/\r?\n/u).filter((l) => l.trim() !== '').slice(-30).join('\n'));
    throw new Error(`échec : npm ${args.join(' ')}`);
  }
}

// ── 1. Construire
if (!options.has('--sans-construire')) {
  console.log('1/4 Construction du jeu (production et test)…');
  npm('run', 'construire');
  npm('run', 'construire:test', '-w', '@pierre/client', '--', '--outDir', '../bac-a-sable/revue/client-test', '--emptyOutDir');
}
if (!existsSync(join(RACINE, 'client', 'dist', 'index.html')) || !existsSync(join(CLIENT_TEST_REVUE, 'index.html'))) {
  throw new Error('construction absente : relancer sans --sans-construire');
}

// ── 2. Semer les états de progression
console.log('2/4 Profils de revue, un par état de progression…');
const semeur = lancerServeurJeu({ client: CLIENT_TEST_REVUE, port: PORT_JEU + 1, base });
const sonde = lancerServeurJeu({ client: CLIENT_TEST_REVUE, port: PORT_JEU + 2, base: ':memory:' });
let semis;
try {
  await semeur.pret;
  await sonde.pret;
  semis = await semerEtats(semeur.url, sonde.url);
} finally {
  await semeur.arreter();
  await sonde.arreter();
}
for (const e of semis.etats) {
  console.log(`   ${e.prenom.padEnd(26)} Gobi ${e.stade.padEnd(16)} formes ${String(e.formes).padStart(2)}  compagnons : ${e.compagnons.join(', ') || 'aucun'}`);
}

// ── 3. Le jeu de production
console.log('3/4 Jeu de production sur la base de revue…');
const jeu = lancerServeurJeu({ client: 'client/dist', port: PORT_JEU, base });
await jeu.pret;

// ── 4. Les éléments à revoir
const stades = JSON.parse(readFileSync(join(RACINE, 'contenu', 'monde', 'gobi-stades.json'), 'utf8')).stades;
const libelleStade = (code) => {
  const s = stades.find((x) => x.code === code);
  return s === undefined ? code : `${s.libelle} (${s.rang}/${stades.length})`;
};
const noeuds = noeudsDansLOrdre();
const progressifs = noeuds.filter((n) => n.moteur !== 'libre');
/** L'état semé le plus avancé qui précède ce nœud : ce que l'enfant aurait en y arrivant. */
function etatAvant(noeud) {
  const rang = Math.max(0, progressifs.findIndex((n) => n.noeud === noeud));
  return [...semis.etats].reverse().find((e) => e.noeudsFaits <= rang) ?? semis.etats[0];
}
const tableau = readFileSync(join(RACINE, 'Docs', 'tableau-retours.md'), 'utf8');
const transverses = [...tableau.matchAll(/^\| (T\d{2}) \| ([^|]+)\| ([^|]+)\| ([^|]*)\|/gmu)]
  .map((l) => ({ numero: l[1], sujet: l[2].trim(), statut: l[3].trim(), notes: l[4].trim() }));
const notesExercice = new Map([...tableau.matchAll(/^\| (E\d{2}) \|(?:[^|]*\|){5}([^|]*)\|/gmu)].map((l) => [l[1], l[2].trim()]));
const valide = (statut) => statut.includes('Validé');
const dernier = semis.etats.at(-1);

// Regroupé à la demande du parent (18-12) : « Faut simplifier, les reviews là, il y en a beaucoup
// trop ». Un élément par moteur (« exercice maître ») : ses exercices non validés se feuillettent
// dans le même élément, un seul verdict, la note cite les numéros. Le stade de Gobi et les
// compagnons sont vérifiés par la machine (`bac-a-sable/revue/verifier-page.mjs`), pas par lui.
const elements = [];
if (options.has('--progression')) {
  const milieu = semis.etats[Math.floor(semis.etats.length / 2)];
  const debut = semis.etats[0];
  elements.push({
    id: 'P-campement', groupe: 'Campement et progression', titre: 'Campement, carte et coffre', statut: 'À vérifier',
    attendu: `Trois moments de la partie. Gobi doit être : début « ${libelleStade(debut.stade)} », milieu « ${libelleStade(milieu.stade)} », fin « ${libelleStade(dernier.stade)} ».`,
    notes: '', profil: dernier.id,
    vues: [
      { nom: 'Campement début', chemin: '/campement', profil: debut.id },
      { nom: 'Campement milieu', chemin: '/campement', profil: milieu.id },
      { nom: 'Campement fin', chemin: '/campement', profil: dernier.id },
      { nom: 'Carte fin', chemin: '/carte', profil: dernier.id },
      { nom: 'Coffre fin', chemin: '/coffre', profil: dernier.id },
    ],
  });
}
const parMoteur = new Map();
for (const n of noeuds) {
  if (valide(n.statut) && !options.has('--tout')) continue;
  // Un 🔧 attend du travail, pas son œil : il revient au banc une fois corrigé (🟨).
  if (n.statut.includes('🔧') && !options.has('--tout') && !options.has('--a-corriger')) continue;
  const liste = parMoteur.get(n.moteur) ?? [];
  liste.push(n);
  parMoteur.set(n.moteur, liste);
}
for (const [moteur, liste] of [...parMoteur].sort((x, y) => y[1].length - x[1].length)) {
  const notes = liste.filter((n) => (notesExercice.get(n.numero) ?? '') !== '')
    .map((n) => `${n.numero} : ${notesExercice.get(n.numero).slice(0, 260)}`).join(' — ');
  elements.push({
    id: `M-${moteur}`, groupe: 'Exercices, un élément par moteur', titre: `Moteur ${moteur} : ${liste.map((n) => n.numero).join(', ')}`,
    statut: `${liste.length} exercice(s) à voir`,
    attendu: 'Feuilleter les exercices avec les boutons (ou Ctrl+↓), en jouer un ou deux jusqu’à « Bravo ». Un seul verdict pour le moteur ; dans la note, citer le numéro de l’exercice qui ne va pas.',
    notes, profil: dernier.id,
    vues: liste.map((n) => {
      const etat = etatAvant(n.noeud);
      return { nom: n.numero, detail: `${n.numero} — ${n.titre} (${n.statut})`, chemin: `/debug/exercice?noeud=${n.noeud}&profil=${etat.id}`, profil: etat.id };
    }),
  });
}
if (options.has('--transverses')) {
  for (const t of transverses) {
    if (valide(t.statut)) continue;
    elements.push({
      id: t.numero, groupe: 'Points transverses', titre: `${t.numero} — ${t.sujet}`, statut: t.statut,
      attendu: 'Point transverse : vérifier dans le jeu, ou répondre à la question dans la note.',
      notes: t.notes, profil: dernier.id,
      vues: [{ nom: 'Campement', chemin: '/campement' }, { nom: 'Accueil', chemin: '/' }],
    });
  }
}

function lireRetours() {
  if (!existsSync(FICHIER_RETOURS)) return [];
  return readFileSync(FICHIER_RETOURS, 'utf8').split(/\r?\n/u).filter(Boolean).map((l) => JSON.parse(l));
}

// ── Serveur de la page, relais vers le jeu
const PAGE = join(RACINE, 'scripts', 'revue', 'page.html');
const serveur = http.createServer((requete, reponse) => {
  const url = new URL(requete.url, `http://localhost:${PORT_REVUE}`);
  if (url.pathname === '/revue' || url.pathname === '/revue/') {
    reponse.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    reponse.end(readFileSync(PAGE));
    return;
  }
  if (url.pathname === '/revue/elements.json') {
    reponse.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    reponse.end(JSON.stringify({ elements, retours: lireRetours(), courbe: semis.courbe }));
    return;
  }
  if (url.pathname === '/revue/retour' && requete.method === 'POST') {
    let corps = '';
    requete.on('data', (m) => { corps += m; });
    requete.on('end', () => {
      try {
        const r = JSON.parse(corps);
        if (typeof r.id !== 'string' || !['bon', 'pas-bon', 'note'].includes(r.verdict) || typeof r.note !== 'string') throw new Error('retour mal formé');
        const ligne = { quand: new Date().toISOString(), id: r.id, verdict: r.verdict, note: r.note, vue: r.vue ?? null, formats: r.formats ?? null };
        appendFileSync(FICHIER_RETOURS, `${JSON.stringify(ligne)}\n`, 'utf8');
        reponse.writeHead(200, { 'content-type': 'application/json' });
        reponse.end(JSON.stringify(ligne));
      } catch (erreur) {
        reponse.writeHead(400);
        reponse.end(String(erreur));
      }
    });
    return;
  }
  // Tout le reste est le jeu.
  const relais = http.request({
    host: '127.0.0.1', port: PORT_JEU, method: requete.method, path: requete.url,
    headers: { ...requete.headers, host: `127.0.0.1:${PORT_JEU}` },
  }, (r) => {
    reponse.writeHead(r.statusCode ?? 502, r.headers);
    r.pipe(reponse);
  });
  relais.on('error', (erreur) => { reponse.writeHead(502); reponse.end(`jeu injoignable : ${erreur.message}`); });
  requete.pipe(relais);
});
serveur.listen(PORT_REVUE, '127.0.0.1', () => {
  const adresse = `http://localhost:${PORT_REVUE}/revue`;
  console.log(`4/4 Revue prête : ${adresse}  (${elements.length} éléments, retours dans bac-a-sable/revue/retours.jsonl)`);
  console.log('    Ctrl+C pour arrêter. Le jeu de l’enfant (port 8080) n’est pas touché.');
  if (!options.has('--sans-navigateur')) spawnSync('cmd', ['/c', 'start', '', adresse], { stdio: 'ignore' });
});
const arreter = async () => { serveur.close(); await jeu.arreter(); process.exit(0); };
process.on('SIGINT', arreter);
process.on('SIGTERM', arreter);
