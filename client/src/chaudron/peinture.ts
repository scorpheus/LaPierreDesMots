/**
 * LA PEINTURE DU CHAUDRON (T91) — le calcul, sans écran.
 *
 * Un dessin est une image au trait. Ses cases sont trouvées dans l'image elle-même : tout blanc entouré de
 * trait est une case, et rien n'est à déclarer. Un nouveau dessin au trait se colorie donc sans travail de plus.
 *
 * La peinture est un numéro de couleur par point : 0 = papier, n = la n-ième couleur du nuancier.
 */
export const PAPIER = 0;

export interface Cases {
  readonly largeur: number;
  readonly hauteur: number;
  /** Le numéro de case de chaque point, à partir de 1. Un point du trait appartient à la case la plus proche. */
  readonly numeros: Int32Array;
  readonly nombre: number;
}

/** Une couleur unie, ou un motif qui en change selon l'endroit. */
export type Encre = (x: number, y: number) => number;

/** Une case plus petite que cela est un éclat du trait. */
const AIRE_MINIMALE = 60;

/**
 * Une case plus petite que cela, en points, ne se vise pas au doigt : sur la tablette, c'est moins d'un carré de
 * 15 px (3 mm). Elle rejoint sa voisine, et se peint encore à part au pinceau.
 */
export const AIRE_AU_DOIGT = 900;

/** Vrai là où l'image porte du trait. `seuil` : clarté sous laquelle un point est du trait. */
export function traitDeLImage(rgba: Uint8ClampedArray, seuil = 170): Uint8Array {
  const trait = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < trait.length; i += 1) {
    const clarte = ((rgba[i * 4] ?? 0) * 3 + (rgba[i * 4 + 1] ?? 0) * 6 + (rgba[i * 4 + 2] ?? 0)) / 10;
    trait[i] = clarte < seuil ? 1 : 0;
  }
  return trait;
}

/**
 * Les largeurs de passage à fermer, de la plus grande à la plus petite, en points. Un trait dessiné à la main
 * laisse des ouvertures : sans cela, le ciel, l'herbe et les arbres ne feraient qu'une case.
 */
const PASSAGES = [7, 4, 0] as const;

/** Donne à `suite` les quatre voisins de `i`, sans créer d'objet : ce code parcourt un million et demi de points. */
function voisinsDe(i: number, largeur: number, total: number, sortie: Int32Array): number {
  const x = i % largeur;
  let n = 0;
  if (x > 0) sortie[n++] = i - 1;
  if (x < largeur - 1) sortie[n++] = i + 1;
  if (i >= largeur) sortie[n++] = i - largeur;
  if (i + largeur < total) sortie[n++] = i + largeur;
  return n;
}

/** Pour chaque point, le nombre de pas jusqu'au trait le plus proche. Le bord de l'image n'est pas du trait. */
function pasJusquAuTrait(trait: Uint8Array, largeur: number, file: Int32Array): Int32Array {
  const total = trait.length;
  const pas = new Int32Array(total).fill(-1);
  const autour = new Int32Array(4);
  let tete = 0;
  let queue = 0;
  for (let i = 0; i < total; i += 1) if (trait[i] === 1) { pas[i] = 0; file[queue++] = i; }
  while (tete < queue) {
    const i = file[tete++]!;
    const n = voisinsDe(i, largeur, total, autour);
    for (let k = 0; k < n; k += 1) {
      const v = autour[k]!;
      if (pas[v] === -1) { pas[v] = pas[i]! + 1; file[queue++] = v; }
    }
  }
  if (queue === 0) pas.fill(largeur);
  return pas;
}

/**
 * Donne chaque case trop petite pour un doigt à une voisine, des plus petites aux plus grandes : celle qui la borde
 * le plus, mais à bord égal la moins grande. Une jambe rejoint sa chaussure, pas l'herbe ; les feuilles d'un buisson
 * se réunissent entre elles. Rend le nombre de cases restantes.
 */
