/**
 * Les grilles de mots croisés, calculées d'avance (T105, T106, 31 déc. 2026).
 *
 *   node scripts/generer-mots-croises.mjs
 *
 * Entrées, écrites à la main : `contenu/mots-croises/mots.json` et `contenu/anglais/lecons.json`.
 * Sorties : `contenu/mots-croises/grilles.json`, et la `grille` de chaque leçon d'anglais.
 * Graine fixe : relancer sans rien changer redonne les mêmes grilles. Changer les mots change les grilles,
 * donc celles que l'enfant a déjà finies : ajouter une taille ou une leçon plutôt que retirer.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('../', import.meta.url));
const lire = (chemin) => JSON.parse(readFileSync(RACINE + chemin, 'utf8'));
const ecrire = (chemin, valeur) => { writeFileSync(RACINE + chemin, valeur, 'utf8'); };

/** mulberry32, comme `partage/src/alea.ts`. */
const alea = (graine) => () => {
  graine = (graine + 0x6d2b79f5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const cle = (l, c) => l * 64 + c + 2080;

/** Le nombre de croisements d'un mot posé là, ou -1 si la pose est sale. */
function croisements({ cases, dessins }, lettres, l, c, h) {
  const [dl, dc] = h ? [0, 1] : [1, 0];
  const dessin = cle(l - dl, c - dc);
  // Le dessin se pose juste avant la première lettre, et rien ne colle à la dernière.
  if (cases.has(dessin) || dessins.has(dessin) || cases.has(cle(l + dl * lettres.length, c + dc * lettres.length))) return -1;
  let croix = 0;
  for (const [i, lettre] of lettres.entries()) {
    const a = l + dl * i, b = c + dc * i, deja = cases.get(cle(a, b));
    if (dessins.has(cle(a, b))) return -1;
    if (deja !== undefined) {
      if (deja.lettre !== lettre || deja.h === h || deja.h === null) return -1;
      croix += 1;
    } else if (cases.has(cle(a + dc, b + dl)) || cases.has(cle(a - dc, b - dl))) return -1;
  }
  return croix;
}

function poser(grille, mot, l, c, h) {
  const [dl, dc] = h ? [0, 1] : [1, 0], cases = new Map(grille.cases);
  for (const [i, lettre] of [...mot].entries()) {
    const k = cle(l + dl * i, c + dc * i);
    cases.set(k, { lettre, h: cases.has(k) ? null : h, l: l + dl * i, c: c + dc * i });
  }
  return { cases, dessins: new Set(grille.dessins).add(cle(l - dl, c - dc)), mots: [...grille.mots, { mot, l, c, h }] };
}

function boite({ cases, mots }) {
  const tous = [...cases.values(), ...mots.map(({ l, c, h }) => ({ l: h ? l : l - 1, c: h ? c - 1 : c }))];
  const ls = tous.map((x) => x.l), cs = tous.map((x) => x.c), l0 = Math.min(...ls), c0 = Math.min(...cs);
  return { l0, c0, lignes: Math.max(...ls) - l0 + 1, colonnes: Math.max(...cs) - c0 + 1 };
}

/** Une grille tirée au sort, ou `null`. Chaque mot croise ceux d'avant, au plus d'endroits possible. */
function tirer(hasard, mots, { nombre, lignes, colonnes }) {
  const auSort = (liste) => liste[Math.floor(hasard() * liste.length)];
  let grille = poser({ cases: new Map(), dessins: new Set(), mots: [] }, auSort(mots), 0, 0, hasard() < 0.5);
  for (let essai = 0; grille.mots.length < nombre && essai < 60; essai += 1) {
    const mot = auSort(mots);
    if (grille.mots.some((m) => m.mot === mot)) continue;
    const lettres = [...mot], places = [];
    for (const x of grille.cases.values()) if (x.h !== null) for (const [i, lettre] of lettres.entries()) if (lettre === x.lettre) {
      const h = !x.h, l = x.l - (h ? 0 : i), c = x.c - (h ? i : 0), croix = croisements(grille, lettres, l, c, h);
      if (croix > 0) places.push({ l, c, h, croix });
    }
    if (places.length === 0) continue;
    const mieux = Math.max(...places.map((p) => p.croix)), { l, c, h } = auSort(places.filter((p) => p.croix === mieux));
    const suivante = poser(grille, mot, l, c, h), place = boite(suivante);
    if (place.lignes <= lignes && place.colonnes <= colonnes) grille = suivante;
  }
  if (grille.mots.length !== nombre) return null;
  const { l0, c0, ...taille } = boite(grille);
  return { ...taille, mots: grille.mots.map((m) => ({ mot: m.mot, l: m.l - l0, c: m.c - c0, h: m.h })) };
}

const signature = (g) => g.mots.map((m) => `${m.mot}${m.l},${m.c},${m.h}`).sort().join('|');
function tirages(graine, mots, regle, nombre) {
  const hasard = alea(graine), vues = new Map();
  for (let i = 0; i < nombre; i += 1) { const g = tirer(hasard, mots, regle); if (g !== null) vues.set(signature(g), g); }
  return [...vues.values()];
}

/** Des grilles vraiment différentes, où chaque mot revient à peu près aussi souvent que les autres. */
function album(candidates, combien, enCommun) {
  const prises = [], usage = new Map(), servi = (m) => usage.get(m.mot) ?? 0;
  while (prises.length < combien) {
    let choix = null, prix = Infinity;
    for (const g of candidates) {
      const p = g.mots.reduce((s, m) => s + servi(m) ** 2, 0);
      if (p < prix && prises.every((q) => q.mots.filter((m) => g.mots.some((n) => n.mot === m.mot)).length <= enCommun)) { choix = g; prix = p; }
    }
    if (choix === null) throw new Error(`Seulement ${prises.length} grilles sur ${combien}.`);
    prises.push(choix);
    for (const m of choix.mots) usage.set(m.mot, servi(m) + 1);
  }
  return { prises, usage };
}

const enLigne = (g) => JSON.stringify(g);
const MOTS = lire('contenu/mots-croises/mots.json');
const PLACE = { lignes: 8, colonnes: 9 };
const TAILLES = [
  { code: 'petite', nombre: 4, lignes: 7, colonnes: 8, niveau: 2, enCommun: 1 },
  { code: 'moyenne', nombre: 6, ...PLACE, niveau: 3, enCommun: 2 },
  { code: 'grande', nombre: 8, ...PLACE, niveau: 3, enCommun: 2 },
];
const grilles = TAILLES.flatMap((taille) => {
  const mots = Object.entries(MOTS).filter(([, m]) => m.niveau <= taille.niveau).map(([mot]) => mot);
  const candidates = tirages(20261231, mots, taille, 60_000), { prises, usage } = album(candidates, 20, taille.enCommun);
  console.log(`${taille.code} : ${candidates.length} grilles tirées, 20 gardées, ${usage.size} mots sur ${mots.length}, au plus ${Math.max(...usage.values())} fois le même`);
  return prises.map((g, i) => ({ code: `${taille.code}-${String(i + 1).padStart(2, '0')}`, taille: taille.code, ...g }));
});
ecrire('contenu/mots-croises/grilles.json', `[\n${grilles.map((g) => `  ${enLigne(g)}`).join(',\n')}\n]\n`);

// L'anglais : seulement les mots de la leçon, l'enfant n'écrit rien qu'il n'ait découvert.
const anglais = lire('contenu/anglais/lecons.json');
for (const [rang, lecon] of anglais.lecons.entries()) {
  let trouvees = [];
  for (const nombre of [5, 4]) {
    if (trouvees.length === 0) trouvees = tirages(rang + 1, lecon.mots, { nombre, ...PLACE }, 40_000);
  }
  if (trouvees.length === 0) throw new Error(`Aucune grille pour « ${lecon.nom} ».`);
  [lecon.grille] = trouvees.sort((a, b) => a.lignes * a.colonnes - b.lignes * b.colonnes || signature(a).localeCompare(signature(b)));
  console.log(`${lecon.nom} : ${trouvees.length} grilles, ${lecon.grille.mots.map((m) => m.mot).join(' ')}`);
}
ecrire('contenu/anglais/lecons.json', `{\n  "mots": {\n${Object.entries(anglais.mots).map(([m, v]) => `    ${enLigne(m)}: ${enLigne(v)}`).join(',\n')}\n  },\n  "lecons": [\n${anglais.lecons.map((l) => `    ${enLigne(l)}`).join(',\n')}\n  ]\n}\n`);
