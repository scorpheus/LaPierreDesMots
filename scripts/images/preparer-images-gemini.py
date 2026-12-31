# -*- coding: utf-8 -*-
"""Des images peintes reçues aux images du jeu (24 déc. 2026).

Entrée : `contenu/brouillons/images-gemini/<nom>.jpeg` (noms et prompts : `Docs/prompts-images-gemini.md`).
Sortie : `contenu/assets/…` en WebP. Relancer après avoir remplacé une image :

    .venv/Scripts/python.exe scripts/images/preparer-images-gemini.py [nom …]
"""
import sys
from collections import deque
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parents[2]
SOURCE = RACINE / 'contenu' / 'brouillons' / 'images-gemini'
ASSETS = RACINE / 'contenu' / 'assets'

# Le peintre a creusé huit places dans la Pierre ; l'histoire a six Éclats. Celles du haut et du bas
# s'effacent, et les six qui restent sont celles du jeu. Centre et demi-diagonale, en pixels de l'image.
CREUX_EN_TROP = {
    'pierre-brisee': [((1028, 571), 66, 66), ((1028, 1347), 72, 80)],
}
PLEINES = {
    # Repeinte le 31 déc. 2026 depuis l'image du jeu : la Pierre n'y a plus que ses six creux, au même pixel.
    'monde-couleurs-2': ('decors/monde-couleurs.webp', (2400, 1600)),
    'pierre-brisee': ('decors/pierre-brisee.webp', (1536, 1536)),
    'trois-mots': ('ouverture/trois-mots.webp', (1998, 1332)),
    'campement-couche': ('campement/campement-couche.webp', (2048, 1280)),
    'campement-debout': ('campement/campement-debout.webp', (1280, 2048)),
    'coffre-dedans': ('coffre/coffre-dedans.webp', (1536, 1536)),
    'jardin-campement': ('jardin/jardin-campement.webp', (2496, 1664)),
    'coin-cuisine-couche': ('cuisine/coin-couche.webp', (2048, 1280)),
    'coin-cuisine-debout': ('cuisine/coin-debout.webp', (1280, 2048)),
    'chemin-formes': ('mathematiques/chemins/formes.webp', (1536, 864)),
    'chemin-village': ('mathematiques/chemins/village.webp', (1536, 864)),
    'chemin-histoires': ('mathematiques/chemins/histoires.webp', (1536, 864)),
}
# Les neuf décors d'exercice repeints (31 déc. 2026) gardent leur nom, leur taille et leur format : les habillages les citent.
DECORS = ('marais-nenuphars', 'volcan-coulee', 'galeries-passage', 'volcan-train', 'clairiere-paniers', 'clairiere-collier',
          'marais-grenouilles', 'marais-poissons', 'cite-theatre-ombres')
BOUTONS = ('campement', 'histoire', 'joueurs', 'clairiere', 'galeries', 'marais', 'foret', 'volcan', 'cite', 'vallee')
PLANTES = ('radis', 'tulipe', 'carotte', 'marguerite', 'salade', 'tournesol', 'tomate', 'citrouille')
OUTILS = ('becher', 'planter', 'arroser', 'recolter')
PHRASES = ('luciole-jaune', 'cadeau', 'abeille-fleur-rouge', 'chat-gris-table', 'gateau-fete', 'canard', 'poisson-orange',
           'orage', 'enfant-ballon-rouge', 'oncle-manteau', 'nid-feuilles', 'ours-hiver', 'arbres-automne',
           'noix-champignons', 'voiture-jaune-gare', 'cle-rouge', 'filou-lunettes')
# 30 déc. 2026 : un mot, son dessin (`client/src/scene-jeu/DessinDuMot.tsx`), et trois objets de la cour (E04).
# `joues` n'y est pas : l'image montre un visage, et l'exercice écrit « tu joues », du verbe jouer.
MOTS = ('bol', 'poule', 'noix', 'dos', 'barbe', 'tortue', 'moulin', 'papier', 'lavabo', 'domino', 'sirene', 'sardine', 'serpent',
        'moustique', 'mouton', 'savon', 'agneau', 'chemin', 'moto', 'velo', 'tele', 'danse', 'soleil', 'ballon', 'parapluie',
        'montgolfiere')  # posée sur la carte, elle mène à l'anglais
