/**
 * APRÈS UNE ERREUR, CE QUE GOBI DIT DE REGARDER — moteur `tri`, T81 (Docs/tableau-retours.md).
 *
 * La phrase parle du mot que l'enfant vient de poser et du panier qu'il a choisi. Elle est vraie pour
 * CE mot, ne nomme jamais le bon panier, ne juge pas, et tient en `LONGUEUR_MAX` caractères.
 *
 * La règle d'un panier n'existe qu'en français, dans son `critere` : elle est donc RECONNUE, sur les
 * tournures des exercices livrés. Une tournure inconnue ne se devine pas : la phrase reste alors simple
 * (« Relis « loup ». Que cherche-t-on ici ? »). La prononciation ne se calcule pas non plus : elle ne se
 * dit que par les mots de référence de `GRAPHEMES`, vérifiés un à un dans
 * `tests/unitaires/explication-refus-lot-b.test.ts`.
 *
 * Fonction pure, hors de l'état et du journal : le rejeu ne la voit pas.
 */
import { normaliserTexte } from '../../texte.js';
import type { EtatTri } from './types.js';

/** Au-delà, la bulle de Gobi déborde et l'enfant ne lit plus. */
export const LONGUEUR_MAX = 60;

/** Les morceaux du mot à allumer : `[debut, fin[` dans le libellé. */
export type LettresAllumees = readonly (readonly [number, number])[];

export interface ExplicationTri {
  readonly texte: string;
  /** Les lettres qui comptent. Vide quand rien, dans le mot écrit, ne tranche. */
  readonly allumees: LettresAllumees;
}

const minuscules = (texte: string): string => texte.toLocaleLowerCase('fr-FR');
const majuscule = (mot: string): string => mot.charAt(0).toLocaleUpperCase('fr-FR') + mot.slice(1);

/** Toutes les places d'un groupe de lettres dans un mot. */
function placesDe(mot: string, groupe: string): LettresAllumees {
  const places: [number, number][] = [];
  const m = minuscules(mot);
  for (let i = m.indexOf(groupe); i >= 0; i = m.indexOf(groupe, i + groupe.length)) places.push([i, i + groupe.length]);
  return places;
}

/** Une phrase trop longue pour la bulle (un mot hors des exercices livrés) cède à une phrase sans le mot. */
const dire = (texte: string, allumees: LettresAllumees = []): ExplicationTri => ({
  texte: texte.length <= LONGUEUR_MAX ? texte : 'Relis bien, lettre par lettre.',
  allumees,
});

// ------------------------------------------------------------------ une lettre qui se voit

/**
 * « Il n'y a pas de a » : dit seulement quand c'est vrai, accents compris.
 * @param lue la lettre que le mot porte peut-être à la place de l'autre.
 */
export function expliquerLettreAbsente(mot: string, cherchee: string, lue: string | null): ExplicationTri {
  if (normaliserTexte(mot).includes(cherchee)) return dire(`Relis « ${mot} » lettre par lettre.`);
  return lue !== null && minuscules(mot).includes(lue)
    ? dire(`Dans « ${mot} », je lis un ${lue}. Il n’y a pas de ${cherchee}.`, placesDe(mot, lue))
    : dire(`Lis « ${mot} » lettre par lettre. Il n’y a pas de ${cherchee}.`);
}

/** Le panier, ou le chemin, ne veut pas de cette lettre, et le mot la porte. */
export function expliquerLettrePresente(mot: string, lettre: string): ExplicationTri {
  const debut = minuscules(mot).endsWith(lettre) ? 'Regarde la fin de' : 'Regarde bien';
  return dire(`${debut} « ${mot} ». Je lis un ${lettre}.`, placesDe(mot, lettre));
}

// ------------------------------------------------------------------ un son

/**
 * Les graphèmes du son que porte chaque mot de référence, du plus long au plus court. Corpus fermé :
 * un mot de référence absent d'ici n'a pas de phrase sur le son.
 */
const GRAPHEMES: Readonly<Record<string, readonly string[]>> = {
  main: ['ain', 'in'],
  pont: ['on'],
  gant: ['an', 'en'],
  trou: ['ou'],
  noir: ['oi'],
  chat: ['ch'],
  photo: ['ph'],
  coq: ['qu'],
  fille: ['ill'],
  montagne: ['gn'],
};

