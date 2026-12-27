/**
 * `npm run verifier` — la chaîne complète, UN SEUL code de sortie. Lot L-G.
 *
 * Contrat gelé § 8.2 :
 *
 *   lint → typescript → test → test:contenu
 *        → construire:test → test:e2e → test:visuel
 *        → construire      → test:qualite
 *        → test:rejeu      → rapport
 *
 * Trois règles qui gouvernent tout ce fichier :
 *
 * 1. **Aucune étape n'interrompt la chaîne.** Tout s'exécute, puis on agrège. « Un agent doit
 *    voir tous ses défauts d'un coup, pas le premier. »
 * 2. **Rien n'est supprimé.** Avant de commencer, chaque étape reçoit un rapport
 *    « non exécutée » ; il est écrasé quand elle tourne. Un `verifier` interrompu laisse donc
 *    un rapport qui dit la vérité, sans qu'aucun fichier n'ait jamais été effacé.
 * 3. **Un défaut d'environnement se nomme comme tel.** Chromium absent n'est pas un défaut de
 *    code ; le rapport le distingue, et la chaîne sort quand même en 1 — un environnement
 *    incomplet ne vérifie rien.
 *
 * Ce script ne fait ni `npm install` ni `npx playwright install` : l'installation est réservée
 * à l'orchestrateur (contrat § 8.2, prérequis).
 */
import { execFileSync, spawn } from 'node:child_process';
import './priorite-basse.mjs';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  decrireManquement,
  decrireZoneVide,
  evaluerZones,
  lireResumeCouverture
} from './couverture-zones.mjs';
import { erreursNonCapturees, sansAnsi } from './sortie-outils.mjs';
import {
  DOSSIER_RAPPORTS,
  RACINE,
  ecrireEtape,
  genererRapport,
  nomDeFichier,
  preparerDossiers
} from './rapport.mjs';

const DOSSIER_JOURNAUX = join(DOSSIER_RAPPORTS, 'artefacts', 'journaux');
import { enteteDuPalier } from './paliers.mjs';
import { calculerEntrees, commencerVerification, enregistrerPreuve, lirePreuveValide, verrouillerVerification } from './preuve-verification.mjs';

/**
 * La chaîne, dans l'ordre du contrat § 8.2.
 *
 * `propreRapport` : l'étape écrit elle-même son `tests/rapports/<etape>.json` (ce sont les
 * scripts de L-G). `verifier.mjs` ne l'écrase alors que si le script n'a rien écrit — un
 * plantage avant l'écriture, par exemple.
 */
