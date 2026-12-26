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
import { chiffresDe, resultatEgalite } from './partie.js';
import type { ExerciceChemin, TypeExerciceChemin } from './types.js';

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
};
export const consigneChemin = (type: TypeExerciceChemin): string => CONSIGNES[type];

/** Les nombres de la colonne `rang` (0 : unités) d'une addition posée, et la retenue qui y arrive. */
export function colonnePose(e: { readonly a: number; readonly b: number }, rang: number): { readonly a: number; readonly b: number; readonly retenue: 0 | 1 } {
  const p = 10 ** rang;
  return { a: Math.floor(e.a / p) % 10, b: Math.floor(e.b / p) % 10, retenue: (e.a % p) + (e.b % p) >= p && rang > 0 ? 1 : 0 };
}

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
      return `${colonne === 0 ? 'D’abord les unités' : 'Puis les dizaines'} : ${retenue === 1 ? '1 + ' : ''}${String(a)} + ${String(b)}.`;
    }
    case 'pont': return `Touche la planche qui va de ${String(e.a)} à ${String(e.a + e.reste)}.`;
    case 'porte': return rang > 0 ? CHIFFRE_SUIVANT : `Combien font ${String(e.a)} + ${String(e.b)} ?`;
    case 'payer': return `Donne juste ${texteMontant(e.prix)}.`;
    case 'panier': return `Les deux prix font ${String(e.budget)} € en tout.`;
    case 'rendre': return `Va de ${texteMontant(e.prix)} jusqu’à ${texteMontant(e.donne)}.`;
    case 'lire-heure': return 'Quelle heure est-il ?';
    case 'regler': {
      const minutes = e.instant % 60;
      return rang === 0 ? `Où va la petite aiguille pour ${String(Math.floor(e.instant / 60))} h ?`
        : `Où va la grande aiguille pour ${String(minutes)} minute${minutes === 0 ? '' : 's'} ?`;
    }
    case 'voyage': return `Le train part à ${texteHeure(e.instant)} et roule ${e.duree === 60 ? '1 heure' : `${String(e.duree)} minutes`}.`;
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
  }
}

export const AIDE_ENTOUREE = 'Touche ce qui est entouré de bleu.';

export function aideChemin(e: ExerciceChemin, poses: readonly number[]): string {
  switch (e.type) {
    case 'pierres':
    case 'pierre-vide':
      if (e.signe === '-') return 'Compte ce qui reste sur le dessin.';
      if (e.trou === 1) return 'Compte ce qui manque sur le dessin.';
      return e.a <= 20 && e.b <= 10 && resultatEgalite(e) >= 10 ? 'Fais d’abord 10, puis ajoute le reste.' : 'Compte les dizaines, puis les unités.';
    case 'pose': return 'Compte les ronds. Dix ronds font une dizaine.';
    case 'pont': return e.a + e.reste > 20 ? 'Compte les traits de 10 en 10.' : 'Compte les traits jusqu’au bout.';
    case 'porte': return 'Compte les ronds jaunes, puis les ronds bleus.';
    case 'payer': return e.prix < 500 ? 'Commence par la plus grande pièce.' : 'Commence par le plus grand billet.';
    case 'panier': return 'Prends l’objet en bleu, puis cherche l’autre.';
    case 'rendre': return 'Un trait, c’est 1 €. Compte jusqu’au bout.';
    case 'lire-heure': return 'La petite aiguille montre l’heure.';
    case 'regler': return poses.length === 0 ? 'La petite aiguille montre l’heure.' : 'D’un nombre à l’autre, il y a 5 minutes.';
    case 'voyage': return 'Avance la grande aiguille sur la partie jaune.';
    case 'graines': return 'Ajoute les nombres de droite.';
    case 'pancartes': return `On avance de ${String(e.pas)} en ${String(e.pas)}.`;
    case 'recoltes': return 'Suis la ligne bleue.';
    case 'charrettes': return `Compte de ${String(e.sacs)} en ${String(e.sacs)}.`;
    case 'partage': return 'Mets 2 sacs partout, puis continue.';
    case 'parts': return `Coupe la tarte en ${String(e.choix[0]![1])} parts égales.`;
    case 'scie': return 'Compte depuis le bout de la planche.';
    case 'clous': return 'Un rectangle a quatre coins droits.';
    case 'balance': return e.cible % 1000 === 0 ? '1 kg, c’est 1 000 g.' : 'Commence par le plus gros poids.';
  }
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
    case 'lire-heure': return 'Ta réponse est en orange. Regarde les aiguilles.';
    case 'regler': return poses.length === 0 ? `Ici, c’est ${String(valeur)} h.` : `Ici, c’est ${String((valeur * 5) % 60)} minutes.`;
    case 'voyage': return valeur < e.duree ? 'Le train s’arrête trop tôt.' : 'Le train va trop loin.';
    case 'pancartes': return `Ici, c’est la place de ${String(e.debut + valeur * e.pas)}.`;
    case 'recoltes': return `Ici, la barre monte à ${String(valeur * e.pas)}.`;
    case 'partage': return valeur * e.charrettes > e.total ? 'Il manque des sacs.' : 'Il reste des sacs par terre.';
    case 'parts': return `Cette tarte montre ${texteParts(...(e.choix[valeur] ?? e.choix[0]!))}.`;
    case 'scie': return valeur - e.debut < e.longueur ? 'La planche est trop courte.' : 'La planche est trop longue.';
    case 'clous': return 'Les coins ne sont pas droits.';
    case 'balance': return 'C’est trop lourd. Prends plus petit.';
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
  toutEnlever: 'Enlève tout',
  juste: 'Bien joué !',
  sansAide: 'Tu as tout trouvé tout seul. Bravo !',
  bravo: 'Bravo !',
} as const;