function reunirLesPetites(numeros: Int32Array, nombre: number, largeur: number, aireVoulue: number): number {
  const total = numeros.length;
  const aires = new Int32Array(nombre + 1);
  const bords: Map<number, number>[] = Array.from({ length: nombre + 1 }, () => new Map<number, number>());
  const border = (a: number, b: number): void => {
    if (a === b) return;
    bords[a]!.set(b, (bords[a]!.get(b) ?? 0) + 1);
    bords[b]!.set(a, (bords[b]!.get(a) ?? 0) + 1);
  };
  for (let i = 0; i < total; i += 1) {
    const ici = numeros[i]!;
    aires[ici]! += 1;
    if (i % largeur < largeur - 1) border(ici, numeros[i + 1]!);
    if (i + largeur < total) border(ici, numeros[i + largeur]!);
  }
  const vers = Int32Array.from({ length: nombre + 1 }, (_, k) => k);
  const vivantes = new Set(Array.from({ length: nombre }, (_, k) => k + 1).filter((k) => aires[k]! < aireVoulue));
  while (vivantes.size > 0) {
    let petite = 0;
    for (const k of vivantes) if (petite === 0 || aires[k]! < aires[petite]!) petite = k;
    vivantes.delete(petite);
    let voisine = 0;
    let lien = 0;
    for (const [k, longueur] of bords[petite]!) {
      const force = longueur / Math.sqrt(aires[k]!);
      if (force > lien) { lien = force; voisine = k; }
    }
    if (voisine === 0) continue;
    vers[petite] = voisine;
    aires[voisine]! += aires[petite]!;
    if (aires[voisine]! >= aireVoulue) vivantes.delete(voisine);
    for (const [k, longueur] of bords[petite]!) {
      bords[k]!.delete(petite);
      if (k === voisine) continue;
      bords[voisine]!.set(k, (bords[voisine]!.get(k) ?? 0) + longueur);
      bords[k]!.set(voisine, (bords[k]!.get(voisine) ?? 0) + longueur);
    }
  }
  const rangs = new Int32Array(nombre + 1);
  let restantes = 0;
  for (let k = 1; k <= nombre; k += 1) if (vers[k] === k) rangs[k] = (restantes += 1);
  const finale = Int32Array.from(vers, (_, k) => {
    let bout = k;
    while (vers[bout] !== bout) bout = vers[bout]!;
    return rangs[bout]!;
  });
  for (let i = 0; i < total; i += 1) numeros[i] = finale[numeros[i]!]!;
  return restantes;
}

/** `aireVoulue` : les cases plus petites rejoignent leur voisine (0 : on les garde toutes). */
export function trouverLesCases(trait: Uint8Array, largeur: number, hauteur: number, aireVoulue = 0): Cases {
  const total = largeur * hauteur;
  const numeros = new Int32Array(total);
  const file = new Int32Array(total);
  const autour = new Int32Array(4);
  const pas = pasJusquAuTrait(trait, largeur, file);
  let nombre = 0;

  /** Les cases déjà trouvées gagnent du terrain, toutes ensemble. `surLeTrait` : jusque sous le trait. */
  const etendre = (surLeTrait: boolean): void => {
    let tete = 0;
    let queue = 0;
    for (let i = 0; i < total; i += 1) if (numeros[i]! > 0) file[queue++] = i;
    while (tete < queue) {
      const i = file[tete++]!;
      const n = voisinsDe(i, largeur, total, autour);
      for (let k = 0; k < n; k += 1) {
        const v = autour[k]!;
        if (numeros[v] !== 0 || (!surLeTrait && trait[v] === 1)) continue;
        numeros[v] = numeros[i]!;
        file[queue++] = v;
      }
    }
  };

  for (const passage of PASSAGES) {
    for (let depart = 0; depart < total; depart += 1) {
      if (numeros[depart] !== 0 || pas[depart]! <= passage) continue;
      nombre += 1;
      let tete = 0;
      let queue = 0;
      file[queue++] = depart;
      numeros[depart] = nombre;
      while (tete < queue) {
        const n = voisinsDe(file[tete++]!, largeur, total, autour);
        for (let k = 0; k < n; k += 1) {
          const v = autour[k]!;
          if (numeros[v] !== 0 || pas[v]! <= passage) continue;
          numeros[v] = nombre;
          file[queue++] = v;
        }
      }
      if (queue < AIRE_MINIMALE) {
        for (let k = 0; k < queue; k += 1) numeros[file[k]!] = -1;
        nombre -= 1;
      }
    }
    // Trop petit à cette largeur : on réessaie à la suivante.
    for (let i = 0; i < total; i += 1) if (numeros[i] === -1) numeros[i] = 0;
    // Le reste d'une case, plus étroit que le passage, lui revient avant qu'on en cherche d'autres.
    etendre(false);
  }
  // Le trait et les éclats rejoignent la case voisine : la couleur passe sous le trait, sans liseré blanc.
  etendre(true);
  if (aireVoulue > 0 && nombre > 0) nombre = reunirLesPetites(numeros, nombre, largeur, aireVoulue);
  return { largeur, hauteur, numeros, nombre };
}

