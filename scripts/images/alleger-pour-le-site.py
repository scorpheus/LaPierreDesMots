"""Allège les PNG du site publié. Lit sur l'entrée standard une liste JSON de chemins, rend le nom de chaque version.

Les originaux du dépôt ne sont jamais touchés : `scripts/preparer-publication-pages.mjs` n'envoie que des fichiers
de `client/dist-pwa`. Trois cas, mesurés le 31 décembre 2026 :
- image opaque : AVIF qualité 70, 17 % plus léger que le WebP 86 à écart égal ;
- image détourée : WebP qualité 86, transparence sans perte ;
- moins de 100 Ko : WebP sans perte, les petites formes à bord net y gagnent sans rien coûter.
Un cache évite de recalculer.
"""
import hashlib
import json
import shutil
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

REGLAGE = 'avif70-webp86-sans-perte-100k-v2'
CACHE = Path(__file__).resolve().parents[2] / 'bac-a-sable' / 'cache-images-site'


def convertir(chemin: str) -> tuple[str, str, int, int]:
    source = Path(chemin)
    octets = source.read_bytes()
    image = Image.open(source)
    detouree = 'A' in image.getbands() or 'transparency' in image.info
    petite = len(octets) < 100_000
    suffixe = '.webp' if petite or detouree else '.avif'
    cible = source.with_suffix(suffixe)
    if cible.exists():
        raise SystemExit(f'{cible.name} existe déjà dans le livrable.')
    garde = CACHE / f'{hashlib.sha256(octets).hexdigest()[:32]}-{REGLAGE}{suffixe}'
    if not garde.exists():
        image = image.convert('RGBA' if detouree else 'RGB')
        provisoire = garde.with_suffix('.tmp')
        if petite:
            image.save(provisoire, 'WEBP', lossless=True, quality=100, method=6)
        elif detouree:
            image.save(provisoire, 'WEBP', quality=86, alpha_quality=100, method=6)
        else:
            image.save(provisoire, 'AVIF', quality=70, speed=4, max_threads=2)
        provisoire.replace(garde)
    shutil.copyfile(garde, cible)
    return source.name, cible.name, len(octets), cible.stat().st_size


if __name__ == '__main__':
    CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as ouvriers:
        bilan = list(ouvriers.map(convertir, json.load(sys.stdin)))
    print(json.dumps({'noms': [b[:2] for b in bilan], 'avant': sum(b[2] for b in bilan), 'apres': sum(b[3] for b in bilan)}))