const CHAINE = [
  // Hors des tests appelés par le banc : vérifier l'ancrage pendant une mutation ferait
  // passer l'absence du texte d'origine pour une détection du défaut applicatif.
  { cle: 'qa:ancrages', script: 'qa:ancrages' },
  { cle: 'ressources:verifier', script: 'ressources:verifier' },
  { cle: 'qa:coherence', script: 'qa:coherence', propreRapport: true },
  { cle: 'lint', script: 'lint' },
  // `tsc -b` écrit aussi `serveur/dist/`, que le harnais des suites navigateur démarre.
  { cle: 'typescript', script: 'typescript' },
  {
    cle: 'test',
    script: 'test',
    natif: 'vitest',
    brut: 'tests/rapports/brut/test.vitest.json',
    argumentsSupplementaires: [
      // Délai de garde, pas d'assertion assouplie : les étapes tournent en parallèle, et sous
      // charge des propriétés fast-check de 0,7 s seules ont dépassé les 5 s par défaut.
      '--testTimeout=30000',
      '--reporter=default',
      '--reporter=json',
      '--outputFile.json=tests/rapports/brut/test.vitest.json'
    ],
    // `--coverage` active les seuils PAR ZONE de l'annexe T § 7, déclarés dans
    // `vitest.config.ts`. Ils sont mesurés au palier `complet` : l'instrumentation v8 multiplie
    // par six le coût du fuzz de contenu (4,8 s → 33 s, mesuré), le palier `verifier` s'en passe.
    argumentsComplet: ['--coverage']
  },
  { cle: 'test:contenu', script: 'test:contenu', propreRapport: true },
  // La construction servie aux suites navigateur, FIGÉE dans `tests/rapports/client-fige/` : un autre
  // écrivain peut reconstruire `client/dist-test/` pendant la campagne sans la polluer.
  { cle: 'construire:test', script: 'construire:test:fige' },
  {
    cle: 'test:e2e',
    script: 'test:e2e',
    natif: 'playwright',
    brut: 'tests/rapports/brut/test-e2e.playwright.json',
    // `test` d'abord : les deux ensemble lançaient 4 + 4 travailleurs sur les 8 fils alloués. Mesuré
    // le 18 déc. : 200 s au lieu de 75 s pour `test`, un montage de 0,5 s au-delà de ses 10 s.
    apres: ['typescript', 'construire:test', 'test'],
    travailleurs: 'e2e'
  },
  // Les suites navigateur passent L'UNE APRÈS L'AUTRE (e2e, visuel, qualité) : la machine est
  // partagée, et une mesure prise sous contention ne mesure plus le jeu (consigne du 9 octobre).
  { cle: 'test:visuel', script: 'test:visuel', propreRapport: true, apres: ['test:e2e'] },
  // `tsc -b` de `partage` et `serveur` : jamais en même temps que l'étape `typescript`.
  { cle: 'construire', script: 'construire', apres: ['typescript'] },
  {
    cle: 'test:qualite',
    script: 'test:qualite',
    natif: 'playwright',
    brut: 'tests/rapports/brut/test-qualite.playwright.json',
    // `test:qualite` enchaîne Playwright PUIS `verifier-bundle.mjs`, qui écrit l'étape
    // `bundle` de son côté et lit `client/dist/`.
    etapesFilles: ['bundle'],
    apres: ['test:visuel', 'construire'],
    travailleurs: 'qualite'
  },
  { cle: 'test:rejeu', script: 'test:rejeu', propreRapport: true },
  // ── Q8, le méta-garde — DERNIÈRE étape, et cette place est une contrainte ────────────────
  //
  // Q8 ne mesure pas le produit : il mesure les GARDES. Il relit les rapports bruts que les
  // étapes ci-dessus viennent d'écrire (`tests/rapports/brut/`, son défaut) et exige de chaque
  // garde déclaré dans `Docs/specs-qa-des-promesses-v1.md` qu'un contrôle positif ait
  // RÉELLEMENT tourné ce tour-ci. Lancé avant elles, il ne verrait que des rapports périmés et
  // rougirait pour la mauvaise raison.
  { cle: 'qa:controles', script: 'qa:controles', apres: 'tout' }
];

/**
 * Le palier : `verifier` (défaut, < 5 min) balaie un nœud par moteur, tournant d'une campagne
 * à l'autre, sans couverture ; `complet` balaie tout et mesure la couverture par zone.
 * Voir `Docs/boucle-tests-rapide-2026-09-02.md`, ajout du 9 octobre.
 */
const PALIER = (process.argv.find((a) => a.startsWith('--palier='))?.slice('--palier='.length)) ?? 'verifier';
if (!['verifier', 'complet'].includes(PALIER)) {
  console.error(`verifier : palier inconnu « ${PALIER} » (attendu : verifier ou complet).`);
  process.exit(1);
}

/**
 * Travailleurs Playwright et Vitest. 4 par défaut, plancher de 2 (consigne du 9 octobre : la machine est
 * partagée avec d'autres projets). `--travailleurs=N` le règle, jusqu'à 12 quand le parent laisse toute la
 * machine (27 déc. 2026). Vitest reste à 8 au plus : au-delà, ses fichiers se gênent.
 */
const TRAVAILLEURS_DEMANDES = Number(process.argv.find((a) => a.startsWith('--travailleurs='))?.slice('--travailleurs='.length) ?? 4);
const NOMBRE_TRAVAILLEURS = String(Math.min(12, Math.max(2, Number.isInteger(TRAVAILLEURS_DEMANDES) ? TRAVAILLEURS_DEMANDES : 4)));
const TRAVAILLEURS = { e2e: NOMBRE_TRAVAILLEURS, qualite: NOMBRE_TRAVAILLEURS };

