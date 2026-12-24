/**
 * Le titre du bandeau : ce qu'on vient FAIRE dans ce lieu (T88). Accepté par le parent le 24 décembre 2026
 * à la place des titres d'atelier (« Attrape les éléments demandés. », « Pars de l'épingle. »).
 *
 * La règle du moment (quel son, quelle question) reste écrite à côté du jeu : ici, jamais la réponse.
 * Une donnée par habillage, puis un repli par moteur.
 */
const PAR_LIEU: Readonly<Record<string, string>> = {
  'clairiere.lucioles': 'Attrape les lucioles.',
  'foret.feuilles': 'Remplis le nid de feuilles.',
  'marais.poissons': 'Va à la pêche.',
  'volcan.etoiles-filantes': 'Attrape les étoiles.',
  'clairiere.luciole': 'Guide la luciole dans la nuit.',
  'galeries.cristal': 'Prends la lampe de Roc.',
  'marais.orage': 'Fais de la lumière dans l’orage.',
  'clairiere.paniers': 'Remplis les paniers.',
  'foret.souche': 'Donne à manger aux animaux.',
  'galeries.grottes': 'Nourris les bêtes des grottes.',
  'marais.grenouilles': 'Nourris les grenouilles.',
  'volcan.wagons': 'Charge les wagons du train.',
  'cite.rayonnages': 'Range les livres.',
  'galeries.stalagmites': 'Pose les syllabes sur les pierres.',
  'marais.ponton': 'Répare le ponton avec les syllabes.',
  'volcan.train': 'Accroche les wagons du mot.',
  'clairiere.collier': 'Enfile les perles du mot.',
  'cite.enseigne': 'Écris le nom avec les syllabes.',
  'marais.nenuphars': 'Aide la grenouille à rentrer chez elle.',
  'clairiere.lianes': 'Aide Gobi à passer de liane en liane.',
  'foret.pas-japonais': 'Aide Gobi à passer de pierre en pierre.',
  'volcan.coulee': 'Aide Gobi à passer la lave.',
  'galeries.passage': 'Aide Gobi à passer entre les rochers.',
  'cite.ponts': 'Aide Gobi à passer le pont.',
  'galeries.pierre': 'Réveille les dessins de pierre.',
  'galeries.veine': 'Réveille les dessins de pierre.',
  'foret.buee': 'Écris dans la buée.',
  'volcan.sable': 'Écris dans le sable.',
  'cite.pellicule': 'Monte le film, puis regarde-le.',
  'cite.vitrail': 'Range l’histoire, puis regarde-la.',
  'galeries.frise': 'Range l’histoire, puis regarde-la.',
  'volcan.fresque': 'Range l’histoire, puis regarde-la.',
};

const PAR_MOTEUR: Readonly<Record<string, string>> = {
  assemble: 'Pose les syllabes pour écrire le mot.',
  attrape: 'Attrape les bons mots.',
  chemin: 'Suis le bon chemin.',
  chrono: 'Range les images dans l’ordre.',
  colorie: 'Lis, prends la couleur, puis touche le dessin.',
  eclair: 'Lis les mots dans le noir.',
  grave: 'Trouve les lettres du mot.',
  histoire: 'Lis, réponds, et l’histoire se joue.',
  phrase: 'Construis la phrase. Elle prend vie !',
  place: 'Place chaque dessin au bon endroit.',
  trace: 'Trace la lettre avec ton doigt.',
  tri: 'Range chaque mot au bon endroit.',
};

export const TITRES_DU_LIEU: readonly string[] = [...Object.values(PAR_LIEU), ...Object.values(PAR_MOTEUR)];

/** `consigne` : la phrase de l'exercice. Elle s'affiche telle quelle quand le jeu n'a pas de titre à lui. */
export function titreDuLieu(moteur: string, habillage: string, exercice: string, consigne: string): string {
  // T47 : « Trouve les paires » ne disait pas POURQUOI deux mots vont ensemble. La règle s'affiche ;
  // dans cet exercice-ci, la phrase donnait les réponses.
  if (exercice === 'galeries-echos-paires-01') return 'Relie les mots comme « bain » et « pain ».';
  // T63 : « il n'y a que du texte […] il faut changer l'intitulé ».
  if (moteur === 'chrono' && /phrases/u.test(consigne)) return 'Range les phrases dans l’ordre de l’histoire.';
  // T83 : ces phrases-là se lisent, se cachent, puis se refont.
  if (moteur === 'phrase' && /cache/u.test(consigne)) return consigne;
  return PAR_LIEU[habillage] ?? PAR_MOTEUR[moteur] ?? consigne;
}