/** « ville » s'écrit comme « fille » : la différence ne s'entend qu'à la fin du mot, elle ne se voit pas. */
const COMME_VILLE = 'ville';

/**
 * @param entendu le mot de référence du son que le mot porte vraiment, ou `null` s'il est inconnu.
 * @param choisi le mot de référence du panier, ou du chemin, où l'enfant l'a mis.
 */
export function expliquerSon(mot: string, entendu: string | null, choisi: string): ExplicationTri {
  if (entendu === COMME_VILLE || (choisi === COMME_VILLE && entendu === 'fille')) {
    return dire(`Lis « ${mot} » et « ${choisi} ». La fin n’a pas le même son.`);
  }
  const connu = choisi in GRAPHEMES || choisi === COMME_VILLE;
  const groupe = connu ? GRAPHEMES[entendu ?? '']?.find((g) => minuscules(mot).includes(g)) : undefined;
  return groupe === undefined
    ? dire(`Lis « ${mot} » et « ${choisi} ». Est-ce le même son ?`)
    : dire(`Dans « ${mot} », je lis ${groupe}. « ${majuscule(choisi)} » n’a pas ce son.`, placesDe(mot, groupe));
}

// ------------------------------------------------------------------ toutes les règles des paniers

const DEBUT_DE_QUESTION = /^(?:Est-ce que|Où|Qui|Quand|Que|Quel|Quelle|Comment|Pourquoi)(?=\s)/u;
const UNE_CHOSE: Readonly<Record<string, string>> = { 'les fruits': 'un fruit', 'les animaux': 'un animal' };
const LETTRE_LUE = /(?:avec la lettre|où tu lis un) ([a-z])$/u;
const SANS_LETTRE = /n’ont pas de ([a-z])$/u;
const FIN_DU_MOT = /^(?:la dernière lettre est un ([a-z])|les mots avec « ([a-z]+) »)$/u;
const MEME_SON = /^le même son que dans « (.+) »$/u;

/** Le verbe : le mot qui suit le petit mot (« tu marchais », « j’étais petit »). Sa fin s'allume, ou lui tout entier s'il est trop court. */
const VERBE = /^(?:j’|\S+\s)(\S+)/u;
const FIN_DU_VERBE = /^(.{3,}?)(er(?:ai|as|a|ons|ez|ont)|aient|ais|ait|ions|iez|ons|ez|ent|es|e)$/u;
function finDuVerbe(mot: string): LettresAllumees {
  const verbe = VERBE.exec(mot);
  if (verbe?.[1] === undefined) return [];
  const debut = verbe[0].length - verbe[1].length, radical = FIN_DU_VERBE.exec(verbe[1])?.[1]?.length ?? 0;
  return [[debut + radical, verbe[0].length]];
}

