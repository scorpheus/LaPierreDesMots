/**
 * CE QUE L'ENFANT LIT SUR LES CHEMINS, dans le cadre du français (parent, 23 déc. 2026 : « il faut
 * quand même mettre les règles et ce qu'on doit faire […] cohérent par rapport aux exercices en
 * français aussi »).
 *
 *   - `consigne` : en haut, ce qu'on fait dans cette sorte d'exercice ;
 *   - `regle` : la règle du moment (T30), en jaune vif près de ce qu'on touche ; elle suit l'étape ;
 *   - `aide` : la phrase de Gobi au premier appui, avec un dessin ; au deuxième, la réponse est
 *     entourée de bleu (T42) ;
 *   - `refus` : ce qui ne va pas, dit par Gobi pendant que la scène le montre. Jamais un reproche.
 *
 * Mots contrôlés : tests/unitaires/mathematiques/chemins-phrases.test.ts.
 */
import { CASSER, COMPTE_FACES, chiffresDe, prochainGeste, resultatEgalite } from './partie.js';
import { cotesPareils, sommetsDe, suivreProgramme } from './figures.js';
import { PREMIER_SCHEMA } from './histoires.js';
import type { ExerciceChemin, ExerciceDe, Indice, LieuDuPlan, TypeExerciceChemin } from './types.js';

/** 1200 → « 12 € », 380 → « 3 € 80 », 50 → « 50 c ». */
export function texteMontant(centimes: number): string {
  const euros = Math.floor(centimes / 100), reste = centimes % 100;
  if (reste === 0) return `${String(euros)} €`;
  return euros === 0 ? `${String(reste)} c` : `${String(euros)} € ${String(reste).padStart(2, '0')}`;
}
export function texteHeure(instant: number): string {
  const minutes = instant % 60;
  return `${String(Math.floor(instant / 60))} h${minutes === 0 ? '' : ` ${String(minutes).padStart(2, '0')}`}`;
}
export const textePoids = (grammes: number): string =>
  grammes % 1000 === 0 ? `${String(grammes / 1000)} kg` : `${String(grammes)} g`;
/** 45 → « 45 minutes », 90 → « 1 heure 30 », 120 → « 2 heures ». */
export function texteDuree(minutes: number): string {
  const heures = Math.floor(minutes / 60), reste = minutes % 60;
  if (heures === 0) return `${String(reste)} minutes`;
  return `${String(heures)} heure${heures > 1 ? 's' : ''}${reste === 0 ? '' : ` ${String(reste)}`}`;
}
/** Une graduation sous la monnaie à rendre, en centimes : assez fine pour tomber juste, assez large pour se voir. */
export const pasDeMonnaie = (e: { readonly donne: number; readonly prix: number }): number =>
  (e.donne - e.prix) % 100 === 0 ? 100 : (e.donne - e.prix) % 50 === 0 ? 50 : 10;
const signeLu = (signe: '+' | '-'): string => (signe === '+' ? '+' : '−');
const texteParts = (parts: number, total: number): string => `${String(parts)} part${parts > 1 ? 's' : ''} sur ${String(total)}`;

