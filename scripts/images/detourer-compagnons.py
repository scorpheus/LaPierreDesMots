#!/usr/bin/env python
"""Détoure un portrait de compagnon reçu en JPEG sur fond blanc (Gemini, 18 déc. 2026).

Même détourage que les stades de Gobi (fond clair relié aux bords, bord adouci), puis recadrage
sur le personnage et mise à la hauteur des quatre premiers compagnons (~ 600 px).
Usage : python scripts/images/detourer-compagnons.py <source.jpeg> <cible.png>
"""

from __future__ import annotations

import hashlib
import importlib.util
import sys
from pathlib import Path

from PIL import Image

RACINE = Path(__file__).resolve().parents[2]
HAUTEUR = 600
MARGE = 0.02


def charger_detourage():
    spec = importlib.util.spec_from_file_location("stades", Path(__file__).with_name("detourer-stades-gobi.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.detourer


def principal() -> None:
    source, cible = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
    if cible.suffix != ".png":
        raise RuntimeError("La cible doit être un PNG (canal alpha).")
    image = Image.open(source).convert("RGB")
    # Réduire avant le remplissage : 4 millions de pixels en Python pur sont inutiles pour 600 px.
    echelle = (HAUTEUR * 2) / image.height
    image = image.resize((round(image.width * echelle), HAUTEUR * 2), Image.Resampling.LANCZOS)
    detoure, mesure = charger_detourage()(source, None, image)
    boite = detoure.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if boite is None:
        raise RuntimeError(f"Aucun personnage trouvé dans {source}.")
    marge = round(MARGE * detoure.height)
    boite = (max(0, boite[0] - marge), max(0, boite[1] - marge),
             min(detoure.width, boite[2] + marge), min(detoure.height, boite[3] + marge))
    recadre = detoure.crop(boite)
    largeur = round(recadre.width * HAUTEUR / recadre.height)
    final = recadre.resize((largeur, HAUTEUR), Image.Resampling.LANCZOS)
    if final.getchannel("A").getpixel((0, 0)) != 0:
        raise RuntimeError("Le coin n'est pas transparent : fond mal détouré.")
    cible.parent.mkdir(parents=True, exist_ok=True)
    final.save(cible, "PNG", optimize=True)
    alpha = final.getchannel("A")
    opaques = alpha.histogram()[255]
    print(f"{cible.name} {final.width}x{final.height} opaque {opaques / (final.width * final.height):.0%} "
          f"sha256:{hashlib.sha256(cible.read_bytes()).hexdigest().upper()}")


if __name__ == "__main__":
    principal()