export function caseAuPoint(cases: Cases, x: number, y: number): number {
  const px = Math.floor(x);
  const py = Math.floor(y);
  if (px < 0 || py < 0 || px >= cases.largeur || py >= cases.hauteur) return 0;
  return cases.numeros[py * cases.largeur + px] ?? 0;
}

/** Remplit toute la case. Rend vrai si quelque chose a changé. */
export function remplir(peinture: Uint8Array, cases: Cases, numero: number, encre: Encre): boolean {
  if (numero <= 0) return false;
  let change = false;
  for (let i = 0; i < peinture.length; i += 1) {
    if (cases.numeros[i] !== numero) continue;
    const couleur = encre(i % cases.largeur, Math.floor(i / cases.largeur));
    if (peinture[i] === couleur) continue;
    peinture[i] = couleur;
    change = true;
  }
  return change;
}

export interface Zone { readonly x: number; readonly y: number; readonly largeur: number; readonly hauteur: number }

/** Passe le pinceau d'un point à l'autre, sans sortir de la case `numero` (0 : partout). Rend la zone à redessiner. */
export function passerLePinceau(
  peinture: Uint8Array, cases: Cases, numero: number,
  de: readonly [number, number], a: readonly [number, number], rayon: number, encre: Encre,
): Zone {
  const { largeur, hauteur, numeros } = cases;
  const x0 = Math.max(0, Math.floor(Math.min(de[0], a[0]) - rayon));
  const y0 = Math.max(0, Math.floor(Math.min(de[1], a[1]) - rayon));
  const x1 = Math.min(largeur - 1, Math.ceil(Math.max(de[0], a[0]) + rayon));
  const y1 = Math.min(hauteur - 1, Math.ceil(Math.max(de[1], a[1]) + rayon));
  const dx = a[0] - de[0];
  const dy = a[1] - de[1];
  const longueur2 = dx * dx + dy * dy;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = y * largeur + x;
      if (numero !== 0 && numeros[i] !== numero) continue;
      const t = longueur2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - de[0]) * dx + (y - de[1]) * dy) / longueur2));
      const ex = x - de[0] - t * dx;
      const ey = y - de[1] - t * dy;
      if (ex * ex + ey * ey <= rayon * rayon) peinture[i] = encre(x, y);
    }
  }
  return { x: x0, y: y0, largeur: Math.max(0, x1 - x0 + 1), hauteur: Math.max(0, y1 - y0 + 1) };
}

/** `suite` : les couleurs qui se succèdent, en larges bandes penchées. */
export function encreArcEnCiel(suite: readonly number[], bande = 46): Encre {
  return (x, y) => suite[Math.floor((x + y) / bande) % suite.length] ?? PAPIER;
}

/** Des pois `pois` sur un fond `fond`, en quinconce. */
export function encreAPois(fond: number, pois: number, pas = 42, rayon = 10): Encre {
  return (x, y) => {
    const rang = Math.floor(y / pas);
    const dx = ((x + (rang % 2) * (pas / 2)) % pas) - pas / 2;
    const dy = (y % pas) - pas / 2;
    return dx * dx + dy * dy <= rayon * rayon ? pois : fond;
  };
}

/** Écrit la peinture en couleurs dans `rgba`, sur la zone demandée. `teintes[n]` : rouge, vert, bleu. */
export function peindreEnCouleurs(
  peinture: Uint8Array, largeurImage: number, zone: Zone,
  teintes: readonly (readonly [number, number, number])[], rgba: Uint8ClampedArray,
): void {
  for (let y = zone.y; y < zone.y + zone.hauteur; y += 1) {
    for (let x = zone.x; x < zone.x + zone.largeur; x += 1) {
      const i = y * largeurImage + x;
      const teinte = teintes[peinture[i] ?? PAPIER] ?? [255, 255, 255];
      rgba[i * 4] = teinte[0];
      rgba[i * 4 + 1] = teinte[1];
      rgba[i * 4 + 2] = teinte[2];
      rgba[i * 4 + 3] = 255;
    }
  }
}