const CONSIGNES: Readonly<Record<TypeExerciceChemin, string>> = {
  pierres: 'Calcule pour traverser la rivière.',
  'pierre-vide': 'Écris le nombre sur la pierre.',
  pose: 'Calcule en colonnes.',
  pont: 'Répare le pont.',
  porte: 'Ouvre la porte avec le bon nombre.',
  payer: 'Paie avec les pièces et les billets.',
  panier: 'Choisis deux objets.',
  rendre: 'Rends la monnaie à Filou.',
  'lire-heure': 'Lis l’heure.',
  regler: 'Mets l’horloge à l’heure.',
  voyage: 'Trouve l’heure d’arrivée.',
  graines: 'Compte les graines et écris le nombre.',
  pancartes: 'Range les nombres.',
  recoltes: 'Montre les récoltes avec des barres.',
  charrettes: 'Compte tous les sacs.',
  partage: 'Mets le même nombre de sacs partout.',
  parts: 'Trouve la bonne tarte.',
  scie: 'Bouche le trou du mur.',
  clous: 'Finis le rectangle.',
  balance: 'Mets la balance droite.',
  formes: 'Regarde bien les côtés et les coins.',
  equerre: 'Un angle droit, c’est le coin d’un carré.',
  points: 'Fais le même dessin.',
  peindre: 'Peins toutes les faces.',
  portrait: 'Un seul reste à la fin.',
  miroir: 'Le trait rouge est un miroir.',
  maison: 'Cherche la maison de Gobi.',
  guider: 'Gobi va à la maison.',
  croiser: 'Lis le tableau de l’école.',
  empiler: 'Compte tous les cubes.',
  'lire-barres': 'Lis les récoltes du jardin.',
  histoire: 'Lis l’histoire.',
  casser: 'Calcule en colonnes.',
  ranger: 'Range du plus petit au plus grand.',
  pairs: 'Les nombres pairs vont deux par deux.',
  lettres: 'Lis le nombre écrit en lettres.',
  boites: 'Range les billes dans les boîtes.',
  comparer: 'Chaque tarte est en parts égales.',
  metres: '1 mètre, c’est 100 centimètres.',
  milieu: 'Coupe la planche en deux parts égales.',
  perimetre: 'Fais le tour du champ.',
};
export const consigneChemin = (type: TypeExerciceChemin): string => CONSIGNES[type];

/** Les nombres de la colonne `rang` (0 : unités) d'une addition posée, et la retenue qui y arrive. */
export function colonnePose(e: { readonly a: number; readonly b: number }, rang: number): { readonly a: number; readonly b: number; readonly retenue: 0 | 1 } {
  const p = 10 ** rang;
  return { a: Math.floor(e.a / p) % 10, b: Math.floor(e.b / p) % 10, retenue: (e.a % p) + (e.b % p) >= p && rang > 0 ? 1 : 0 };
}

/** La colonne du moment d'une soustraction posée, après la dizaine cassée. */
export function colonneCasser(e: ExerciceDe<'casser'>, poses: readonly number[]): { readonly aCasser: boolean; readonly cassee: boolean; readonly rang: number; readonly unites: number; readonly dizaines: number } {
  const faut = e.a % 10 < e.b % 10, cassee = poses.includes(CASSER);
  return { aCasser: faut && !cassee, cassee, rang: Math.min(1, poses.length - (cassee ? 1 : 0)), unites: e.a % 10 + (cassee ? 10 : 0), dizaines: Math.floor(e.a / 10) - (cassee ? 1 : 0) };
}
const DU_LIEU: Readonly<Record<LieuDuPlan, readonly [de: string, le: string]>> = {
  arbre: ['de l’arbre', 'l’arbre'], école: ['de l’école', 'l’école'], pont: ['du pont', 'le pont'], moulin: ['du moulin', 'le moulin'],
};
const RELATIONS = { gauche: 'à gauche', droite: 'à droite', dessus: 'au-dessus', dessous: 'en dessous' } as const;
export const QUI_VIENT = ['filles', 'garçons'] as const;
export const COMMENT = ['à pied', 'à vélo', 'en bus'] as const;
const pluriel = (objet: string): string => `${objet}s`;
/** Chaque indice se comprend seul : il dit qui enlever. Puis l'aide de Gobi. */
const INDICES: Readonly<Record<Indice, readonly [regle: string, aide: string]>> = {
  cotes: ['Enlève celui qui n’a pas de côté.', 'Cherche celui qui est tout rond.'],
  quatre: ['Enlève celui qui n’a pas 4 côtés.', 'Compte les côtés de chacun.'],
  pareils: ['Enlève celui qui a des côtés plus longs.', 'Cherche deux grands côtés et deux petits.'],
  'pas-pareils': ['Enlève celui qui a 4 côtés pareils.', 'Regarde bien les côtés de chacun.'],
  droits: ['Enlève celui qui n’a pas d’angle droit.', 'Un angle droit, c’est le coin d’un carré.'],
  'sans-droit': ['Enlève celui qui a 4 angles droits.', 'Un angle droit, c’est le coin d’un carré.'],
  plate: ['Enlève celui qui n’a pas de face plate.', 'Cherche celui qui est tout rond.'],
  'roule-pas': ['Enlève celui qui peut rouler.', 'Cherche celui qui a un côté rond.'],
  six: ['Enlève celui qui n’a pas 6 faces.', 'Compte aussi les faces cachées.'],
  carres: ['Enlève celui qui a des faces plus longues.', 'Cherche celui qui n’a pas que des carrés.'],
  pointe: ['Enlève celui qui n’a pas de pointe.', 'La pointe est tout en haut.'],
  'sans-pointe': ['Enlève celui qui a une pointe.', 'La pointe est tout en haut.'],
};
const indiceCourant = (e: ExerciceDe<'portrait'>, rang: number): Indice => e.indices[Math.min(rang, e.indices.length - 1)]!;