/** La rotation de l'échantillon : un compteur par campagne `verifier`, hors git. */
function prochaineRotation() {
  const chemin = join(DOSSIER_RAPPORTS, 'rotation-verifier.json');
  let rotation = 0;
  try {
    rotation = Number(JSON.parse(readFileSync(chemin, 'utf8')).prochaine) || 0;
  } catch {
    rotation = 0;
  }
  writeFileSync(chemin, `${JSON.stringify({ prochaine: rotation + 1 }, null, 2)}
`, 'utf8');
  return rotation;
}

/**
 * Motifs qui trahissent un environnement incomplet, pas un défaut de code.
 *
 * Le spécificateur de module y est NU (`'fastify'`), jamais relatif : c'est ce qui distingue
 * « un paquet n'est pas installé » de « un fichier du dépôt n'existe pas ».
 */
const MOTIFS_ENVIRONNEMENT = [
  /Executable doesn'?t exist/i,
  /npx playwright install/i,
  /Cannot find module '(?!\.{1,2}[/\\])[^']+'/,
  /Cannot find package '[^']+'/,
  /Missing script/i,
  /is not recognized as an internal or external command/i,
  /command not found/i
];

/**
 * Motifs qui ANNULENT le verdict « environnement » : ils désignent un fichier SOURCE absent,
 * donc un défaut de code, quel que soit ce qu'on a lu par ailleurs dans la même sortie.
 *
 * Sans cette liste, un import relatif vers un fichier qui n'existe pas — le cas d'un lot en
 * cours d'écriture — faisait passer cinq étapes sur onze en « défaut d'environnement, pas
 * défaut de code », c'est-à-dire exactement le contraire de la vérité. Le rapport aurait
 * envoyé son lecteur relancer `npm install` pour rien.
 */
const MOTIFS_DEFAUT_DE_CODE = [
  // Spécificateur relatif (`'./routes/x.js'`) — tel que TypeScript et Vite le rapportent.
  /Cannot find module '\.{1,2}[/\\]/,
  /Failed to load url \.{1,2}[/\\]/,
  // Spécificateur ABSOLU (`'C:\…\dist\routes\x.js'`, `'/opt/…'`) : Node résout l'import
  // relatif avant de se plaindre, et le chemin qu'il cite n'a plus rien d'un nom de paquet.
  /Cannot find module '(?:[A-Za-z]:[/\\]|\/)/,
  /Cannot find module '@[^']*' or its corresponding type declarations/
];

/**
 * Marque d'un rapport d'étape posé avant exécution. Une seule constante : comparée en deux
 * endroits, une chaîne recopiée finirait par diverger et la détection deviendrait muette.
 */
const NOTE_NON_EXECUTEE = 'étape non exécutée — `npm run verifier` ne s’est pas rendu jusque-là.';

const libererVerification = verrouillerVerification();
process.on('exit', libererVerification);
if (process.argv.includes('--exiger-propre') && execFileSync('git', ['status', '--porcelain'], { cwd: RACINE, encoding: 'utf8' }).trim()) {
  console.error('Le push exige un dépôt propre : les fichiers testés doivent correspondre au commit envoyé.');
  process.exit(1);
}
const inventaireVerification = [];
const entreesVerification = calculerEntrees(RACINE, inventaireVerification);
if (process.argv.includes('--si-necessaire')) {
  const preuve = lirePreuveValide(RACINE, entreesVerification);
  if (preuve) {
    console.log(`Validation réutilisée : ${preuve.etapes} étapes vertes du ${preuve.valideLe}, entrées et rapports inchangés.`);
    process.exit(0);
  }
  console.log('Aucune preuve complète valide : exécution de la campagne.');
}
commencerVerification(RACINE, entreesVerification, inventaireVerification);
preparerDossiers();
mkdirSync(DOSSIER_JOURNAUX, { recursive: true });

