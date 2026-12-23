/**
 * Les noms des activités de l'ANCIENNE Vallée, remplacée par les six chemins le 23 déc. 2026.
 * Le jeu ne les propose plus ; ces noms servent à lire les réussites déjà inscrites au journal.
 */
export const ANCIENNES_ACTIVITES: Readonly<Record<string, { readonly lieu: string; readonly titre: string }>> = {
  'MAT-JAR-01': { lieu: 'Jardin', titre: 'Bottes de graines' },
  'MAT-JAR-02': { lieu: 'Jardin', titre: 'Plates-bandes à partager' },
  'MAT-JAR-03': { lieu: 'Jardin', titre: 'Carnet des récoltes' },
  'MAT-PON-01': { lieu: 'Ponts', titre: 'Planches à mesurer' },
  'MAT-PON-02': { lieu: 'Ponts', titre: 'Pierres de la rive' },
  'MAT-PON-03': { lieu: 'Ponts', titre: 'Tablier modulable' },
  'MAT-MOU-01': { lieu: 'Moulin', titre: 'Roues et pales' },
  'MAT-MOU-02': { lieu: 'Moulin', titre: 'Sacs du meunier' },
  'MAT-MOU-03': { lieu: 'Moulin', titre: 'Réservoir fractionné' },
  'MAT-MAR-01': { lieu: 'Marché', titre: 'Monnaie du marché' },
  'MAT-MAR-02': { lieu: 'Marché', titre: 'Rendre la monnaie' },
  'MAT-MAR-03': { lieu: 'Marché', titre: 'Panier sous budget' },
  'MAT-CHA-01': { lieu: 'Chantier', titre: 'Plan sur quadrillage' },
  'MAT-CHA-02': { lieu: 'Chantier', titre: 'Patrons du cube' },
  'MAT-CHA-03': { lieu: 'Chantier', titre: 'Balance du chantier' },
  'MAT-HOR-01': { lieu: 'Horloge', titre: 'Cadran de la journée' },
  'MAT-HOR-02': { lieu: 'Horloge', titre: 'Rubans de durée' },
  'MAT-HOR-03': { lieu: 'Horloge', titre: 'Tableau des trajets' },
};