# Cartes du jeu des paires, sur leur papier blanc (E23). « pain » existait : `cartes/marais/pain.png`.
CARTES = ('bain', 'boule', 'poule', 'bol', 'pot')
# La cuisine (30 déc. 2026) : un objet, son fichier, son plus grand côté.
CUISINE = {'chevalet': ('campement/chevalet', 640), 'chaudron-cuisine': ('cuisine/chaudron', 1000), 'cuillere': ('cuisine/cuillere', 760),
           'fiole-vide': ('cuisine/fiole', 460), **{f'{ami}-mange': (f'cuisine/mange/{ami}', 720) for ami in
                                                    ('gobi', 'filou', 'roc', 'plume', 'bulle', 'nenu', 'braise')}}
# Le gris du liquide devient blanc : le jeu y pose la couleur de la soupe ou de la potion (gris peint, boîte dans l'image reçue).
LIQUIDES = {'chaudron-cuisine': (206, (490, 610, 1560, 840)), 'fiole-vide': (223, (660, 1030, 1380, 1520))}
# Quatre plats par planche, de gauche à droite puis de haut en bas : le code de la recette.
PLATS = {'plats-1': ('radis-radis', 'carotte-carotte', 'salade-salade', 'tomate-tomate'),
         'plats-2': ('citrouille-citrouille', 'radis-carotte', 'radis-salade', 'radis-tomate'),
         'plats-3': ('radis-citrouille', 'carotte-salade', 'carotte-tomate', 'carotte-citrouille'),
         'plats-4': ('salade-tomate', 'salade-citrouille', 'tomate-citrouille', 'bol-fini')}
# Quatre dessins par planche, dans le même ordre (30 déc. 2026, seconde liste) : le mot, ou l'objet d'une phrase.
QUARTS = {'mots-1': ('balle', 'banc', 'bateau', 'bus'), 'mots-2': ('cabane', 'chapeau', 'chat', 'drapeau'),
          'mots-3': ('jupe', 'pic', 'pied', 'rideau'), 'mots-4': ('robe', 'tapis', 'toit', 'ville'),
          'phrases-1': ('rat', 'feu-rouge', 'porte', 'chateau'), 'phrases-2': ('pont', 'gants', 'boite', 'lune')}