if (!existsSync(join(RACINE, 'node_modules'))) {
  ecrireEtape({
    etape: 'lint',
    statut: 'environnement',
    note:
      '`node_modules/` est absent : rien ne peut être vérifié. Lancer `npm install` à la racine, ' +
      'puis `npx playwright install chromium` (contrat § 8.2). L’installation est réservée à ' +
      'l’orchestrateur.'
  });
  genererRapport({ commande: 'npm run verifier' });
  console.error('verifier : `node_modules/` absent. Voir tests/rapports/RAPPORT.md');
  process.exit(1);
}

// ── règle 2 : aucun fichier n'est supprimé, chaque étape part d'un rapport « non exécutée »
for (const etape of [...CHAINE.map((e) => e.cle), 'bundle']) {
  ecrireEtape({
    etape,
    statut: 'echec',
    total: 0,
    echecs: 1,
    details: [],
    note: NOTE_NON_EXECUTEE
  });
}

// ───────────────────────────────────────────────────────────── lancement d'une commande npm

/** Lance `npm run <script>` sans passer par un shell quand c'est possible ; rend sa sortie. */
function lancerNpm(script, argumentsSupplementaires = [], variables = {}) {
  const suffixe = argumentsSupplementaires.length > 0 ? ['--', ...argumentsSupplementaires] : [];
  const environnement = { ...process.env, ...variables, FORCE_COLOR: '0' };
  const npmExec = process.env['npm_execpath'];
  const fils = npmExec && npmExec.endsWith('.js')
    ? spawn(process.execPath, [npmExec, 'run', script, ...suffixe], { cwd: RACINE, env: environnement })
    : spawn('npm', ['run', script, ...suffixe], { cwd: RACINE, env: environnement, shell: true });
  return new Promise((resoudre) => {
    let stdout = '';
    let stderr = '';
    fils.stdout.setEncoding('utf8');
    fils.stderr.setEncoding('utf8');
    fils.stdout.on('data', (morceau) => { stdout += morceau; });
    fils.stderr.on('data', (morceau) => { stderr += morceau; });
    fils.on('error', (erreur) => { resoudre({ status: 1, stdout, stderr: `${stderr}
${String(erreur)}` }); });
    fils.on('close', (code) => { resoudre({ status: code, stdout, stderr }); });
  });
}

// ───────────────────────────────────────────────────── dépouillement des rapports natifs


function depouillerVitest(chemin) {
  if (!existsSync(chemin)) return null;
  try {
    const brut = JSON.parse(readFileSync(chemin, 'utf8'));
    const details = [];
    for (const fichier of brut.testResults ?? []) {
      for (const cas of fichier.assertionResults ?? []) {
        if (cas.status === 'failed') {
          details.push({
            ou: `${fichier.name ?? ''} › ${[...(cas.ancestorTitles ?? []), cas.title].join(' › ')}`,
            message: sansAnsi((cas.failureMessages ?? []).join(' | ').split('\n')[0] ?? 'échec')
          });
        }
      }
    }
    return {
      total: brut.numTotalTests ?? details.length,
      echecs: brut.numFailedTests ?? details.length,
      // `success` est distinct de `numFailedTests` : Vitest le met à `false` quand la campagne
      // a mal fini SANS qu'aucun test n'ait échoué — une erreur non capturée, un worker qui ne
      // répond plus. C'est exactement le cas qui affichait « échec, 0 échec ».
      succes: brut.success === true,
      details
    };
  } catch {
    return null;
  }
}


function depouillerPlaywright(chemin) {
  if (!existsSync(chemin)) return null;
  try {
    const brut = JSON.parse(readFileSync(chemin, 'utf8'));
    const details = [];
    let total = 0;
    const parcourir = (suites = []) => {
      for (const suite of suites) {
        for (const cas of suite.specs ?? []) {
          total += 1;
          if (!cas.ok) {
            const message =
              cas.tests?.[0]?.results?.[0]?.error?.message ?? 'scénario en échec';
            details.push({
              ou: `${cas.file ?? suite.file ?? ''} › ${cas.title}`,
              message: String(message).split('\n')[0]
            });
          }
        }
        parcourir(suite.suites);
      }
    };
    parcourir(brut.suites);
    return { total, echecs: details.length, details };
  } catch {
    return null;
  }
}

