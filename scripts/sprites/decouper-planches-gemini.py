# -*- coding: utf-8 -*-
"""Des planches 4 × 4 sur fond magenta aux bandes animées du jeu (30 déc. 2026).

Entrée : `contenu/brouillons/images-gemini/<planche>.jpeg` (prompts : `Docs/animations-gemini-2026-12-30.md`).
Sortie : une bande de quatre poses par geste, en WebP transparent, et `client/src/composants/gestes/bandes.gen.ts`,
qui dit où la bande se pose sur le portrait fixe de l'ami. Relancer après avoir remplacé une planche :

    .venv/Scripts/python.exe scripts/sprites/decouper-planches-gemini.py
"""
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parents[2]
SOURCE = RACINE / 'contenu' / 'brouillons' / 'images-gemini'
ASSETS = RACINE / 'contenu' / 'assets'
SORTIE_TS = RACINE / 'client' / 'src' / 'composants' / 'gestes' / 'bandes.gen.ts'

CASE = 512
AMIS = {'filou': 'filou-essai-a', 'roc': 'planche-roc', 'plume': 'planche-plume', 'bulle': 'planche-bulle', 'braise': 'planche-braise', 'nenu': 'planche-nenu'}
GESTES = ('attend', 'bravo', 'cherche', 'table')
DECORS = {'planche-effets': ('effets', ('plouf', 'nuage', 'etoiles', 'vapeur')),
          'planche-betes': ('betes', ('papillon', 'bourdon', 'coccinelle', 'escargot'))}


# Le corps ne saute pas d'une pose à l'autre : combien décaler chaque dessin, en pixels de la planche.
RECALAGES = {'papillon': ((0, 0), (0, 0), (24, 54), (0, 100)), 'escargot': ((0, 0), (38, 0), (70, 0), (65, 0))}


# Ce qui flotte à côté de l'ami sur son portrait (les bulles de Nénu) ne compte pas dans sa largeur : x et y du coin.
A_COTE = {'nenu': (0.93, 0.13)}


def detourer(planche: np.ndarray) -> np.ndarray:
    """Le magenta s'en va, même mêlé au bord d'un trait : `mele` dit combien de fond il y a dans chaque pixel."""
    p = planche.astype(np.float32)
    mele = np.minimum(p[..., 0], p[..., 2]) - p[..., 1]
    # Un rose peint (le nénuphar) reste sous 70 ; le fond, JPEG compris, est au-dessus de 215.
    alpha = 1 - np.clip((mele - 70) / 145, 0, 1)
    a = np.maximum(alpha, 0.05)[..., None]
    couleur = np.clip((p - (1 - a) * np.array([255, 0, 253], np.float32)) / a, 0, 255)
    # Au bord, ce qui reste de magenta devient neutre.
    bord = (alpha < 1) | (np.roll(alpha, 2, 0) < 1) | (np.roll(alpha, -2, 0) < 1) | (np.roll(alpha, 2, 1) < 1) | (np.roll(alpha, -2, 1) < 1)
    trop = np.clip(np.minimum(couleur[..., 0], couleur[..., 2]) - couleur[..., 1], 0, None) * bord
    couleur[..., 0] -= trop
    couleur[..., 2] -= trop
    alpha = np.clip((alpha - 0.12) / 0.88, 0, 1)
    return np.dstack([couleur, alpha * 255]).astype(np.uint8)


def cadre(alpha: np.ndarray):
    pleins = alpha > 40
    ys, xs = np.flatnonzero(pleins.sum(1) > 2), np.flatnonzero(pleins.sum(0) > 2)
    return int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1


def commun(cadres, marge: int = 6):
    g, h, d, b = (f(c[i] for c in cadres) for i, f in enumerate((min, min, max, max)))
    return max(0, g - marge), max(0, h - marge), min(CASE, d + marge), min(CASE, b + marge)


def bande(image: np.ndarray, rangee: int, boite, chemin: str) -> None:
    g, h, d, b = boite
    ecrire([image[rangee * CASE + h:rangee * CASE + b, c * CASE + g:c * CASE + d] for c in range(4)], chemin)


