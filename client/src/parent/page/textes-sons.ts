/**
 * Ce que la page des parents dit de chaque compétence (T108) : un nom simple, des mots du jeu,
 * et une idée à faire à deux, sans matériel, en deux minutes. L'enfant n'a pas de genre ici :
 * les phrases utilisent son prénom.
 */
export interface TexteSon {
  /** En minuscules : il suit « À revoir ensemble : ». */
  readonly nom: string;
  /** Vide pour ce qui se travaille sur une phrase entière. */
  readonly mots: readonly string[];
  readonly idee: (prenom: string) => string;
}

export const TEXTES_SONS: Readonly<Record<string, TexteSon>> = {
  'gph.voyelle.orale': { nom: 'a, i, o, é', mots: ['papa', 'midi', 'dos', 'bébé'],
    idee: (p) => `Dis un mot, « papa » par exemple. ${p} dit la voyelle qu’on entend.` },
  'syl.cv': { nom: 'les syllabes simples', mots: ['moto', 'vélo', 'tomate'],
    idee: (p) => `Écris « mo » et « to » sur deux papiers. ${p} les colle et lit « moto ». Échange-les : « tomo » !` },
  'syl.cvc': { nom: 'les syllabes comme « sac »', mots: ['sac', 'mer', 'four'],
    idee: (p) => `Écris « sac » et cache la fin : on lit « sa ». Montre la dernière lettre : ${p} relit le mot entier.` },
  'mot.outil.frequent': { nom: 'les petits mots', mots: ['avec', 'dans', 'sous', 'très'],
    idee: (p) => `Ces mots se reconnaissent d’un coup d’œil. Montre « avec » une seconde, puis cache-le : ${p} le dit et l’écrit.` },
  'flu.mot.court': { nom: 'lire un mot d’un coup', mots: ['vélo', 'domino', 'rouge'],
    idee: (p) => `${p} relit trois fois la même ligne d’un livre préféré. La troisième fois va toute seule, et ça se sent.` },
  'lex.couleur': { nom: 'les couleurs écrites', mots: ['rouge', 'violet', 'gris'],
    idee: (p) => `Écris une couleur sur un papier. ${p} va toucher un objet de cette couleur.` },
  'gph.miroir.gauche-droite': { nom: 'b et d', mots: ['bol', 'dos', 'balle', 'dent'],
    idee: (p) => `Cache le mot et montre juste la première lettre. ${p} dit le son, puis lit le mot. C’est très courant en CE1.` },
  'gph.miroir.haut-bas': { nom: 'b et p', mots: ['bain', 'pain', 'bol', 'pot'],
    idee: (p) => `Écris « pain » et « bain ». Dis l’un des deux au hasard : ${p} montre le bon.` },
  'gph.confusion.sourde-sonore': { nom: 'f et v, s et z', mots: ['four', 'verre', 'sac', 'zoo'],
    idee: (p) => `Une main sur la gorge : ça vibre pour « v » et « z », pas pour « f » et « s ». ${p} essaie avec « four » et « verre ».` },
  'gph.nasale.on': { nom: 'on', mots: ['mouton', 'bouton', 'melon'],
    idee: (p) => `Avec ${p}, trouvez trois choses de la maison où l’on entend « on » : un savon, un bouton…` },
  'gph.nasale.an': { nom: 'an et en', mots: ['grand', 'orange', 'dent', 'vent'],
    idee: (p) => `Les deux font le même son. ${p} range ces mots en deux paquets : ceux avec « an », ceux avec « en ».` },
  'gph.nasale.in': { nom: 'in et ain', mots: ['lapin', 'sapin', 'pain', 'main'],
    idee: (p) => `Écris « lap… » et « p… ». ${p} choisit la fin de chaque mot : « in » ou « ain ».` },
  'gph.digramme.ou': { nom: 'ou', mots: ['loup', 'jour', 'boule'],
    idee: (p) => `Écris « o » et « u » : chacun a son bruit. Colle-les, ils font « ou ». ${p} cherche des « ou » dans une page de livre.` },
  'gph.digramme.oi': { nom: 'oi', mots: ['roi', 'toit', 'poire'],
    idee: (p) => `${p} cherche des « oi » dans une page de livre, et pose le doigt sur chacun.` },
  'gph.finale.muette': { nom: 'les lettres muettes', mots: ['petit', 'grand', 'tapis'],
    idee: (p) => `Pour trouver la lettre cachée, ${p} dit le mot pour une fille : « petit » devient « petite », et le t s’entend.` },
  'enc.pluriel.s': { nom: 'le s du pluriel', mots: ['chats', 'fleurs', 'amis'],
    idee: (p) => `Écris « le chat » et « les chats ». À l’oreille, « chat » ne change pas. Demande à ${p} ce qui change à l’écrit.` },
  'flu.liaison': { nom: 'les liaisons', mots: ['un ours', 'les oiseaux', 'un arbre'],
    idee: (p) => `Lis « les oiseaux » en appuyant sur le « z » qu’on entend. ${p} fait pareil avec « un ours ».` },
  'gph.rare.eau': { nom: 'eau', mots: ['bateau', 'gâteau', 'chapeau'],
    idee: (p) => `Avec ${p}, inventez une phrase avec le plus de « eau » possible : « Le gâteau est tombé du bateau. »` },
  'gph.rare.ill': { nom: 'ill', mots: ['fille', 'bille', 'famille'],
    idee: (p) => `« Ville » et « mille » sont à part : on y entend le l. ${p} cherche si « bille » se dit comme « ville » ou comme « fille ».` },
  'gph.rare.gn': { nom: 'gn', mots: ['agneau', 'champignon', 'ligne'],
    idee: (p) => `Dis « agneau » très lentement. ${p} écoute, puis essaie avec « ligne ».` },
  'gph.rare.ph': { nom: 'ph', mots: ['éléphant', 'phare', 'dauphin'],
    idee: (p) => `« ph » se lit comme « f ». ${p} dessine un phare ou un dauphin, et écrit son nom dessous.` },
  'gph.rare.ch-qu': { nom: 'ch et qu', mots: ['cheval', 'vache', 'quatre', 'musique'],
    idee: (p) => `« ch » fait chut, « qu » fait comme un k. Dis un mot : ${p} met un doigt sur la bouche s’il y a « ch ».` },
  'comp.consigne.simple': { nom: 'suivre une consigne', mots: [],
    idee: (p) => `Avant de commencer, ${p} redit la consigne avec ses mots.` },
  'comp.consigne.multiple': { nom: 'suivre une consigne en plusieurs parties', mots: [],
    idee: (p) => `Avec ${p}, compte sur tes doigts le nombre de choses à faire, puis commencez.` },
  'comp.litteral': { nom: 'trouver une réponse dans le texte', mots: [],
    idee: (p) => `Pose une question sur un livre du soir. ${p} montre du doigt la phrase où se trouve la réponse.` },
  'comp.inference': { nom: 'deviner ce que le texte ne dit pas', mots: [],
    idee: (p) => `Lis : « Léa met son bonnet et ses gants. » Demande à ${p} quel temps il fait, et à quoi ça se voit.` },
  'comp.chronologie': { nom: 'remettre une histoire dans l’ordre', mots: [],
    idee: (p) => `${p} raconte sa journée avec « d’abord », « puis » et « à la fin ».` },
  'comp.image': { nom: 'trouver l’image qui va avec la phrase', mots: [],
    idee: (p) => `Lis une phrase d’un livre en cachant l’image. ${p} dit ce qu’on va y voir, puis vous regardez.` },
  'comp.phrase.completee': { nom: 'compléter une phrase', mots: [],
    idee: (p) => `Lis une phrase en disant « hum » à la place d’un mot. ${p} propose deux mots, et garde celui qui va.` },
};

/** Une compétence qui se travaille sur des phrases entières, et non sur un son ou un mot. */
export const estDeLaComprehension = (competence: string): boolean => competence.startsWith('comp.');
export const majuscule = (texte: string): string => texte.charAt(0).toLocaleUpperCase('fr') + texte.slice(1);