const CHIFFRE_SUIVANT = 'Écris le chiffre suivant.';

/** La règle du moment. `poses` : les gestes déjà acceptés, elle change avec eux. */
export function regleDuMomentChemin(e: ExerciceChemin, poses: readonly number[]): string {
  const rang = poses.length;
  switch (e.type) {
    case 'pierres': return 'Touche la pierre du bon résultat.';
    case 'pierre-vide':
      if (rang > 0) return CHIFFRE_SUIVANT;
      return e.trou === 1 ? 'Trouve le nombre qui manque.' : `Combien font ${String(e.a)} ${signeLu(e.signe)} ${String(e.b)} ?`;
    case 'pose': {
      // Le dernier geste posé, la règle reste celle de la dernière colonne.
      const colonne = Math.min(rang, chiffresDe(e.a + e.b).length - 1);
      const { a, b, retenue } = colonnePose(e, colonne);
      return `${['D’abord les unités', 'Puis les dizaines', 'Puis les centaines'][colonne]!} : ${retenue === 1 ? '1 + ' : ''}${String(a)} + ${String(b)}.`;
    }
    case 'pont': return `Touche la planche qui va de ${String(e.a)} à ${String(e.a + e.reste)}.`;
    case 'porte': return rang > 0 ? CHIFFRE_SUIVANT : `Combien font ${String(e.a)} + ${String(e.b)} ?`;
    case 'payer': return `Donne juste ${texteMontant(e.prix)}.`;
    case 'panier': return `Les deux prix font ${String(e.budget)} € en tout.`;
    case 'rendre': return `Va de ${texteMontant(e.prix)} jusqu’à ${texteMontant(e.donne)}.`;
    case 'lire-heure': return e.instant >= 780 ? 'C’est après midi. Quelle heure est-il ?' : 'Quelle heure est-il ?';
    case 'regler': {
      const minutes = e.instant % 60;
      return rang === 0 ? `Où va la petite aiguille pour ${String(Math.floor(e.instant / 60))} h ?`
        : `Où va la grande aiguille pour ${String(minutes)} minute${minutes === 0 ? '' : 's'} ?`;
    }
    case 'voyage': return `Le train part à ${texteHeure(e.instant)} et roule ${texteDuree(e.duree)}.`;
    case 'graines': return rang > 0 ? CHIFFRE_SUIVANT : 'Un sac, c’est 100. Une caisse, c’est 10.';
    case 'pancartes': return `Touche la place de ${String(e.cible)}.`;
    case 'recoltes': return `Monte la barre jusqu’à ${String(e.valeurs[Math.min(rang, e.valeurs.length - 1)]![1])}.`;
    case 'charrettes': return rang > 0 ? CHIFFRE_SUIVANT : `${String(e.charrettes)} fois ${String(e.sacs)} sacs, combien en tout ?`;
    case 'partage': return `Partage ${String(e.total)} sacs. Combien par charrette ?`;
    case 'parts': {
      const [parts, total] = e.choix[0]!;
      return e.somme === undefined ? `Touche la tarte avec ${texteParts(parts, total)}.`
        : `${texteParts(e.somme[0], total)}, plus ${texteParts(e.somme[1], total)}.`;
    }
    case 'scie': return `Touche la règle pour couper ${String(e.longueur)} cm.`;
    case 'clous': return 'Touche le dernier coin.';
    case 'balance': return `Pose juste ${textePoids(e.cible)}.`;
    case 'formes': return { carre: 'Touche tous les carrés.', rectangle: 'Touche tous les rectangles.', 'triangle-droit': 'Touche les triangles avec un angle droit.', 'quatre-cotes': 'Touche les formes qui ont 4 côtés.' }[e.cible];
    case 'equerre': return 'Touche l’angle droit.';
    case 'points': return rang === 0 ? 'Pars du point rouge. Touche le prochain coin.' : rang < e.points.length - 1 ? 'Touche le prochain coin du dessin.' : 'Reviens au point rouge pour finir.';
    case 'peindre': return prochainGesteDeCompte(e, poses) ? 'Combien de faces en tout ?' : 'Touche une face blanche, puis tourne.';
    case 'portrait': return INDICES[indiceCourant(e, rang)][0];
    case 'miroir': return 'Peins le même dessin de l’autre côté.';
    case 'maison': return e.relation === 'entre' ? `Touche la maison entre ${DU_LIEU[e.lieux[0]![1]][1]} et ${DU_LIEU[e.lieux[1]![1]][1]}.`
      : `Touche la maison ${RELATIONS[e.relation]} ${DU_LIEU[e.lieux[e.de]![1]][0]}.`;
    case 'guider': return 'Pose les flèches, puis touche « En route ! ».';
    case 'croiser': return `Combien de ${QUI_VIENT[e.colonne]!} viennent ${COMMENT[e.ligne]!} ?`;
    case 'empiler': return rang > 0 ? CHIFFRE_SUIVANT : 'Combien de cubes, même les cubes cachés ?';
    case 'lire-barres': {
      if (e.question === 'plus') return 'Touche la plus grande barre.';
      if (e.question === 'moins') return 'Touche la plus petite barre.';
      if (rang > 0) return CHIFFRE_SUIVANT;
      const [un, deux] = e.de.map((i) => pluriel(e.valeurs[i]![0])) as [string, string];
      return e.question === 'combien' ? `Combien de ${un} y a-t-il ?` : `Combien de ${un} de plus que de ${deux} ?`;
    }
    case 'histoire': return rang === 0 ? 'Quel dessin va avec l’histoire ?' : rang === 1 ? 'Trouve le nombre qui manque.' : CHIFFRE_SUIVANT;
    case 'casser': {
      const c = colonneCasser(e, poses);
      if (c.aCasser) return `${String(e.a % 10)}, c’est moins que ${String(e.b % 10)}. Casse une dizaine.`;
      return c.rang === 0 ? `D’abord les unités : ${String(c.unites)} − ${String(e.b % 10)}.` : `Puis les dizaines : ${String(c.dizaines)} − ${String(Math.floor(e.b / 10))}.`;
    }
    case 'ranger': return e.unite === 'g' ? (rang === 0 ? 'Touche le plus petit poids.' : 'Touche le plus petit poids qui reste.') : rang === 0 ? 'Touche le plus petit nombre.' : 'Touche le plus petit qui reste.';
    case 'pairs': return e.cible === 'pair' ? 'Touche tous les nombres pairs.' : 'Touche tous les nombres impairs.';
    case 'lettres': return rang > 0 ? CHIFFRE_SUIVANT : 'Écris ce nombre avec des chiffres.';
    case 'boites': return rang > 0 ? CHIFFRE_SUIVANT : `${String(e.total)} billes : combien de boîtes de ${String(e.par)} ?`;
    case 'comparer': return 'Touche la plus grande part de tarte.';
    case 'metres': return rang > 0 ? CHIFFRE_SUIVANT : `Combien de centimètres font ${texteMetres(e)} ?`;
    case 'milieu': return 'Touche le milieu de la planche.';
    case 'perimetre': return rang > 0 ? CHIFFRE_SUIVANT : 'Combien de mètres pour tout le tour ?';
  }
}

