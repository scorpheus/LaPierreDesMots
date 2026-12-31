"""Convertit en WebP les PNG du site publié. Lit sur l'entrée standard une liste JSON de [source, cible].

Les originaux du dépôt ne sont jamais touchés : `scripts/preparer-publication-pages.mjs` n'envoie que des fichiers
de `client/dist-pwa`. Qualité 86, celle des images déjà livrées en WebP (`preparer-images-gemini.py`) ; sans perte
sous 100 Ko, où les petites formes à bord net y gagnent sans rien coûter. Un cache évite de recalculer.
"""
import hashlib
import json
import shutil
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

REGLAGE = 'q86-m6-sans-perte-100k-v1'
CACHE = Path(__file__).resolve().parents[2] / 'bac-a-sable' / 'cache-images-site'


def convertir(paire: list[str]) -> tuple[int, int]:
    source, cible = Path(paire[0]), Path(paire[1])
    octets = source.read_bytes()
    garde = CACHE / f'{hashlib.sha256(octets).hexdigest()[:32]}-{REGLAGE}.webp'
    if not garde.exists():
        image = Image.open(source)
        image = image.convert('RGBA' if 'A' in image.getbands() or 'transparency' in image.info else 'RGB')
        provisoire = garde.with_suffix('.tmp')
        if len(octets) < 100_000:
            image.save(provisoire, 'WEBP', lossless=True, quality=100, method=6)
        else:
            image.save(provisoire, 'WEBP', quality=86, alpha_quality=100, method=6)
        provisoire.replace(garde)
    shutil.copyfile(garde, cible)
    return len(octets), cible.stat().st_size


if __name__ == '__main__':
    CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as ouvriers:
        tailles = list(ouvriers.map(convertir, json.load(sys.stdin)))
    print(json.dumps({'images': len(tailles), 'avant': sum(a for a, _ in tailles), 'apres': sum(b for _, b in tailles)}))