# Les objets encore au trait (31 déc. 2026). Même coupe ; le dossier, puis les quatre noms.
OBJETS = {
    'fr-appuis': ('decoupes', ('appui-nenuphar', 'appui-pierre', 'appui-basalte', 'appui-feuille')),
    'fr-poissons': ('decoupes', ('peche-orange', 'peche-bleu', 'peche-rose', 'peche-vert')),
    'fr-prises': ('decoupes', ('prise-luciole', 'prise-etoile', 'seau', 'bocal-lanterne')),
    'fr-coquillages': ('decoupes', ('coquillage', 'coquillage-ouvert', 'geode', 'geode-ouverte')),
    'fr-fruits': ('decoupes', ('fruit-pomme', 'fruit-prune', 'fruit-poire', 'fruit-orange')),
    'fr-livres': ('decoupes', ('livre-rouge', 'livre-bleu', 'livre-vert', 'livre-jaune')),
    'ma-riviere': ('mathematiques/chemins', ('pierre-grise', 'pierre-claire', 'berge', 'haie')),
    'ma-porte': ('mathematiques/chemins', ('porte-fermee', 'porte-ouverte', 'bourse', 'caisse-basse')),
    'ma-horloge': ('mathematiques/chemins', ('cadran', 'gare', 'pancarte', 'terre')),
    'ma-graines': ('mathematiques/chemins', ('sac-etiquette', 'caisse-etiquette', 'graine', 'sac')),
    'ma-moulin': ('mathematiques/chemins', ('charrette', 'tarte', 'assiette', 'dalle')),
    'ma-pieces': ('mathematiques/chemins', ('piece-centimes', 'piece-un', 'piece-deux', 'tresor-lanterne')),
    'ma-billets': ('mathematiques/chemins', ('billet-5', 'billet-10', 'billet-20', 'billet-50')),
    'ma-balance': ('mathematiques/chemins', ('poids', 'balance-pied', 'balance-plateau', 'balance-fleau')),
    'ma-chantier': ('mathematiques/chemins', ('planche-clous', 'mur', 'herbe', 'planche')),
    'ma-maisons-1': ('mathematiques/chemins', ('maison-rouge', 'maison-bleue', 'maison-jaune', 'maison-verte')),
    'ma-maisons-2': ('mathematiques/chemins', ('maison-orange', 'maison-rose', 'maison-violette', 'maison-grise')),
    'ma-village': ('mathematiques/chemins', ('arbre', 'ecole', 'livre-recettes', 'etagere')),
    'tresors-1': ('mathematiques/chemins', ('tresor-graine', 'tresor-galet', 'tresor-plume', 'tresor-ruban')),
    'tresors-2': ('mathematiques/chemins', ('tresor-caillou', 'tresor-perle', 'tresor-arrosoir', 'tresor-planchette')),
    'tresors-3': ('mathematiques/chemins', ('tresor-roue', 'tresor-panier', 'tresor-brique', 'tresor-aiguille')),
}
# Le livre des histoires (31 déc. 2026). Ses décors, puis ses planches : combien de colonnes, et les noms dans l'ordre de lecture.
LIVRE_DECORS = ('ile-tortue-1', 'ile-tortue-2', 'mer-matin', 'sommet-volcan', 'volcan-bulles', 'chambre-dragon', 'porte-ours', 'porte-ours-neige',
                'colline-brume', 'lac-noir', 'mur-ouvert', 'maison-filou', 'sous-la-table', 'grande-surprise', 'trou-lapin')
LIVRE_PLANCHES = {
    'livre-histoires': (1, ('livre',)),
    'livre-1-planche-3': (2, ('lampe-bateau', 'petit-caillou')), 'livre-2-planche-1': (2, ('loup-peur', 'loup-souffle', 'loup-chapeau', 'pot-poivre')),
    'livre-3-planche-2': (2, ('poule-couve', 'bebe-dragon', 'gobi-coq', 'glace-vanille')), 'livre-3-planche-3': (2, ('grand-dragon', 'dessin-dragon')),
    'livre-3-planche-6': (3, ('traces-sable', 'dragon-nage', 'oeuf-lumiere')),
    'livre-4-planche-1': (3, ('loupe', 'pot-miel', 'boule-laine', 'gros-gant', 'pierre-deux-trous', 'flocon')),
    'livre-5-planche-1': (3, ('echo', 'taupe', 'chauve-souris')), 'livre-5-planche-2': (3, ('pelote', 'craie', 'marteau-bois')),
    'livre-6-planche-1': (2, ('poule-ballon', 'ours-arbre', 'lapin-fanions', 'escargot-lent')),
    'dame-hiver': (1, ('dame-hiver',)), 'fourmis-tarte': (1, ('fourmis-tarte',)), 'arbre-abricots': (1, ('arbre-abricots',)),
}
# Une ombre au sol peinte malgré la demande : son gris pâle part avec le papier.
OMBRE_PALE = {'oeuf-lumiere': 196}
# Le bac du jardin, dans ses quatre états, et le train, une rangée par dessin.
BACS = ('herbe', 'bechee', 'seche', 'arrosee')
TRAIN = ('locomotive', 'wagon', 'caisse')
# On voit le fond à travers : l'anse, l'anneau de la clé, les pieds de la table.
AJOURES = {'montgolfiere', 'pelote', 'boule-laine', 'chauve-souris', 'pot-miel', 'echo', 'flocon', 'dessin-dragon', 'traces-sable', 'fourmis-tarte', 'lampe-bateau', 'lapin-fanions', 'loup-chapeau', 'arbre-abricots', 'seau', 'tresor-lanterne', 'tresor-arrosoir', 'tresor-panier', 'tresor-roue', 'tresor-ruban', 'tresor-aiguille', 'charrette', 'balance-plateau',
           'balance-fleau', 'balance-pied', 'poids', 'bourse', 'cadran', 'gare', 'etagere', 'arbre', 'berge', 'sac', 'jardin-outil-arroser', 'jardin-outil-recolter', 'cle-rouge', 'chat-gris-table', 'jardin-tomate', 'arbres-automne',
           'jardin-tulipe', 'jardin-carotte', 'jardin-citrouille', 'jardin-tournesol', 'objet-carotte', 'jardin-radis',
           'objet-tulipe', 'objet-tournesol', 'objet-tomate', 'noix-champignons', 'nid-feuilles', 'voiture-jaune-gare',
           'banc', 'bateau', 'gants', 'rideau', 'feu-rouge', 'locomotive', 'wagon', 'chevalet', 'chaudron-cuisine', 'cuillere', 'braise-mange', 'nenu-mange', 'tele', 'velo', 'moto', 'moustique', 'moulin', 'danse', 'sirene', 'soleil'}