/**
 * Évalue les seuils PAR ZONE de l'annexe T § 7.
 *
 * ── Ce que cette fonction remplace, et pourquoi ──────────────────────────────────────────
 *
 * L'ancienne version rendait une phrase — « couverture globale : lignes 94,22 %, branches
 * 85,78 % » — que l'étape `test` accolait à `Seuils PAR ZONE : annexe T § 7` **quel que soit
 * le motif de son échec**. Le rapport disait donc « couverture » chaque fois que `test`
 * rougissait, y compris quand la couverture n'y était pour rien. C'est ce qui envoyait
 * chercher au mauvais endroit : la note ressemblait à un diagnostic sans en être un.
 *
 * Mesuré sur le journal de l'échec qui a motivé ce lot :
 * `grep -c -i "threshold" tests/rapports/artefacts/journaux/test.log` → **0**. Aucun seuil
 * n'était en cause ; l'étape était tombée sur une erreur non capturée.
 *
 * La nouvelle version ne raconte rien : elle CALCULE des verdicts par zone, et le rapport ne
 * parle de couverture que lorsqu'une zone est réellement fautive.
 */
function evaluerCouverture() {
  const chemin = join(DOSSIER_RAPPORTS, 'couverture', 'coverage-summary.json');
  const resume = lireResumeCouverture(chemin);
  const verdict = evaluerZones(resume, RACINE);
  const total = resume?.total ?? {};
  const part = (cle) => (total[cle]?.pct === undefined ? '—' : `${String(total[cle].pct).replace('.', ',')} %`);
  return {
    ...verdict,
    // Gardé pour mémoire, mais présenté pour ce qu'il est : un chiffre d'ambiance. « Une
    // couverture globale à 80 % ne dit rien d'utile » (annexe T § 7).
    global: `couverture globale, pour information : lignes ${part('lines')}, branches ${part('branches')}, fonctions ${part('functions')}`
  };
}

// ─────────────────────────────────────────────────────────────────────── exécution

const debutGlobal = Date.now();
const ROTATION = PALIER === 'verifier' ? prochaineRotation() : null;
console.log(
  `npm run verifier — palier « ${PALIER} »` +
    (ROTATION === null ? ', balayages exhaustifs' : `, un nœud par moteur (rotation ${String(ROTATION)})`) +
    ' ; aucune étape n’interrompt les suivantes.\n'
);

/** Variables communes à toutes les étapes du palier. */
const VARIABLES_PALIER = {
  PIERRE_PALIER: PALIER,
  ...(ROTATION === null ? {} : { PIERRE_ROTATION: String(ROTATION) }),
  PIERRE_CLIENT_TEST: 'tests/rapports/client-fige',
  PIERRE_TRAVAILLEURS_VITEST: String(Math.min(8, Number(NOMBRE_TRAVAILLEURS)))
};

