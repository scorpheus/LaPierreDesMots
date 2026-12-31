"""Les deux bannières blanches du bandeau de la Cité (parent, 31 déc. 2026 : « il y avait juste 3 carrés vides »).

Elles sont teintes et brodées d'une étoile ; la multiplication garde les plis peints.
À jouer une seule fois, sur l'image d'origine : une bannière déjà teinte n'est plus reconnue, et le script s'arrête.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

IMAGE = Path(__file__).resolve().parents[2] / 'contenu/assets/decors/regions/cite-des-histoires.webp'
# Zone de chaque bannière (x0, y0, x1, y1), couleur de l'étoffe, couleur de l'étoile.
BANNIERES = (((778, 0, 868, 254), (58, 148, 138), (255, 214, 92)), ((998, 0, 1104, 250), (240, 178, 58), (47, 84, 150)))


def etoile(taille: tuple[int, int], centre: tuple[float, float], rayon: float) -> Image.Image:
    grand = Image.new('L', (taille[0] * 4, taille[1] * 4))
    points = [(4 * (centre[0] + r * math.sin(a)), 4 * (centre[1] - r * math.cos(a)))
              for i in range(10) for a, r in [(i * math.pi / 5, rayon if i % 2 == 0 else rayon * 0.45)]]
    ImageDraw.Draw(grand).polygon(points, fill=255)
    return grand.resize(taille, Image.LANCZOS)


def main() -> None:
    image = np.asarray(Image.open(IMAGE).convert('RGB'), dtype=np.float32)
    for (x0, y0, x1, y1), etoffe, motif in BANNIERES:
        zone = image[y0:y1, x0:x1]
        centre = ((x1 - x0) // 2, (y1 - y0) // 2)
        if zone[centre[1], centre[0]].min() < 175:
            raise SystemExit('bannière introuvable : image déjà teinte ?')
        # Du milieu de l'étoffe jusqu'à son trait de contour ; la fermeture rattrape le trait lui-même.
        clair = Image.fromarray((((zone.min(2) > 165) & (zone[..., 0] >= zone[..., 2] + 4)) * 255).astype(np.uint8)).copy()  # une copie : le remplissage écrit dedans
        ImageDraw.floodfill(clair, centre, 128)
        plein = Image.fromarray(((np.asarray(clair) == 128) * 255).astype(np.uint8))
        masque = np.asarray(plein.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))) > 0
        if masque.mean() < 0.4:
            raise SystemExit('bannière introuvable : image déjà teinte ?')
        doux = np.asarray(Image.fromarray((masque * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)), dtype=np.float32)[..., None] / 255
        ys, xs = np.nonzero(masque)
        broderie = np.asarray(etoile((x1 - x0, y1 - y0), (float(xs.mean()), float(ys.mean())), 25), dtype=np.float32)[..., None] / 255
        teinte = np.array(etoffe, dtype=np.float32) * (1 - broderie) + np.array(motif, dtype=np.float32) * broderie
        lumiere = zone.mean(2, keepdims=True) / float(np.median(zone.mean(2)[masque]))
        image[y0:y1, x0:x1] = zone * (1 - doux) + np.clip(teinte * lumiere, 0, 255) * doux
    Image.fromarray(image.astype(np.uint8)).save(IMAGE, quality=84, method=6)
    print(f'{IMAGE.name} : {IMAGE.stat().st_size // 1024} Ko')


if __name__ == '__main__':
    main()
