/**
 * Le récit long se lit en PAGES — lot histoire-longue du chantier « finir le français »
 * (18 déc. 2026).
 *
 * Règle 1 du parent (Docs/regles-du-parent-exercices.md) : tout tient dans l'écran, un texte
 * n'est jamais rogné, on découpe avant de défiler. Un récit d'environ 500 caractères demande
 * 510 à 620 px de haut aux réglages de la tablette (Andika 27 px, interligne 2) ; la scène,
 * question et réponses posées, ne lui en laisse que 110 à 370. Il se découpe donc en pages.
 *
 * Le découpage est MESURÉ, jamais estimé : on clone le rendu réel du récit entier (mêmes mots,
 * mêmes styles en ligne de `ZoneDeLecture`), on n'en laisse visibles que les mots d'une page
 * candidate et on lit sa hauteur. Le retour à la ligne d'un texte aligné à gauche ne dépend que
 * des mots qui précèdent : la page commencée au mot `a` se rend exactement comme sa mesure.
 *
 * Une page finit sur une fin de phrase quand c'est possible (l'enfant retrouve la phrase d'une
 * question sur une seule page) ; une phrase plus longue qu'une page se coupe entre deux mots.
 */

/** Un mot du récit et sa place dans le texte, découpé comme `ZoneDeLecture` découpe ses mots. */
export interface MotDuRecit {
  readonly mot: string;
  readonly debut: number;
  readonly fin: number;
}

export function motsDuRecit(texte: string): readonly MotDuRecit[] {
  return [...texte.matchAll(/\S+/gu)].map((m) => ({
    mot: m[0],
    debut: m.index,
    fin: m.index + m[0].length,
  }));
}