def lire(nom: str) -> Image.Image:
    return Image.open(SOURCE / f'{nom}.jpeg').convert('RGB')


def ecrire(image: Image.Image, chemin: str, qualite: int = 86) -> None:
    cible = ASSETS / chemin
    cible.parent.mkdir(parents=True, exist_ok=True)
    image.save(cible, 'WEBP', quality=qualite, method=6)
    print(f'{chemin:48s} {image.size} {cible.stat().st_size // 1024} Ko')


def effacer_creux(image: Image.Image, centre, dx: int, dy: int) -> Image.Image:
    """La couleur de la pierre autour du creux coule dedans, avec le grain du papier d'à côté."""
    x, y = centre
    m = 14
    boite = (x - dx - m, y - dy - m, x + dx + m, y + dy + m)
    zone = np.asarray(image.crop(boite), dtype=np.float32)
    h, l = zone.shape[:2]
    dessin = Image.new('L', (l, h), 0)
    ImageDraw.Draw(dessin).polygon([(l // 2, m), (l - m, h // 2), (l // 2, h - m), (m, h // 2)], fill=255)
    dedans = np.asarray(dessin) > 0
    plein = zone.copy()
    plein[dedans] = zone[~dedans].mean(axis=0)
    for _ in range(4000):
        p = np.pad(plein, ((1, 1), (1, 1), (0, 0)), mode='edge')
        moyenne = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
        plein[dedans] = moyenne[dedans]
    cote = np.asarray(image.crop((boite[0] - l, boite[1], boite[0], boite[3])), dtype=np.float32)
    flou = np.asarray(image.crop((boite[0] - l, boite[1], boite[0], boite[3])).filter(ImageFilter.GaussianBlur(5)), dtype=np.float32)
    plein[dedans] += np.clip(cote - flou, -10, 10)[dedans]
    image.paste(Image.fromarray(np.clip(plein, 0, 255).astype(np.uint8)), boite[:2])
    return image


def composantes(masque: np.ndarray):
    """Les taches d'un masque, voisines par les côtés."""
    vu = np.zeros_like(masque)
    h, l = masque.shape
    for y0, x0 in zip(*np.nonzero(masque)):
        if vu[y0, x0]:
            continue
        file, points, bord = deque([(y0, x0)]), [], False
        vu[y0, x0] = True
        while file:
            y, x = file.popleft()
            points.append((y, x))
            bord = bord or y in (0, h - 1) or x in (0, l - 1)
            for v, u in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= v < h and 0 <= u < l and masque[v, u] and not vu[v, u]:
                    vu[v, u] = True
                    file.append((v, u))
        yield points, bord


def detourer(image: Image.Image, ajoure: bool, papier: int = 246) -> Image.Image:
    """Le blanc du papier devient transparent ; un blanc entouré d'encre reste peint, sauf dans un objet ajouré."""
    pixels = np.asarray(image, dtype=np.float32)
    clair = pixels.min(axis=2)
    blanc = clair >= papier
    fond = np.zeros_like(blanc)
    for points, bord in composantes(blanc):
        if bord or (ajoure and len(points) > 5):
            ys, xs = zip(*points)
            fond[list(ys), list(xs)] = True
    # Les miettes du JPEG, seules sur le papier, partent avec lui.
    for points, _ in composantes(~fond):
        if len(points) < 40:
            ys, xs = zip(*points)
            fond[list(ys), list(xs)] = True
    pres = np.asarray(Image.fromarray((fond * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    alpha = np.where(fond, 0.0, 1.0)
    lisiere = pres & ~fond
    alpha[lisiere] = np.clip((255 - clair[lisiere]) / 70, 0.02, 1)
    a = np.maximum(alpha, 0.02)[..., None]
    couleur = np.where(lisiere[..., None], np.clip((pixels - 255 * (1 - a)) / a, 0, 255), pixels)
    return Image.fromarray(np.dstack([couleur, alpha * 255]).astype(np.uint8), 'RGBA')


def serrer(image: Image.Image, marge: int = 6) -> Image.Image:
    g, h, d, b = image.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return image.crop((max(0, g - marge), max(0, h - marge), min(image.width, d + marge), min(image.height, b + marge)))


def objet(nom: str, cote: int) -> Image.Image:
    grand = lire(nom)
    if nom in LIQUIDES:
        gris, boite = LIQUIDES[nom]
        zone = np.asarray(grand.crop(boite), dtype=np.float32)
        plat = np.abs(zone - gris).max(axis=2, keepdims=True) < 16
        grand.paste(Image.fromarray(np.where(plat, np.clip(zone * 245 / gris, 0, 245), zone).astype(np.uint8)), boite[:2])
    grand.thumbnail((1024, 1024), Image.LANCZOS)
    image = serrer(detourer(grand, nom in AJOURES))
    image.thumbnail((cote, cote), Image.LANCZOS)
    return image


def carte(nom: str, cote: int = 512, marge: float = 0.08) -> Image.Image:
    """L'objet centré sur son papier blanc, à la même place d'une carte à l'autre."""
    image = lire(nom)
    g, h, d, b = image.convert('L').point(lambda v: 255 if v < 238 else 0).getbbox()
    plein = image.crop((g, h, d, b))
    plein.thumbnail((round(cote * (1 - 2 * marge)),) * 2, Image.LANCZOS)
    toile = Image.new('RGB', (cote, cote), 'white')
    toile.paste(plein, ((cote - plein.width) // 2, (cote - plein.height) // 2))
    return toile


def au_carre(image: Image.Image) -> Image.Image:
    cote = max(image.size)
    carre = Image.new('RGBA', (cote, cote), (0, 0, 0, 0))
    carre.paste(image, ((cote - image.width) // 2, (cote - image.height) // 2))
    return carre


def trois_ages(plante: str) -> None:
    """La planche se coupe au milieu des deux grands vides. Même échelle et même sol pour les trois âges."""
    grand = lire(f'jardin-{plante}').resize((1728, 576), Image.LANCZOS)
    planche = detourer(grand, f'jardin-{plante}' in AJOURES)
    alpha = np.asarray(planche.getchannel('A')) > 24
    vides = ~alpha.any(axis=0)
    coupes = []
    for debut, fin in ((300, 860), (900, 1440)):
        meilleur, depart = (0, 0), None
        for x in range(debut, fin + 1):
            if x < fin and vides[x]:
                depart = x if depart is None else depart
            elif depart is not None:
                if x - depart > meilleur[0]:
                    meilleur = (x - depart, (x + depart) // 2)
                depart = None
        assert meilleur[0] > 12, (plante, debut, meilleur)
        coupes.append(meilleur[1])
    morceaux = [planche.crop((g, 0, d, planche.height)) for g, d in zip([0, *coupes], [*coupes, planche.width])]
    boites = [m.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for m in morceaux]
    haut, bas = min(b[1] for b in boites), max(b[3] for b in boites)
    largeur = max(b[2] - b[0] for b in boites) + 8
    for rang, (morceau, (g, _, d, b)) in enumerate(zip(morceaux, boites), start=1):
        toile = Image.new('RGBA', (largeur, bas - haut + 4), (0, 0, 0, 0))
        toile.paste(morceau.crop((g, haut, d, b)), ((largeur - (d - g)) // 2, toile.height - (b - haut)))
        ecrire(toile, f'jardin/{plante}-{rang}.webp')


def quatre_plats(planche: str) -> None:
    grand = lire(planche).resize((1536, 1536), Image.LANCZOS)
    for rang, code in enumerate(PLATS[planche]):
        x, y = rang % 2 * 768, rang // 2 * 768
        plat = serrer(detourer(grand.crop((x, y, x + 768, y + 768)), False))
        plat.thumbnail((480, 480), Image.LANCZOS)
        ecrire(plat, f'cuisine/plats/{code}.webp')


def quarts(planche: str) -> None:
    grand = lire(planche).resize((1536, 1536), Image.LANCZOS)
    for rang, nom in enumerate(QUARTS[planche]):
        x, y = rang % 2 * 768, rang // 2 * 768
        image = serrer(detourer(grand.crop((x, y, x + 768, y + 768)), nom in AJOURES))
        image.thumbnail((520, 520), Image.LANCZOS)
        ecrire(image, f'decoupes/{nom}.webp')
        if nom == 'feu-rouge':  # Le même feu avant que la phrase dise « rouge » : la lampe du haut éteinte.
            pixels = np.asarray(image, dtype=np.float32).copy()
            r, v, b = pixels[..., 0], pixels[..., 1], pixels[..., 2]
            rouge = np.clip((r - np.maximum(v, b) - 20) / 60, 0, 1)[..., None]
            rouge[image.height // 3:] = 0
            eteinte = np.stack([28 + r * 0.34, 20 + r * 0.24, 20 + r * 0.24], axis=2)
            pixels[..., :3] = pixels[..., :3] * (1 - rouge) + eteinte * rouge
            ecrire(Image.fromarray(pixels.astype(np.uint8), 'RGBA'), 'decoupes/feu.webp')


# Des matières : le jeu les étire ou les répète dans un cadre exact, leur bord irrégulier s'en va.
MATIERES = {'mur', 'herbe', 'planche', 'planche-clous'}


def tour_du_cadran(image: Image.Image) -> Image.Image:
    """Le bois du tour, aminci : de 219 à 239 autour d'un cadran de 226. Les nombres gardent ainsi leur taille au doigt."""
    source = np.asarray(image, dtype=np.float32)
    cote, centre = 720, (221, 310)
    y, x = np.mgrid[0:cote, 0:cote] - (cote - 1) / 2
    rayon, angle = np.hypot(x, y) * 480 / cote, np.arctan2(y, x)
    lu = 157 + np.clip((rayon - 219) / 20, 0, 1) * 54
    u = np.clip(np.rint(centre[0] + lu * np.cos(angle)), 0, source.shape[1] - 1).astype(int)
    # En haut, l'anneau de la montre touche le tour : on lit le bois juste à côté.
    v = np.clip(np.rint(centre[1] + lu * np.where((np.abs(np.cos(angle)) < 0.2) & (np.sin(angle) < 0), -np.sin(angle), np.sin(angle))), 0, source.shape[0] - 1).astype(int)
    sortie = source[v, u]
    sortie[..., 3] = 255 * np.clip(np.minimum(rayon - 218, 239.6 - rayon), 0, 1)
    return Image.fromarray(sortie.astype(np.uint8), 'RGBA')


def milieu_vide(encre: np.ndarray) -> int:
    """Le vide le plus proche du milieu : un mur ou un brancard passe parfois la moitié de la feuille."""
    vides = np.flatnonzero(~encre)
    centre = len(encre) // 2
    proche = int(vides[np.abs(vides - centre).argmin()])
    debut = fin = proche
    while debut > 0 and not encre[debut - 1]:
        debut -= 1
    while fin < len(encre) - 1 and not encre[fin + 1]:
        fin += 1
    return (debut + fin) // 2


def objets(planche: str) -> None:
    dossier, noms = OBJETS[planche]
    grand = lire(planche).resize((1536, 1536), Image.LANCZOS)
    encre = np.asarray(grand.convert('L')) < 225
    milieu = milieu_vide(encre.sum(axis=1) > 3)
    for rang, nom in enumerate(noms):
        haut, bas = ((0, milieu), (milieu, 1536))[rang // 2]
        coupe = milieu_vide(encre[haut:bas].sum(axis=0) > 3)
        gauche, droite = ((0, coupe), (coupe, 1536))[rang % 2]
        image = serrer(detourer(grand.crop((gauche, haut, droite, bas)), nom in AJOURES), 2)
        if nom in MATIERES:
            l, h = image.size
            bord = round(min(l, h) * 0.07)
            image = image.crop((bord, bord, l - bord, h - bord)).convert('RGB')
        if nom == 'appui-feuille':  # Couchée : elle porte un mot, plus large que haut.
            image = serrer(image.rotate(-58, Image.BICUBIC, expand=True), 2)
        image.thumbnail((520, 520), Image.LANCZOS)
        ecrire(tour_du_cadran(image) if nom == 'cadran' else image, f'{dossier}/{nom}.webp')


def couper(encre: np.ndarray, parts: int) -> list:
    """Les bords de chaque case : le vide le plus proche du partage égal."""
    vides, long = np.flatnonzero(~encre), len(encre)
    bords = [0]
    for rang in range(1, parts):
        proche = int(vides[np.abs(vides - long * rang // parts).argmin()])
        debut = fin = proche
        while debut > 0 and not encre[debut - 1]:
            debut -= 1
        while fin < long - 1 and not encre[fin + 1]:
            fin += 1
        bords.append((debut + fin) // 2)
    return [*bords, long]


def planche_du_livre(planche: str) -> None:
    colonnes, noms = LIVRE_PLANCHES[planche]
    grand = lire(planche)
    grand.thumbnail((720 * colonnes,) * 2 if colonnes > 1 else (1100, 1100), Image.LANCZOS)
    encre = np.asarray(grand.convert('L')) < 225
    lignes = couper(encre.sum(axis=1) > 3, -(-len(noms) // colonnes))
    for rang, nom in enumerate(noms):
        haut, bas = lignes[rang // colonnes], lignes[rang // colonnes + 1]
        coupes = couper(encre[haut:bas].sum(axis=0) > 3, colonnes)
        image = serrer(detourer(grand.crop((coupes[rang % colonnes], haut, coupes[rang % colonnes + 1], bas)), nom in AJOURES, OMBRE_PALE.get(nom, 246)), 2)
        image.thumbnail((720, 720), Image.LANCZOS)
        ecrire(image, f'livre/{nom}.webp')


def frises() -> None:
    """Deux bandes, l'une sur l'autre : le mur avant, puis après le coup de chiffon."""
    grand = lire('livre-5-planche-5')
    blanche = np.asarray(grand.convert('L')).min(axis=1) > 235
    milieu = np.flatnonzero(blanche[700:1350]) + 700
    for nom, (haut, bas) in {'frise-1': (0, int(milieu[0])), 'frise-2': (int(milieu[-1]) + 1, grand.height)}.items():
        ecrire(grand.crop((0, haut, grand.width, bas)), f'livre/{nom}.webp', 84)


def decor(nom: str) -> None:
    cible = ASSETS / 'decors' / 'exercices' / f'{nom}.png'
    lire(f'{nom}-2').resize((1536, 1024), Image.LANCZOS).save(cible, optimize=True)
    print(f'{cible.name:48s} {cible.stat().st_size // 1024} Ko')


def bacs() -> None:
    """Le même cadre pour les quatre : la terre change, les planches ne bougent pas."""
    grand = lire('jardin-bacs').resize((1536, 1536), Image.LANCZOS)
    for rang, nom in enumerate(BACS):
        x, y = rang % 2 * 768, rang // 2 * 768
        ecrire(serrer(detourer(grand.crop((x, y, x + 768, y + 768)), False), 0).resize((640, 384), Image.LANCZOS), f'jardin/bac-{nom}.webp')


def train() -> None:
    grand = lire('train').resize((1536, 1536), Image.LANCZOS)
    pleines = np.flatnonzero((np.asarray(grand.convert('L')) < 200).sum(axis=1) > 3)
    rangees = np.split(pleines, np.flatnonzero(np.diff(pleines) > 12) + 1)
    assert len(rangees) == 3, 'train : trois dessins attendus, l’un sous l’autre'
    for nom, lignes in zip(TRAIN, rangees):
        image = serrer(detourer(grand.crop((0, int(lignes[0]) - 14, 1536, int(lignes[-1]) + 14)), nom in AJOURES))
        image.thumbnail((560, 560), Image.LANCZOS)
        ecrire(image, f'decoupes/{nom}.webp')


def main(voulus) -> None:
    voulu = lambda nom: not voulus or nom in voulus
    for nom, (chemin, taille) in PLEINES.items():
        if voulu(nom):
            image = lire(nom)
            for creux in CREUX_EN_TROP.get(nom, []):
                image = effacer_creux(image, *creux)
            ecrire(image.resize(taille, Image.LANCZOS), chemin, 84)
    for nom in BOUTONS:
        if voulu(f'bouton-{nom}'):
            ecrire(lire(f'bouton-{nom}').resize((256, 256), Image.LANCZOS), f'boutons/{nom}.webp')
    if voulu('sceau-bientot'):
        ecrire(lire('sceau-bientot').resize((256, 256), Image.LANCZOS), 'boutons/bientot.webp')
    for nom in PLANTES:
        if voulu(f'jardin-{nom}'):
            trois_ages(nom)
        if voulu(f'objet-{nom}'):
            ecrire(au_carre(objet(f'objet-{nom}', 320)), f'jardin/objet-{nom}.webp')
    for nom in OUTILS:
        if voulu(f'jardin-outil-{nom}'):
            ecrire(au_carre(objet(f'jardin-outil-{nom}', 320)), f'jardin/outil-{nom}.webp')
    for nom, (chemin, cote) in CUISINE.items():
        if voulu(nom):
            ecrire(objet(nom, cote), f'{chemin}.webp')
    for planche in PLATS:
        if voulu(planche):
            quatre_plats(planche)
    for planche in QUARTS:
        if voulu(planche):
            quarts(planche)
    for planche in OBJETS:
        if voulu(planche):
            objets(planche)
    for nom in DECORS:
        if voulu(f'{nom}-2'):
            decor(nom)
    for nom in LIVRE_DECORS:
        if voulu(nom):
            ecrire(lire(nom).resize((1536, 1024), Image.LANCZOS), f'livre/{nom}.webp', 82)
    for planche in LIVRE_PLANCHES:
        if voulu(planche):
            planche_du_livre(planche)
    if voulu('livre-5-planche-5'):
        frises()
    if voulu('ma-eau'):
        ecrire(lire('ma-eau').crop((16, 16, 2032, 2032)).resize((1024, 1024), Image.LANCZOS), 'mathematiques/chemins/eau.webp', 82)
    if voulu('jardin-bacs'):
        bacs()
    if voulu('train'):
        train()
    for nom in CARTES:
        if voulu(nom):
            ecrire(carte(nom), f'cartes/galeries/{nom}.webp')
    for nom in (*PHRASES, *MOTS):
        if voulu(nom):
            ecrire(objet(nom, 520), f'decoupes/{nom}.webp')


if __name__ == '__main__':
    # Une image par fil d'exécution : tout se refait en moins d'une minute.
    noms = sys.argv[1:] or [p.stem for p in SOURCE.glob('*.jpeg')]
    with ProcessPoolExecutor(max_workers=8) as fils:
        list(fils.map(main, [{nom} for nom in noms]))