function selonLaRegle(mot: string, choisi: string, attendu: string, criteres: readonly string[]): ExplicationTri | null {
  // Une lettre, où qu'elle soit.
  const cherchee = LETTRE_LUE.exec(choisi)?.[1];
  if (cherchee !== undefined) return expliquerLettreAbsente(mot, cherchee, LETTRE_LUE.exec(attendu)?.[1] ?? null);
  const refusee = SANS_LETTRE.exec(choisi)?.[1];
  if (refusee !== undefined && minuscules(mot).includes(refusee)) return expliquerLettrePresente(mot, refusee);

  // La fin du mot.
  const finChoisie = FIN_DU_MOT.exec(choisi);
  const finAttendue = FIN_DU_MOT.exec(attendu);
  if (finChoisie !== null && finAttendue !== null) {
    const fin = finAttendue[1] ?? finAttendue[2] ?? '';
    if (minuscules(mot).endsWith(fin)) {
      // « un t » pour une lettre seule, « eau » pour un groupe.
      const un = finChoisie[1] === undefined ? '' : 'un ';
      return dire(`Regarde la fin de « ${mot} ». Je lis ${un}${fin}, pas ${un}${finChoisie[1] ?? finChoisie[2] ?? ''}.`,
        [[mot.length - fin.length, mot.length]]);
    }
  }
  if (/^la dernière lettre (?:ne )?se dit/u.test(choisi)) {
    return dire(`Lis « ${mot} » tout haut. Entends-tu la dernière lettre ?`, [[mot.length - 1, mot.length]]);
  }

  // Le son.
  const son = MEME_SON.exec(choisi)?.[1];
  if (son !== undefined) return expliquerSon(mot, MEME_SON.exec(attendu)?.[1] ?? null, son);

  // Le nombre, puis le genre : « un » ne veut dire « un seul » qu'en face de « deux ou plus ».
  const petitMot = mot.split(/\s+/u)[0] ?? mot;
  if (criteres.includes('deux ou plus')) {
    return dire(`Lis le petit mot « ${petitMot} ». ${choisi === 'un' ? 'Il y en a plus d’un.' : 'Il n’y en a pas deux.'}`, [[0, petitMot.length]]);
  }
  if (['un', 'une', 'le', 'la'].includes(choisi)) return dire(`Lis tout haut : « ${choisi} ${mot} ». Est-ce que cela va ?`);
  if (['hier', 'aujourd’hui', 'demain'].includes(choisi)) {
    return dire(`« ${majuscule(choisi)}, ${mot} ». Est-ce que cela va ?`, finDuVerbe(mot));
  }
  if (choisi === 'grand' || choisi === 'grande') {
    return dire(`Lis le petit mot « ${petitMot} ». « ${majuscule(choisi)} » ne va pas avec.`, [[0, petitMot.length]]);
  }

  // Le sens.
  const chose = UNE_CHOSE[choisi];
  if (chose !== undefined) return dire(`Relis « ${mot} ». Ce n’est pas ${chose}.`);
  if (choisi === 'les mots de couleur') return dire(`Relis « ${mot} ». Ce n’est pas une couleur.`);
  if (choisi === 'les autres mots' && attendu === 'les mots de couleur') return dire(`Relis « ${mot} ». C’est une couleur.`);
  const personnage = /^les mots du (.+)$/u.exec(choisi)?.[1];
  // Une phrase entière tient dans la bulle (60 signes) à condition de ne rien dire d'autre.
  if (personnage !== undefined) return dire(`« ${mot} » Est-ce bien le ${personnage} ?`);

  // La nature du mot.
  if (choisi.startsWith('les noms propres')) return dire(`Regarde le début de « ${mot} ». Il n’y a pas de majuscule.`, [[0, 1]]);
  if (choisi === 'les noms communs') return dire(`Regarde le début de « ${mot} ». Je vois une majuscule.`, [[0, 1]]);
  if (choisi === 'un nom') return dire(`Relis « ${mot} ». Ce n’est pas le nom d’un objet.`);
  if (choisi === 'un verbe') return dire(`Lis tout haut : « il va ${mot} ». Est-ce que cela va ?`);
  if (choisi === 'un adjectif') return dire(`Lis tout haut : « très ${mot} ». Est-ce que cela va ?`);

  // La question.
  if (choisi.startsWith('une question')) return dire('Cherche la réponse à cette phrase. Il n’y en a pas.');
  const debut = DEBUT_DE_QUESTION.exec(mot)?.[0];
  if (choisi.startsWith('pas une question') && debut !== undefined) {
    return dire(`Relis le début : « ${debut} ». On cherche une réponse.`, [[0, debut.length]]);
  }
  return null;
}

/** Ce que Gobi dit du dernier refus, ou `null` quand il n'y en a pas. */
export function expliquerRefusTri(etat: Pick<EtatTri, 'dernierRefus' | 'elements' | 'receptacles'>): ExplicationTri | null {
  const refus = etat.dernierRefus;
  if (refus === null) return null;
  if (refus.motif === 'element-deja-range') return dire('Ce mot est rangé. Prends un autre mot.');
  const element = etat.elements.find((e) => e.id === refus.element);
  const choisi = etat.receptacles.find((r) => r.id === refus.receptacle);
  if (refus.motif !== 'mauvais-receptacle' || element === undefined || choisi === undefined) {
    return dire('Prends un mot, puis choisis où il va.');
  }
  // Le contenu mêle les deux apostrophes.
  const propre = (texte: string): string => texte.replace(/'/gu, '’');
  const critereDe = (id: string): string => propre(etat.receptacles.find((r) => r.id === id)?.critere ?? '').trim();
  return selonLaRegle(propre(element.libelle), critereDe(choisi.id), critereDe(element.receptacleAttendu), etat.receptacles.map((r) => critereDe(r.id)))
    ?? dire(`Relis « ${element.libelle} ». Que cherche-t-on ici ?`);
}
