# Les règles du parent pour les exercices — un seul fichier, pour tous les agents

Écrit le 18 déc. 2026 pour le chantier « finir le français »
(`Docs/plan-chantier-francais-multiagents-2026-12-18.md` § 3.4). Chaque règle vient d'un retour
du parent, consigné dans `Docs/tableau-retours.md` (numéro entre parenthèses) ou d'une décision
écrite. **Un exercice qui enfreint une de ces règles n'est pas fini.** Une règle se vérifie en
jouant l'exercice au format tablette (800×1100 et 1100×700), pas en lisant le code.

## Ce que l'enfant voit

1. **Tout tient dans l'écran de la tablette, sans trou** (T24, E59, 18 déc. : « tout devrait rentrer
   dans la page sans avoir a scroller » ; « essayer de tout mettre dans l'image en vertical pour ne
   pas avoir de trou »). Un exercice trop dense se **découpe en étapes** ; le défilement n'est qu'un
   filet ; **un texte n'est jamais rogné** (décision du 30 oct., `contrat-socle-activite.md` § 12).
2. **Le texte reste lisible, sans écraser l'exercice** (E69, 18 déc. : « des textes trop gros, et on
   ne voit plus l'exercice, meme si c'est bien d'avoir des grandes phrases »). Une longue phrase se
   coupe ou se découpe ; elle ne prend pas la place du jeu.
3. **Les étiquettes se lisent du premier coup d'œil** (T25 : « les textes dans les cases […] il faut
   revoir leur positionnement, c'est pas simple a lire »).
4. **La question a une couleur, la même partout ; les réponses une autre** (T19). Une seule taille
   de police dans la barre de consigne.
5. **Le mot montré ne bouge jamais et rien ne le cache** (E02). Le décor s'agite, le texte jamais.
6. **Les mots sont mélangés et éparpillés, les paniers en haut** (E16, E25, T22) ; jamais dans
   l'ordre de la réponse.
7. **Le texte correspond à l'image** (E64, E74, 18 déc. : « refaire les textes pour que ça
   corresponde mieux au images »). Si une image manque, l'écrire dans le rapport (besoin
   d'image), ne jamais inventer un fichier.
8. **Les couleurs demandées sont les vraies couleurs** (T26 : le « noir » doit être noir).

## Ce que l'enfant fait

9. **Glisser ET toucher marchent partout où l'on déplace** (T11).
10. **Toucher = prendre, sans juger ; le « non » vient seulement à la pose** (E19, T21). Ordre de
    remplissage libre : on pose dans la case qu'on choisit (assemble, et phrase depuis le 18 déc.).
11. **Ne jamais donner la réponse** (E08, le « chat » bleu ; « un poisson à laisser »). Depuis le
    18 déc. : **aucune aide automatique** ; la bonne réponse ne se montre que si l'enfant demande
    l'aide de Gobi (T20).
12. **Aucun écran d'échec, jamais** ; l'aide de Gobi ne coûte rien ; toute session finit sur une
    réussite (CLAUDE.md, règles non négociables).
13. **L'enfant voit quand l'étape change** (T10) : repère en haut, sous la consigne, signal visible,
    et depuis le 18 déc. un petit son court et neutre (T12).

## Le niveau (décisions du 18 déc.)

14. Les exercices validés ne changent pas de fond. **Monter le niveau = ajouter**, à la fin de chaque
    région, dans son thème, des exercices plus durs (CE1, puis CE2) : lire plus long, grammaire,
    phrases longues, vocabulaire (`audit-niveau-lecture-ce1-ce2.md` § 4).
15. Tout texte destiné à l'enfant passe `node scripts/valider-brouillons.mjs --fichiers <fichiers>` (couverture lexicale
    CE1). Un mot nécessaire hors lexique (« verbe ») se signale dans le rapport ; on n'ajoute rien
    au lexique soi-même.
16. Le parent relira tout à la fin (« je verrais en testant tout a la fin, je veux qu'on avance a
    fond ») : rien n'est publié vers la tablette avant sa séance de banc finale.