export const texteMetres = (e: { readonly metres: number; readonly cm: number }): string => `${String(e.metres)} m${e.cm === 0 ? '' : ` ${String(e.cm)} cm`}`;
/** Toutes les faces sont peintes : il reste à dire combien. */
const prochainGesteDeCompte = (e: ExerciceDe<'peindre'>, poses: readonly number[]): boolean => prochainGeste(e, poses)! >= COMPTE_FACES || prochainGeste(e, poses) === null;

export const AIDE_ENTOUREE = 'Touche ce qui est entouré de bleu.';

export function aideChemin(e: ExerciceChemin, poses: readonly number[]): string {
  switch (e.type) {
    case 'pierres':
    case 'pierre-vide':
      if (e.signe === '-') return 'Compte ce qui reste sur le dessin.';
      if (e.trou === 1) return 'Compte ce qui manque sur le dessin.';
      if (e.a > 10 && e.b % 10 === 9) return `Ajoute ${String(e.b + 1)}, puis enlève 1.`;
      return e.a <= 20 && e.b <= 10 && resultatEgalite(e) >= 10 ? 'Fais d’abord 10, puis ajoute le reste.' : 'Compte les dizaines, puis les unités.';
    case 'pose': return 'Compte les ronds. Dix ronds font une dizaine.';
    case 'pont': return e.a + e.reste > 20 ? 'Compte les traits de 10 en 10.' : 'Compte les traits jusqu’au bout.';
    case 'porte': return 'Compte les ronds jaunes, puis les ronds bleus.';
    case 'payer': return e.prix < 500 ? 'Commence par la plus grande pièce.' : 'Commence par le plus grand billet.';
    case 'panier': return 'Prends l’objet en bleu, puis cherche l’autre.';
    case 'rendre': return `Un trait, c’est ${texteMontant(pasDeMonnaie(e))}. Compte jusqu’au bout.`;
    case 'lire-heure': return e.instant >= 780 ? `Après midi, ${String(Math.floor(e.instant / 60) - 12)} h devient ${String(Math.floor(e.instant / 60))} h.`
      : e.instant % 5 === 0 ? 'La petite aiguille montre l’heure.' : 'Un petit trait, c’est 1 minute.';
    case 'regler': return poses.length === 0 ? (e.instant >= 780 ? `${String(Math.floor(e.instant / 60))} h, c’est ${String(Math.floor(e.instant / 60) - 12)} h après midi.` : 'La petite aiguille montre l’heure.') : 'D’un nombre à l’autre, il y a 5 minutes.';
    case 'voyage': return e.duree >= 60 && e.duree % 60 > 0 ? `Ajoute 1 heure, puis ${String(e.duree % 60)} minutes.` : e.duree >= 60 ? 'La petite aiguille avance, pas la grande.' : 'Avance la grande aiguille sur la partie jaune.';
    case 'graines': return 'Ajoute les nombres de droite.';
    case 'pancartes': return `On avance de ${String(e.pas)} en ${String(e.pas)}.`;
    case 'recoltes': return 'Suis la ligne bleue.';
    case 'charrettes': return `Compte de ${String(e.sacs)} en ${String(e.sacs)}.`;
    case 'partage': return 'Mets 2 sacs partout, puis continue.';
    case 'parts': return `Coupe la tarte en ${String(e.choix[0]![1])} parts égales.`;
    case 'scie': return 'Compte depuis le bout de la planche.';
    case 'clous': return 'Un rectangle a quatre coins droits.';
    case 'balance': return e.cible % 1000 === 0 ? '1 kg, c’est 1 000 g.' : 'Commence par le plus gros poids.';
    case 'formes': return { carre: '4 côtés pareils et 4 angles droits.', rectangle: '4 angles droits, même quand il tourne.', 'triangle-droit': 'Le petit carré noir montre un angle droit.', 'quatre-cotes': 'Compte les côtés, un par un.' }[e.cible];
    case 'equerre': return 'L’équerre bleue touche les deux traits.';
    case 'points': return 'Compte les points le long du trait bleu.';
    case 'peindre': return prochainGesteDeCompte(e, poses) ? 'Chaque face porte un nombre. Tourne pour voir.' : 'Tourne-le pour voir les faces cachées.';
    case 'portrait': return INDICES[indiceCourant(e, poses.length)][1];
    case 'miroir': return 'Compte les cases jusqu’au trait rouge.';
    case 'maison': return { gauche: 'La flèche bleue montre la gauche.', droite: 'La flèche bleue montre la droite.', dessus: 'Au-dessus, c’est plus haut.', dessous: 'En dessous, c’est plus bas.', entre: 'Entre les deux, c’est au milieu.' }[e.relation];
    case 'guider': return 'Suis les points bleus. Gobi va vers son nez.';
    case 'croiser': return 'Regarde où les bandes bleues se croisent.';
    case 'empiler': return 'Le nombre dit combien de cubes dans la tour.';
    case 'lire-barres': return e.question === 'combien' ? 'Suis la ligne bleue.' : e.question === 'ecart' ? 'Compte ce qui dépasse, en bleu.' : 'Regarde le haut des barres.';
    case 'histoire': return poses.length === 0 ? 'Lis encore les mots en bleu.' : 'Le calcul est écrit en bleu.';
    case 'casser': return colonneCasser(e, poses).aCasser ? `Touche le ${String(Math.floor(e.a / 10))} des dizaines.` : 'Compte les cubes qui restent.';
    case 'ranger': return Math.max(...e.nombres) < 100 ? 'Regarde d’abord les dizaines, en bleu.' : 'Regarde d’abord les centaines, en bleu.';
    case 'pairs': return e.cible === 'pair' ? 'À la fin, il y a 0, 2, 4, 6 ou 8.' : 'À la fin, il y a 1, 3, 5, 7 ou 9.';
    case 'lettres': return e.nombre >= 100 ? 'Cherche d’abord les centaines, en bleu.' : 'Ajoute les nombres écrits en bleu.';
    case 'boites': return `Dans une boîte, il y a ${String(e.par)} billes.`;
    case 'comparer': return 'Regarde bien les tartes.';
    case 'metres': return `${String(e.metres)} m, c’est ${String(e.metres * 100)} cm. Ajoute le reste.`;
    case 'milieu': return 'Il faut le même nombre de chaque côté.';
    case 'perimetre': return 'Ajoute les 4 côtés.';
  }
}