def ecrire(poses, chemin: str) -> None:
    cible = ASSETS / chemin
    cible.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.hstack(poses), 'RGBA').save(cible, 'WEBP', quality=84, alpha_quality=90, method=6)
    print(f'{chemin:44s} {4 * poses[0].shape[1]} x {poses[0].shape[0]}  {cible.stat().st_size // 1024} Ko')


def planche(nom: str):
    image = detourer(np.asarray(Image.open(SOURCE / f'{nom}.jpeg').convert('RGB')))
    cases = [[cadre(image[r * CASE:(r + 1) * CASE, c * CASE:(c + 1) * CASE, 3]) for c in range(4)] for r in range(4)]
    for r, ligne in enumerate(cases):
        for c, (g, h, d, b) in enumerate(ligne):
            assert g > 0 and h > 0 and d < CASE and b < CASE, f'{nom} : le dessin {r + 1}, {c + 1} sort de sa case'
    return image, cases


def ami(code: str):
    image, cases = planche(AMIS[code])
    boite = commun([c for ligne in cases for c in ligne])
    for r, geste in enumerate(GESTES):
        bande(image, r, boite, f'compagnons/gestes/{code}-{geste}.webp')
    # La première pose se pose exactement sur le portrait : même hauteur, mêmes pieds.
    portrait = Image.open(ASSETS / 'compagnons' / f'{code}.png').convert('RGBA')
    plein = np.asarray(portrait)[..., 3].copy()
    if code in A_COTE:
        x, y = A_COTE[code]
        plein[:round(y * plein.shape[0]), round(x * plein.shape[1]):] = 0
    pg, ph, pd, pb = cadre(plein)
    g, h, d, b = cases[0][0]
    e = (pb - ph) / (b - h)
    return code, {'portrait': list(portrait.size),
                  'pose': [round((pg + pd) / 2 + (boite[0] - (g + d) / 2) * e, 1), round(pb + (boite[1] - b) * e, 1),
                           round((boite[2] - boite[0]) * e, 1), round((boite[3] - boite[1]) * e, 1)]}


def decor(nom: str):
    dossier, noms = DECORS[nom]
    image, cases = planche(nom)
    tailles = {}
    for r, chose in enumerate(noms):
        pas = RECALAGES.get(chose, ((0, 0),) * 4)
        grandes = [np.pad(image[r * CASE:(r + 1) * CASE, c * CASE:(c + 1) * CASE], ((128, 128), (128, 128), (0, 0))) for c in range(4)]
        grandes = [np.roll(g, (dy, dx), (0, 1)) for g, (dx, dy) in zip(grandes, pas)]
        if chose == 'vapeur':  # La dernière volute, peinte transparente, a gardé la couleur du fond.
            grandes[3][..., :3] = (252, 244, 232)
        cadres = [cadre(g[..., 3]) for g in grandes]
        g, h, d, b = (f(c[i] for c in cadres) for i, f in enumerate((min, min, max, max)))
        ecrire([p[h - 6:b + 6, g - 6:d + 6] for p in grandes], f'{dossier}/{chose}.webp')
        tailles[chose] = [d - g + 12, b - h + 12]
    return tailles


def main() -> None:
    with ProcessPoolExecutor(max_workers=8) as fils:
        amis, decors = fils.map(ami, AMIS), fils.map(decor, DECORS)
        bandes, tailles = dict(amis), {k: v for d in decors for k, v in d.items()}
    lignes = ['// Écrit par `scripts/sprites/decouper-planches-gemini.py`. Ne pas corriger à la main.', '',
              '/** `portrait` : la taille de l’image fixe. `pose` : où une pose de la bande s’y pose (x, y, largeur, hauteur). */',
              'export const BANDES = {']
    lignes += [f"  {code}: {{ portrait: {json.dumps(b['portrait'])}, pose: {json.dumps(b['pose'])} }}," for code, b in bandes.items()]
    lignes += ['} as const;', '', '/** La taille d’une pose, pour les effets et les petites bêtes. */', 'export const TAILLES = {']
    lignes += [f'  {nom}: {json.dumps(t)},' for nom, t in tailles.items()]
    lignes += ['} as const;', '']
    SORTIE_TS.parent.mkdir(parents=True, exist_ok=True)
    SORTIE_TS.write_text('\r\n'.join(lignes), encoding='utf-8', newline='')


if __name__ == '__main__':
    main()