const FIN_DE_PHRASE = /[.!?…][»"”)]*$/u;
const FERMANTE = /^[»"”)]+$/u;

/**
 * `coupures[i]` : une page peut finir APRÈS le mot `i`. Vrai en fin de phrase, sauf si le mot
 * suivant est le guillemet fermant de la même phrase (« Bonjour. » se termine sur « »).
 */
export function coupuresPermises(mots: readonly MotDuRecit[]): readonly boolean[] {
  return mots.map((m, i) => {
    const suivant = mots[i + 1]?.mot;
    if (suivant !== undefined && FERMANTE.test(suivant)) return false;
    if (FIN_DE_PHRASE.test(m.mot)) return true;
    const precedent = mots[i - 1]?.mot;
    return FERMANTE.test(m.mot) && precedent !== undefined && FIN_DE_PHRASE.test(precedent);
  });
}

/** Le texte exact d'une page : du premier au dernier mot, espaces d'origine compris. */
export function texteDePage(texte: string, mots: readonly MotDuRecit[], debut: number, fin: number): string {
  const premier = mots[debut];
  const dernier = mots[fin - 1];
  if (premier === undefined || dernier === undefined) return '';
  return texte.slice(premier.debut, dernier.fin);
}

/**
 * Un clone du récit entier, où l'on ne laisse voir que les mots `[a, b)` pour lire la hauteur
 * qu'aurait la page. Les espaces entre deux mots visibles restent ; une ligne sans mot visible
 * disparaît, comme elle n'existerait pas dans le texte de la page.
 */
class GabaritDePage {
  private readonly mots: readonly HTMLElement[];
  private readonly espaces: readonly { readonly element: HTMLElement; readonly rang: number }[];
  private readonly lignes: readonly { readonly element: HTMLElement; readonly premier: number; readonly apres: number }[];

  /** `cadre` contient `clone` et l'enveloppe : sa hauteur compte aussi les marges du texte. */
  constructor(clone: HTMLElement, private readonly cadre: HTMLElement) {
    const mots: HTMLElement[] = [];
    const espaces: { element: HTMLElement; rang: number }[] = [];
    const lignes: { element: HTMLElement; premier: number; apres: number }[] = [];
    for (const conteneur of clone.querySelectorAll<HTMLElement>('.ligne-lecture-texte')) {
      const premier = mots.length;
      for (const enfant of conteneur.children) {
        if (!(enfant instanceof HTMLElement)) continue;
        if (enfant.classList.contains('mot-lecture')) mots.push(enfant);
        else espaces.push({ element: enfant, rang: mots.length });
      }
      const ligne = conteneur.closest<HTMLElement>('.ligne-lecture') ?? conteneur;
      lignes.push({ element: ligne, premier, apres: mots.length });
    }
    this.mots = mots;
    this.espaces = espaces;
    this.lignes = lignes;
  }

  get nbMots(): number {
    return this.mots.length;
  }

  hauteur(a: number, b: number): number {
    this.mots.forEach((m, i) => {
      m.style.display = i >= a && i < b ? '' : 'none';
    });
    // L'espace de rang k sépare le mot k − 1 du mot k.
    for (const { element, rang } of this.espaces) {
      element.style.display = rang > a && rang < b ? '' : 'none';
    }
    for (const { element, premier, apres } of this.lignes) {
      element.style.display = apres > a && premier < b ? '' : 'none';
    }
    return this.cadre.getBoundingClientRect().height;
  }
}

/** Le plus grand candidat `b` dont la page `[a, b)` tient en `hauteur`, ou `null`. */
function plusGrandQuiTient(
  gabarit: GabaritDePage,
  a: number,
  candidats: readonly number[],
  hauteur: number,
): number | null {
  let bas = 0;
  let haut = candidats.length - 1;
  let trouve: number | null = null;
  while (bas <= haut) {
    const milieu = (bas + haut) >> 1;
    const b = candidats[milieu]!;
    if (gabarit.hauteur(a, b) <= hauteur + 0.5) {
      trouve = b;
      bas = milieu + 1;
    } else {
      haut = milieu - 1;
    }
  }
  return trouve;
}

export interface DecoupageDuRecit {
  /** Le premier mot de chaque page ; `[0]` quand le récit tient en une page. */
  readonly bornes: readonly number[];
  /** Les flèches de page sont l'une au-dessus de l'autre, ou côte à côte quand c'est bas. */
  readonly orientation: 'colonne' | 'ligne';
}

export interface MesureDuPanneau {
  /** Le rendu réel du récit ENTIER (`.zone-lecture`), qui sera cloné. */
  readonly source: HTMLElement;
  /** Où poser le clone : il hérite ainsi des mêmes styles que la page affichée. */
  readonly hote: HTMLElement;
  /** Largeur et hauteur utiles du panneau, sans flèches. */
  readonly largeur: number;
  readonly hauteur: number;
  /** Largeur d'une flèche de page et écart de la grille du panneau. */
  readonly largeurFleche: number;
  readonly ecart: number;
  readonly coupures: readonly boolean[];
}

/**
 * Découpe le récit en pages qui tiennent chacune dans le panneau. D'abord sans flèches : si le
 * récit entier tient, une seule page et pas de flèches. Sinon, les flèches prennent leur
 * colonne et chaque page se mesure dans la largeur qui reste.
 */
export function decouperEnPages(mesure: MesureDuPanneau): DecoupageDuRecit {
  const { source, hote, hauteur, largeurFleche, ecart, coupures } = mesure;
  const orientation = hauteur >= 2 * largeurFleche + ecart ? 'colonne' : 'ligne';
  const enveloppe = document.createElement('div');
  enveloppe.setAttribute('aria-hidden', 'true');
  // Aucune transition sur le gabarit : la feuille du jeu en pose une très courte sur tout
  // (`transition: all 0.001s`), et une largeur changée se lisait alors encore à son ancienne
  // valeur — mesuré : gabarit à 723 px au lieu de 649, pages trop pleines de 33 à 37 px.
  enveloppe.style.setProperty('transition-property', 'none', 'important');
  const poser = (largeur: number): void => {
    enveloppe.style.setProperty('width', `${String(largeur)}px`);
  };
  enveloppe.style.setProperty('position', 'absolute');
  enveloppe.style.setProperty('top', '0');
  enveloppe.style.setProperty('left', '0');
  enveloppe.style.setProperty('visibility', 'hidden');
  enveloppe.style.setProperty('pointer-events', 'none');
  poser(mesure.largeur);
  const clone = source.cloneNode(true) as HTMLElement;
  enveloppe.append(clone);
  hote.append(enveloppe);
  try {
    const gabarit = new GabaritDePage(clone, enveloppe);
    const n = gabarit.nbMots;
    if (n === 0 || gabarit.hauteur(0, n) <= hauteur + 0.5) return { bornes: [0], orientation };

    const largeurFleches = orientation === 'colonne' ? largeurFleche : 2 * largeurFleche + ecart;
    // Un pixel de moins : les largeurs lues sont arrondies, la page affichée peut être plus étroite d'une
    // fraction de pixel, et un mot y passait à la ligne (mesuré : 12 px cachés, cité 22 en 800×1100).
    poser(Math.max(0, mesure.largeur - largeurFleches - ecart - 1));
    const bornes: number[] = [];
    let a = 0;
    while (a < n) {
      bornes.push(a);
      const finsDePhrase: number[] = [];
      for (let b = a + 1; b <= n; b += 1) if (b === n || coupures[b - 1] === true) finsDePhrase.push(b);
      let b = plusGrandQuiTient(gabarit, a, finsDePhrase, hauteur);
      if (b === null) {
        const finsDeMot = Array.from({ length: n - a }, (_, i) => a + 1 + i);
        // Un seul mot plus haut que le panneau : il forme sa page, plutôt qu'une boucle sans fin.
        b = plusGrandQuiTient(gabarit, a, finsDeMot, hauteur) ?? a + 1;
      }
      a = b;
    }
    return { bornes, orientation };
  } finally {
    enveloppe.remove();
  }
}