async function executerEtape(etape) {
  const debut = Date.now();

  const variables = { ...VARIABLES_PALIER };
  if (etape.travailleurs !== undefined) variables['PIERRE_TRAVAILLEURS'] = TRAVAILLEURS[etape.travailleurs];
  if (etape.natif === 'playwright' && etape.brut) {
    // `PIERRE_RAPPORT_JSON` et non `PLAYWRIGHT_JSON_OUTPUT_NAME` : cette dernière n'existe
    // plus dans Playwright 1.62 (vérifié par recherche dans `node_modules/`), et les trois
    // campagnes Playwright écrivaient toutes dans le même fichier. `playwright.config.ts`
    // lit la nôtre.
    variables['PIERRE_RAPPORT_JSON'] = etape.brut;
  }

  // ── L'INSTANT DE DÉPART DE LA CHAÎNE, POUR Q8 SEUL ──────────────────────────────────────
  //
  // Q8 dérive déjà la liste des rapports qu'il lit des `brut:` de `CHAINE` ci-dessus, ce qui
  // l'empêche de lire un fichier que personne n'écrit. Il restait un trou : un rapport
  // CANONIQUE peut lui-même dater d'une chaîne précédente si l'on relance une chaîne
  // partielle. Q8 dirait alors « contrôle positif VERT » sur une course qui n'a pas eu lieu.
  //
  // On lui passe donc l'instant où CETTE chaîne a commencé. Aucune comparaison de dates entre
  // étapes — c'est fragile, elles ne se terminent pas ensemble —, un seul repère pour toutes.
  //
  // Mesuré le 2026-08-07, et c'est ce qui a motivé la ligne : Q8 a déclaré AVEUGLE un garde qui
  // voyait, parce qu'il lisait `tests/rapports/brut/playwright.json` — le nom de REPLI de
  // `playwright.config.ts`, écrit par un lancement à la main une heure plus tôt.
  if (etape.cle === 'qa:controles') {
    variables['PIERRE_COURSE_DEBUT'] = String(debutGlobal);
  }

  const argumentsEtape = [
    ...(etape.argumentsSupplementaires ?? []),
    ...(PALIER === 'complet' ? (etape.argumentsComplet ?? []) : [])
  ];
  const resultat = await lancerNpm(etape.script, argumentsEtape, variables);
  const dureeMs = Date.now() - debut;
  const sortie = `${resultat.stdout ?? ''}\n${resultat.stderr ?? ''}`;

  const journal = join(DOSSIER_JOURNAUX, `${etape.cle.replace(/[^a-z0-9._-]+/gi, '-')}.log`);
  writeFileSync(journal, sortie, 'utf8');

  const codeSortie = resultat.status ?? 1;
  const environnement =
    MOTIFS_ENVIRONNEMENT.some((motif) => motif.test(sortie)) &&
    !MOTIFS_DEFAUT_DE_CODE.some((motif) => motif.test(sortie));

  // Les scripts de L-G écrivent leur propre rapport ; on ne l'écrase que s'il manque.
  const cheminEtape = join(DOSSIER_RAPPORTS, nomDeFichier(etape.cle));
  let dejaEcritParLeScript = false;
  if (etape.propreRapport && existsSync(cheminEtape)) {
    try {
      const existant = JSON.parse(readFileSync(cheminEtape, 'utf8'));
      dejaEcritParLeScript = existant.note !== NOTE_NON_EXECUTEE;
    } catch {
      dejaEcritParLeScript = false;
    }
  }

  if (!dejaEcritParLeScript) {
    const natif =
      etape.natif === 'vitest'
        ? depouillerVitest(join(RACINE, etape.brut))
        : etape.natif === 'playwright'
          ? depouillerPlaywright(join(RACINE, etape.brut))
          : null;

    const details = natif?.details ?? [];

    // ── couverture par zone : mesurée pour la seule étape `test`, au palier `complet`
    const couverture = etape.cle === 'test' && PALIER === 'complet' ? evaluerCouverture() : null;
    // Une ABSENCE de mesure compte comme une faute, au même titre qu'un seuil manqué.
    // `test` est lancée avec `--coverage` : si aucun résumé n'en sort, les seuils de
    // l'annexe T § 7 n'ont rien vérifié — et un vert obtenu sans mesure est précisément le
    // genre de silence que ce lot existe pour supprimer.
    const couvertureNonMesuree = couverture !== null && !couverture.mesuree;
    const fauteDeCouverture =
      (couverture?.manquements.length ?? 0) + (couverture?.zonesVides.length ?? 0) > 0 ||
      couvertureNonMesuree;

    // ── erreurs non capturées : le cas « l'étape échoue, aucun test n'échoue »
    const horsTest =
      etape.natif === 'vitest' && codeSortie !== 0 ? erreursNonCapturees(sortie) : null;

    if (details.length === 0 && codeSortie !== 0 && !fauteDeCouverture) {
      // Pas de rapport machine exploitable : on garde les dernières lignes utiles du journal.
      // `sansAnsi` — sans quoi le tableau de `RAPPORT.md` se remplit de codes de couleur.
      const lignes = sansAnsi(sortie)
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter((l) => l.length > 0)
        .slice(-25);
      for (const ligne of lignes) details.push({ ou: etape.cle, message: ligne });
    }

    // ── le statut, et surtout la CAUSE en une ligne
    //
    // L'ordre de ces branches est l'ordre de ce qu'on veut lire en premier. Un test en échec
    // prime sur un seuil : il désigne un comportement cassé, le seuil désigne un comportement
    // non vérifié. Ce ne sont pas les mêmes urgences, et ce ne sont pas les mêmes remèdes.
    let statut;
    let cause = null;
    if (environnement) {
      statut = 'environnement';
      cause = 'prérequis d’installation manquant — défaut d’environnement, pas défaut de code.';
    } else if ((natif?.echecs ?? 0) > 0) {
      statut = 'echec';
      cause = `${natif.echecs} test(s) en échec sur ${natif.total} — voir le détail plus bas.`;
    } else if (couvertureNonMesuree) {
      statut = 'couverture';
      cause =
        'aucun test en échec, mais **aucune couverture n’a été produite** : les seuils par ' +
        'zone de l’annexe T § 7 n’ont donc rien vérifié. Une absence de mesure n’est pas une ' +
        'réussite. Vérifier que l’étape tourne bien avec `--coverage`.';
    } else if (fauteDeCouverture) {
      statut = 'couverture';
      const premiers = [
        ...couverture.manquements.map((m) => decrireManquement(m)),
        ...couverture.zonesVides.map((z) => decrireZoneVide(z))
      ];
      cause =
        `aucun test en échec — **seuil de couverture non atteint** dans ` +
        `${premiers.length} cas : ${premiers[0]}` +
        (premiers.length > 1 ? ` (et ${premiers.length - 1} autre(s), voir plus bas)` : '');
    } else if (codeSortie !== 0) {
      statut = 'echec';
      // Le cas qui affichait « échec, 0 échec » sans jamais dire pourquoi.
      const nommees = horsTest?.erreurs ?? [];
      cause =
        `aucun test en échec et aucun seuil de couverture manqué, mais l’étape est sortie en ` +
        `${codeSortie}` +
        (nommees.length > 0
          ? ` — ${horsTest.annonce || nommees.length} erreur(s) NON CAPTURÉE(S), hors de tout ` +
            `test : ${nommees.slice(0, 3).join(' · ')}. Une erreur non capturée peut rendre ` +
            'vert un test qui aurait dû rougir : elle se corrige, elle ne s’ignore pas.'
          : ' — motif non identifié dans la sortie ; voir le journal de l’étape.');
    } else {
      statut = 'reussite';
    }

    const notes = [];
    if (environnement) {
      notes.push(
        'prérequis d’installation manquant — défaut d’environnement, pas défaut de code ' +
          '(contrat § 8.2). Voir `npm install` et `npx playwright install chromium`.'
      );
    }
    if (couverture) {
      notes.push(
        couverture.mesuree
          ? `${couverture.global}. Les seuils qui font foi sont PAR ZONE (annexe T § 7) : ` +
            `${couverture.zones.length} zone(s) évaluée(s), ${couverture.manquements.length} ` +
            `manquement(s), ${couverture.zonesVides.length} zone(s) sans aucun fichier.`
          : 'aucun résumé de couverture produit — les seuils par zone n’ont donc rien mesuré. ' +
            'Ce n’est pas une réussite : c’est une absence de mesure.'
      );
    }
    notes.push(`code de sortie ${codeSortie} · journal : ${`tests/rapports/artefacts/journaux/${etape.cle.replace(/[^a-z0-9._-]+/gi, '-')}.log`}`);

    ecrireEtape({
      etape: etape.cle,
      statut,
      cause,
      couverture,
      dureeMs,
      total: natif?.total ?? (codeSortie === 0 ? 1 : 0),
      echecs: natif?.echecs ?? (codeSortie === 0 ? 0 : 1),
      details,
      note: notes.join(' '),
      artefacts: ['tests/rapports/artefacts/']
    });
  } else {
    // Le script a écrit son rapport ; on y ajoute seulement le chemin de son journal.
    try {
      const existant = JSON.parse(readFileSync(cheminEtape, 'utf8'));
      existant.dureeMs = dureeMs;
      existant.artefacts = [
        ...(existant.artefacts ?? []),
        `tests/rapports/artefacts/journaux/${etape.cle.replace(/[^a-z0-9._-]+/gi, '-')}.log`
      ];
      writeFileSync(cheminEtape, `${JSON.stringify(existant, null, 2)}\n`, 'utf8');
    } catch {
      /* le rapport du script fait foi ; on ne le corrompt pas si on n'a pas su le relire */
    }
  }

  // Une étape fille que son script n'a pas atteinte porte encore le rapport « non exécutée »
  // posé avant la chaîne. Tester `existsSync` ne suffisait pas — le fichier existe TOUJOURS,
  // puisque la règle 2 l'a écrit — et la fille gardait alors une note générique qui ne disait
  // pas POURQUOI elle n'avait pas tourné. On teste la marque, pas la présence.
  for (const fille of etape.etapesFilles ?? []) {
    const cheminFille = join(DOSSIER_RAPPORTS, nomDeFichier(fille));
    let jamaisAtteinte = true;
    if (existsSync(cheminFille)) {
      try {
        jamaisAtteinte = JSON.parse(readFileSync(cheminFille, 'utf8')).note === NOTE_NON_EXECUTEE;
      } catch {
        jamaisAtteinte = true;
      }
    }
    if (jamaisAtteinte) {
      ecrireEtape({
        etape: fille,
        statut: 'echec',
        dureeMs: 0,
        total: 0,
        echecs: 1,
        details: [],
        note:
          `non exécutée : \`${etape.cle}\` s’est arrêtée avant de l’atteindre (les deux sont ` +
          'enchaînées par `&&`). Son verdict est donc inconnu, pas mauvais — corriger ' +
          `\`${etape.cle}\` et relancer.`
      });
    }
  }

  const relu = existsSync(cheminEtape) ? JSON.parse(readFileSync(cheminEtape, 'utf8')) : null;
  const symbole =
    relu?.statut === 'reussite'
      ? '✅'
      : relu?.statut === 'vide'
        ? '➖'
        : relu?.statut === 'environnement'
          ? '🔌'
          : relu?.statut === 'couverture'
            ? '📉'
            : '❌';
  console.log(`→ ${etape.cle} … ${symbole}  ${(dureeMs / 1000).toFixed(1)} s`);
  // La cause s'affiche AUSSI au terminal : l'agent qui lance la chaîne la voit passer sans
  // avoir à ouvrir le rapport, et sait déjà s'il doit corriger du code ou écrire un test.
  if (relu?.cause) console.log(`    ${relu.cause.replace(/\*\*/g, '')}`);
}

