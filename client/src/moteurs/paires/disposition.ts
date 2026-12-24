/**
 * OÙ SE POSENT LES CARTES — choix MESURÉ après rendu : le contenu réel (police de l'enfant, phrases longues)
 * décide, jamais une estimation.
 *
 * Deux rives, un couloir entre elles pour les cordes et la scène. Le choix préfère, dans cet ordre : les cartes
 * SUR l'illustration (le rectangle 3:2 que `SceneDecor` montre), puis tout le plateau, puis des marges
 * serrées ; et à chaque fois le moins de colonnes tant que l'image reste nette : une corde vers une carte du
 * fond passe derrière celle de devant. Ce qui ne tient toujours pas se découpe en vagues (`commun/vagues.ts`, décision du parent du 30 oct. 2026).
 */
interface Disposition {
  readonly largeur: number;
  /** `null` : la page défile, la hauteur suit les cartes. */
  readonly hauteur: number | null;
  readonly serree: boolean;
  readonly gauche: number;
  readonly droite: number;
  /** Côté d'une image, en pixels. */
  readonly image: number;
}

const IMAGE_MIN = 96;
const IMAGE_MAX = 192;
/** À partir d'ici une image se lit bien : une colonne de moins vaut mieux qu'une image plus grande. */
const IMAGE_NETTE = 108;
/** Sur téléphone, une image laisse sa place au mot et aux cordes. */
const IMAGE_MAX_TELEPHONE = 150;
/** Bordure d'une carte-image. */
const CADRE_IMAGE = 6;
/** Part de la largeur gardée libre entre les deux rives. */
const COULOIR = 0.2;
/** Une rive de texte ne dépasse pas cette part : la scène répond au milieu, elle doit se voir. */
const TEXTE_AU_PLUS = 0.385;
const TEXTE_AU_PLUS_TELEPHONE = 0.46;
/** Un plateau de tablette n'a qu'une colonne de texte ; le reste vient en vagues. Un grand écran montre tout. */
const PLATEAU_LARGE = [1000, 640] as const;
/** Une page qui défile garde ses deux bouts de corde proches : au-delà, on montre moins de cartes. */
const PART_ECRAN_TELEPHONE = 0.72;

/**
 * La scène a-t-elle une hauteur fixe ? Sur petit écran, le socle laisse la page défiler et la scène prend la
 * hauteur de son contenu : `.cadre-scene-activite` n'y contient plus que la largeur.
 */
export function hauteurBornee(rives: HTMLElement): boolean {
  const cadre = rives.closest('.cadre-scene-activite');
  return cadre === null || getComputedStyle(cadre).containerType === 'size';
}

const cartesDe = (rives: HTMLElement): HTMLElement[] => [...rives.querySelectorAll<HTMLElement>('[data-carte]')];

/** Une carte dont le texte dépasse son cadre est tronquée pour l'enfant. */
function carteTronquee(rives: HTMLElement): boolean {
  return cartesDe(rives).some((carte) =>
    carte.scrollHeight > carte.clientHeight + 1 || carte.scrollWidth > carte.clientWidth + 1);
}

/** Ce qui dépasse du cadre des rives, des quatre côtés, d'après les cartes elles-mêmes. */
function debordement(rives: HTMLElement): number {
  const cadre = rives.getBoundingClientRect();
  const rects = cartesDe(rives).map((carte) => carte.getBoundingClientRect());
  if (rects.length === 0) return 0;
  return Math.max(0, cadre.top - Math.min(...rects.map((r) => r.top)))
    + Math.max(0, Math.max(...rects.map((r) => r.bottom)) - cadre.bottom)
    + Math.max(0, cadre.left - Math.min(...rects.map((r) => r.left)))
    + Math.max(0, Math.max(...rects.map((r) => r.right)) - cadre.right);
}

export function dispositionDeborde(rives: HTMLElement): boolean {
  return carteTronquee(rives) || debordement(rives) > 1;
}

/** Pose une disposition, colonnes libres : le texte prend la largeur dont il a besoin. */
function poser(rives: HTMLElement, d: Disposition): void {
  const regler = (nom: string, valeur: string | null): void => {
    if (valeur === null) rives.style.removeProperty(nom);
    else rives.style.setProperty(nom, valeur);
  };
  rives.dataset['serree'] = d.serree ? 'oui' : 'non';
  regler('--rives-largeur', `${String(d.largeur)}px`);
  regler('--rives-hauteur', d.hauteur === null ? null : `${String(d.hauteur)}px`);
  regler('--colonnes-gauche', String(d.gauche));
  regler('--colonnes-droite', String(d.droite));
  regler('--paires-image', `${String(d.image)}px`);
  regler('--couloir', `${String(Math.floor(d.largeur * COULOIR))}px`);
  regler('--texte-max', d.gauche > 1 ? null : `${String(Math.floor(d.largeur * (d.hauteur === null ? TEXTE_AU_PLUS_TELEPHONE : TEXTE_AU_PLUS)))}px`);
  regler('--colonne-gauche', null);
  regler('--colonne-droite', null);
}

/** Fige la largeur trouvée : un mot dont la fin s'allume ne déplace alors aucune carte. */
function figer(rives: HTMLElement): void {
  for (const cote of ['gauche', 'droite'] as const) {
    const largeurs = [...rives.querySelectorAll<HTMLElement>(`[data-rive="${cote}"]`)].map((c) => c.getBoundingClientRect().width);
    if (largeurs.length > 0) rives.style.setProperty(`--colonne-${cote}`, `${String(Math.ceil(Math.max(...largeurs)))}px`);
  }
  // L'arrondi peut prendre un pixel par colonne : le couloir le rend.
  rives.style.setProperty('--couloir', '0px');
}

