#!/usr/bin/env node
/**
 * Ajoute un nœud à la fin de la liste `noeuds` d'une région de `contenu/monde/regions.json`.
 *
 * Chantier « finir le français » (18 déc. 2026) : deux agents de contenu ajoutent des nœuds en
 * même temps. Une édition à la main (lire, modifier, réécrire le fichier entier) perdrait celle de
 * l'autre ; ce script relit et réécrit en quelques millisecondes, sous un verrou exclusif.
 *
 * Usage : node scripts/chantier/ajouter-noeud-region.mjs <region> <id-du-noeud>
 * Le fichier `contenu/noeuds/<id>.json` doit exister et nommer la même région.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [region, id] = process.argv.slice(2);
if (region === undefined || id === undefined) {
  console.error('Usage : node scripts/chantier/ajouter-noeud-region.mjs <region> <id-du-noeud>');
  process.exit(2);
}
const fichierNoeud = join(RACINE, 'contenu', 'noeuds', `${id}.json`);
if (!existsSync(fichierNoeud)) {
  console.error(`Nœud introuvable : contenu/noeuds/${id}.json`);
  process.exit(1);
}
const noeud = JSON.parse(readFileSync(fichierNoeud, 'utf8'));
if (noeud.region !== region) {
  console.error(`Le nœud ${id} déclare la région « ${String(noeud.region)} », pas « ${region} ».`);
  process.exit(1);
}

const verrou = join(RACINE, 'bac-a-sable', 'chantier-fr', 'verrous', 'regions-json');
mkdirSync(dirname(verrou), { recursive: true });
for (let essai = 0; ; essai += 1) {
  try { mkdirSync(verrou); break; } catch {
    if (essai > 200) { console.error('Verrou regions-json tenu depuis 20 s : abandon.'); process.exit(1); }
    await new Promise((r) => setTimeout(r, 100));
  }
}
try {
  const chemin = join(RACINE, 'contenu', 'monde', 'regions.json');
  const texte = readFileSync(chemin, 'utf8');
  const monde = JSON.parse(texte);
  const cible = monde.regions.find((r) => r.region === region);
  if (cible === undefined) throw new Error(`Région inconnue : ${region}`);
  if (cible.noeuds.includes(id)) {
    console.log(`${id} est déjà dans ${region}.`);
  } else {
    cible.noeuds.push(id);
    const fin = texte.includes('\r\n') ? '\r\n' : '\n';
    writeFileSync(chemin, JSON.stringify(monde, null, 2).replace(/\n/g, fin) + fin);
    console.log(`${id} ajouté à la fin de ${region} (${String(cible.noeuds.length)} nœuds).`);
  }
} finally {
  rmSync(verrou, { recursive: true, force: true });
}