// ── T6 : chaque étape part dès que ses prérequis sont finis (`apres`), les autres en même temps.
const lancees = new Map();
function prerequis(etape) {
  if (etape.apres === 'tout') return CHAINE.filter((e) => e !== etape).map((e) => e.cle);
  return etape.apres ?? [];
}
function lancer(etape) {
  if (!lancees.has(etape.cle)) {
    lancees.set(etape.cle, Promise.all(
      prerequis(etape).map((cle) => lancer(CHAINE.find((e) => e.cle === cle)))
    ).then(() => executerEtape(etape)));
  }
  return lancees.get(etape.cle);
}
await Promise.all(CHAINE.map(lancer));

// ─────────────────────────────────────────────────────────────────────────── rapport

appendFileSync(
  join(DOSSIER_JOURNAUX, 'verifier.log'),
  `chaîne exécutée en ${((Date.now() - debutGlobal) / 1000).toFixed(1)} s\n`,
  'utf8'
);

const bilan = genererRapport({
  commande: PALIER === 'complet' ? 'npm run verifier:complet' : `npm run verifier (palier verifier, rotation ${String(ROTATION)})`,
  entete: enteteDuPalier(PALIER, ROTATION)
});

console.log('');
console.log(
  bilan.bloquantes === 0
    ? `✅ VERT — ${bilan.total} étape(s), aucune en échec.`
    : `❌ ROUGE — ${bilan.bloquantes} étape(s) en échec sur ${bilan.total}.`
);
console.log(`Rapport lisible : ${'tests/rapports/RAPPORT.md'}`);
console.log(`Durée totale : ${((Date.now() - debutGlobal) / 1000).toFixed(1)} s`);

if (bilan.bloquantes === 0) enregistrerPreuve(entreesVerification);
process.exit(bilan.bloquantes > 0 ? 1 : 0);
