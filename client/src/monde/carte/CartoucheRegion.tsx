import type { ReactElement } from 'react';

/*
 * Le cartouche d'une région — refait le 18 déc. 2026 à la demande du parent : « le texte n'est
 * pas à la bonne taille, par exemple "le marais jumeau", et on ne voit pas la progression, on voit
 * à peine les chiffres ». Un seul gabarit pour toutes les régions : même corps de texte, les noms
 * longs sur deux lignes, et la progression DANS le cartouche (barre + « 8 / 14 » en gras) au lieu
 * d'un chiffre gris flottant au-dessus du sceau. Le cartouche se pose sous le sceau, ou ailleurs
 * quand le dessous est pris (voir PLACEMENT_CARTOUCHE).
 */
export const CORPS_NOM = 30;
const CORPS_AVANCEMENT = 27;
export const LARGEUR_CARTOUCHE = 236;
const ECART_SCEAU = 48;
const LIGNES_NOM: Readonly<Record<string, readonly string[]>> = {
  'La Cité des Histoires': ['La Cité', 'des Histoires'],
  'Le Marais Jumeau': ['Le Marais', 'Jumeau'],
  'La Forêt Muette': ['La Forêt', 'Muette']
};
/*
 * Placement mesuré (test « sans chevauchement » de parcours-carte-cartouches) : sous le sceau par
 * défaut ; la Cité au-dessus (dessous, elle couvrait le Volcan) ; la Clairière à gauche (à droite,
 * elle touchait les Galeries) ; le Marais à gauche, abaissé, entre la Forêt et les Galeries.
 */
const PLACEMENT_CARTOUCHE: Readonly<Partial<Record<string, { readonly cote: 'dessus' | 'gauche'; readonly decalage?: number }>>> = {
  'cite-des-histoires': { cote: 'dessus' },
  clairiere: { cote: 'gauche' },
  'marais-jumeau': { cote: 'gauche', decalage: 32 }
};

interface ProprietesCartouche {
  readonly code: string;
  readonly x: number;
  readonly y: number;
  readonly libelle: string;
  readonly franchis: number;
  readonly total: number;
  readonly terminee: boolean;
  /** T68 : la région n'est pas encore ouverte, son cartouche s'efface et le dit. */
  readonly fermee?: boolean;
}

export function CartoucheRegion({ code, x, y, libelle, franchis, total, terminee, fermee = false }: ProprietesCartouche): ReactElement {
  const lignes = LIGNES_NOM[libelle] ?? [libelle];
  const hauteurNom = lignes.length * (CORPS_NOM + 4);
  const hauteur = 14 + hauteurNom + (total > 0 ? CORPS_AVANCEMENT + 18 : 0) + 4;
  const placement = PLACEMENT_CARTOUCHE[code];
  const gauche = placement?.cote === 'gauche' ? x - ECART_SCEAU - LARGEUR_CARTOUCHE : x - LARGEUR_CARTOUCHE / 2;
  const haut = placement === undefined ? y + ECART_SCEAU
    : placement.cote === 'dessus' ? y - ECART_SCEAU - hauteur
    : y - hauteur / 2 + (placement.decalage ?? 0);
  const centre = gauche + LARGEUR_CARTOUCHE / 2;
  const part = total > 0 ? Math.min(1, franchis / total) : 0;
  const yBarre = haut + 14 + hauteurNom + 8;
  const largeurBarre = 96;
  return (
    <g data-cartouche-region={code} data-cartouche-ferme={fermee ? 'oui' : undefined}>
      <rect data-cadre-cartouche x={gauche} y={haut} width={LARGEUR_CARTOUCHE} height={hauteur} rx={14} fill={fermee ? 'var(--grisaille)' : 'var(--parchemin)'}
        stroke={terminee ? 'var(--soleil)' : 'var(--trait)'} strokeWidth={terminee ? 5 : 3} strokeDasharray={fermee ? '9 8' : undefined} />
      <text x={centre} y={haut + 14 + CORPS_NOM - 4} textAnchor="middle" fontSize={CORPS_NOM} fill="var(--trait)" data-nom-region={libelle}>
        {lignes.map((ligne, index) => <tspan key={ligne} x={centre} dy={index === 0 ? 0 : CORPS_NOM + 4}>{ligne}</tspan>)}
      </text>
      {fermee ? (
        <text x={centre} y={yBarre + CORPS_AVANCEMENT - 4} textAnchor="middle" fontSize={CORPS_AVANCEMENT} fontStyle="italic" fill="var(--trait)" data-region-bientot={code}>Bientôt</text>
      ) : total > 0 ? (
        <g data-avancement-region={`${String(franchis)}/${String(total)}`}>
          <rect x={centre - 104} y={yBarre + 6} width={largeurBarre} height={16} rx={8} fill="var(--grisaille)" fillOpacity={0.35} stroke="var(--trait)" strokeWidth={2} />
          {part > 0 ? <rect x={centre - 104} y={yBarre + 6} width={Math.max(16, largeurBarre * part)} height={16} rx={8} fill="var(--soleil)" stroke="var(--trait)" strokeWidth={2} /> : null}
          <text x={centre + 52} y={yBarre + CORPS_AVANCEMENT - 4} textAnchor="middle" fontSize={CORPS_AVANCEMENT} fontWeight={700} fill="var(--trait)">
            {franchis} / {total}
          </text>
        </g>
      ) : null}
    </g>
  );
}