/** Pourquoi cette forme ne va pas : une chose vraie, qu'il peut vérifier sur le dessin. */
function refusForme(e: ExerciceDe<'formes'>, rang: number): string {
  const [f] = e.figures[rang] ?? e.figures[0]!, cotes = sommetsDe(f).length;
  if (cotes === 0) return 'C’est rond, sans côté.';
  if (e.cible === 'triangle-droit') return cotes === 3 ? 'Ce triangle n’a pas d’angle droit.' : `Un triangle a 3 côtés. Ici, il y en a ${String(cotes)}.`;
  if (cotes !== 4) return `Il a ${String(cotes)} côtés.`;
  return e.cible === 'carre' && !cotesPareils(f) ? 'Ses côtés ne sont pas tous pareils.' : 'Ses angles ne sont pas droits.';
}

const PAS_CE_CHIFFRE = 'Ce n’est pas ce chiffre. Compte encore.';

/** `essai` : tout ce qui était posé, geste refusé compris ; `poses` : ce qui reste acquis. */
export function refusChemin(e: ExerciceChemin, essai: readonly number[], poses: readonly number[]): string {
  const valeur = essai[essai.length - 1]!;
  switch (e.type) {
    case 'pierres': return 'La pierre coule. Calcule encore.';
    case 'pose': return 'Ce n’est pas ce chiffre. Compte la colonne jaune.';
    case 'pont': return valeur < e.reste ? 'La planche est trop courte.' : 'La planche est trop longue.';
    case 'pierre-vide':
    case 'porte':
    case 'graines':
    case 'charrettes': return PAS_CE_CHIFFRE;
    case 'payer':
    case 'rendre': return 'C’est trop. Prends plus petit.';
    case 'panier': return `Cela fait ${String(essai.reduce((s, i) => s + e.articles[i]![1], 0))} €. Il faut ${String(e.budget)} €.`;
    // La même place sur le cadran, mais le matin : l'aiguille orange ne montrerait rien.
    case 'lire-heure': return e.instant - valeur === 720 ? `${texteHeure(valeur)}, c’est le matin. Ajoute 12.` : 'Ta réponse est en orange. Regarde les aiguilles.';
    case 'regler': return poses.length === 0 ? `Ici, c’est ${String(e.instant >= 780 && valeur < 12 ? valeur + 12 : valeur)} h.` : `Ici, c’est ${String((valeur * 5) % 60)} minutes.`;
    case 'voyage': return valeur < e.duree ? 'Le train s’arrête trop tôt.' : 'Le train va trop loin.';
    case 'pancartes': return `Ici, c’est la place de ${String(e.debut + valeur * e.pas)}.`;
    case 'recoltes': return `Ici, la barre monte à ${String(valeur * e.pas)}.`;
    case 'partage': return valeur * e.charrettes > e.total ? 'Il manque des sacs.' : 'Il reste des sacs par terre.';
    case 'parts': return `Cette tarte montre ${texteParts(...(e.choix[valeur] ?? e.choix[0]!))}.`;
    case 'scie': return valeur - e.debut < e.longueur ? 'La planche est trop courte.' : 'La planche est trop longue.';
    case 'clous': return 'Les coins ne sont pas droits.';
    case 'balance': return 'C’est trop lourd. Prends plus petit.';
    case 'formes': return refusForme(e, valeur);
    case 'equerre': return (e.angles[valeur]?.[1] ?? 0) < 90 ? 'Cet angle est plus petit que l’équerre.' : 'Cet angle est plus grand que l’équerre.';
    case 'points': return 'Ce n’est pas ce point. Regarde le modèle.';
    case 'peindre': return 'Ce n’est pas ce nombre. Tourne et compte.';
    case 'portrait': return 'Celui-là reste. Cherche encore.';
    case 'miroir': return 'Cette case reste blanche. Regarde en face.';
    case 'maison': return 'Ce n’est pas cette maison. Regarde le plan.';
    case 'guider': return poses.length === 0 ? 'Pose d’abord des flèches.' : suivreProgramme(e, poses).issue === 'mur' ? 'Gobi ne passe pas. Change la flèche orange.' : 'Gobi s’arrête avant la maison. Continue.';
    case 'croiser': return `Ici, ce sont les ${QUI_VIENT[valeur % 2] ?? QUI_VIENT[0]} ${COMMENT[Math.floor(valeur / 2)] ?? COMMENT[0]}.`;
    case 'empiler': return 'Ce n’est pas ce chiffre. Il y a des cubes cachés.';
    case 'lire-barres': return e.question === 'plus' ? 'Il y a une barre plus haute.' : e.question === 'moins' ? 'Il y a une barre plus petite.' : PAS_CE_CHIFFRE;
    case 'histoire': return poses.length === 0 && valeur >= PREMIER_SCHEMA ? 'Ce dessin va avec une autre histoire.' : 'Ce n’est pas ce chiffre. Calcule encore.';
    case 'casser': return colonneCasser(e, poses).aCasser ? 'Il manque des unités. Casse une dizaine.' : PAS_CE_CHIFFRE;
    case 'ranger': return e.unite === 'g' ? `Il y a plus petit que ${String(valeur)} g.` : `Il y a plus petit que ${String(valeur)}.`;
    case 'pairs': { const n = e.nombres[valeur] ?? 0; return `À la fin, il y a ${String(n % 10)}. ${String(n)} est ${n % 2 === 0 ? 'pair' : 'impair'}.`; }
    case 'lettres': return 'Ce n’est pas ce chiffre. Lis encore.';
    case 'boites': return e.total % e.par === 0 ? PAS_CE_CHIFFRE : 'Compte aussi les billes qui restent.';
    case 'comparer': { const [p, t] = e.choix[valeur] ?? e.choix[0]!; return `${texteParts(p, t)}, c’est moins.`; }
    case 'metres': return PAS_CE_CHIFFRE;
    case 'milieu': return 'Les deux parts ne sont pas égales.';
    case 'perimetre': return 'Ce n’est pas ce chiffre. Compte les 4 côtés.';
  }
}

/** Ce qui reste à prendre, jamais ce qui a manqué. */
export const phraseResteEtoiles = (nombre: number): string => `Il reste ${String(nombre)} étoile${nombre > 1 ? 's' : ''}.`;
export const phraseJouerPierre = (numero: number): string => `Jouer la pierre ${String(numero)}`;

export const PHRASES_VALLEE = {
  choisir: 'Choisis ton chemin.',
  jouer: 'Touche la pierre jaune pour jouer.',
  fini: 'Bravo ! Choisis une pierre pour jouer encore.',
  cheminFini: 'Bravo ! Tu as fini tout le chemin.',
  toutesLesEtoiles: 'Bravo ! Tu as toutes les étoiles.',
  autresNombres: 'Joue encore avec d’autres nombres.',
  jouerEncore: 'Jouer encore',
  autreChemin: 'Un autre chemin',
  suite: 'La suite',
  debut: 'Le début',
  toutEnlever: 'Enlève tout',
  juste: 'Bien joué !',
  sansAide: 'Tu as tout trouvé tout seul. Bravo !',
  bravo: 'Bravo !',
} as const;