/** Une colonne de plus ne sert que si elle retire une rangée. */
function colonnesUtiles(n: number, auPlus: number): number[] {
  return [1, 2, 3].slice(0, auPlus).filter((c) => c === 1 || (c <= n && Math.ceil(n / c) < Math.ceil(n / (c - 1))));
}

/**
 * Choisit et pose la meilleure disposition. Rend l'empreinte de ce qui est posé, ou `null` quand rien ne se
 * mesure (premier rendu, `happy-dom`).
 */
export function disposer(rives: HTMLElement, plateau: HTMLElement, nombreGauche: number, nombreDroite: number): string | null {
  const [w, h] = [plateau.clientWidth, plateau.clientHeight];
  if (w <= 0 || h <= 0 || nombreGauche + nombreDroite === 0) return null;
  const avecImages = rives.querySelector('[data-illustration-carte]') !== null;
  const dessin = { largeur: Math.floor(Math.min(w, h * 1.5)), hauteur: Math.floor(Math.min(h, w / 1.5)) };
  const cadres: readonly { largeur: number; hauteur: number | null }[] = !hauteurBornee(rives) ? [{ largeur: w, hauteur: null }]
    : dessin.largeur * dessin.hauteur > w * h * 0.96 ? [{ largeur: w, hauteur: h }]
      : [dessin, { largeur: w, hauteur: h }];

  const colonnesTexte = w < PLATEAU_LARGE[0] || h < PLATEAU_LARGE[1] ? 1 : 3;
  const colonnesGauche = colonnesUtiles(nombreGauche, colonnesTexte);
  const colonnesDroite = colonnesUtiles(nombreDroite, avecImages ? 3 : colonnesTexte);

  let choix: Disposition | null = null;
  let repli: Disposition | null = null;
  let penaliteMin = Number.POSITIVE_INFINITY;
  for (const [serree, cadre] of [false, true].flatMap((s) => cadres.map((c) => [s, c] as const))) {
    const marge = serree ? 4 : 8;
    let meilleure: { readonly d: Disposition; readonly note: number } | null = null;
    for (const gauche of colonnesGauche) for (const droite of colonnesDroite) {
      const rangees = Math.ceil(nombreDroite / droite);
      const parHauteur = cadre.hauteur === null ? IMAGE_MAX_TELEPHONE : (cadre.hauteur - (rangees + 1) * marge) / rangees - CADRE_IMAGE;
      const parLargeur = (cadre.largeur * (cadre.hauteur === null ? 0.32 : 0.5)) / droite - marge - CADRE_IMAGE;
      const plafond = Math.floor(Math.min(IMAGE_MAX, parHauteur, parLargeur));
      const tailles = !avecImages || plafond <= IMAGE_MIN ? [IMAGE_MIN] : [plafond, Math.floor((plafond + IMAGE_MIN) / 2), IMAGE_MIN];
      for (const image of tailles) {
        const d: Disposition = { ...cadre, serree, gauche, droite, image };
        poser(rives, d);
        const [enTrop, tronquee] = [debordement(rives), carteTronquee(rives)];
        if (enTrop <= 1 && !tronquee) {
          // Une image nette d'abord, puis le moins de colonnes, puis la plus grande image. Quand la page
          // défile, ce qui dépasse de l'écran passe avant tout.
          const tropHaut = cadre.hauteur === null ? Math.max(0, rives.getBoundingClientRect().height - innerHeight * PART_ECRAN_TELEPHONE) : 0;
          const note = (Math.min(image, IMAGE_NETTE) - tropHaut) * 1000 - (gauche + droite) * 500 + image;
          if (meilleure === null || note > meilleure.note) meilleure = { d, note };
          break;
        }
        const penalite = enTrop + (tronquee ? 10_000 : 0);
        if (penalite < penaliteMin) { penaliteMin = penalite; repli = d; }
      }
    }
    if (meilleure !== null) { choix = meilleure.d; break; }
  }
  const retenue = choix ?? repli;
  if (retenue === null) return null;
  poser(rives, retenue);
  figer(rives);
  return JSON.stringify(retenue);
}

/**
 * Après la meilleure disposition, une carte que l'enfant ne peut ni lire ni toucher : tronquée, hors de l'écran,
 * rognée par un ancêtre, ou recouverte en son centre — les critères S1 et S10 de la garde du socle. C'est là, et
 * seulement là, que l'exercice se découpe en vagues. Quand la page défile, une rive plus haute que l'écran
 * compte aussi : on ne tire pas une corde vers une carte qu'on ne voit pas.
 */
export function cartesCachees(rives: HTMLElement): boolean {
  if (carteTronquee(rives)) return true;
  if (!hauteurBornee(rives)) return rives.getBoundingClientRect().height > innerHeight * PART_ECRAN_TELEPHONE;
  const vh = document.documentElement.clientHeight;
  const vw = document.documentElement.clientWidth;
  return cartesDe(rives).some((carte) => {
    const r = carte.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    if (r.top < -1 || r.left < -1 || r.bottom > vh + 1 || r.right > vw + 1) return true;
    for (let p = carte.parentElement; p !== null && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const c = p.getBoundingClientRect();
      // Plus strict que les gardes (1 et 2 px) : un bord de carte rogné d'un pixel se voit.
      if (r.top < c.top - 0.5 || r.left < c.left - 0.5 || r.bottom > c.bottom + 0.5 || r.right > c.right + 0.5) return true;
    }
    const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return dessus !== null && !carte.contains(dessus) && !dessus.contains(carte);
  });
}
