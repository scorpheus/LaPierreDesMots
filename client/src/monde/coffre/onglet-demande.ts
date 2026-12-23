export type OngletCoffre = 'lettres' | 'tresors' | 'gobi';

/** Toucher Gobi au campement ouvre le coffre sur ses stades : le vœu attend ici le temps d'y aller. */
let demande: OngletCoffre | null = null;

export function demanderOnglet(onglet: OngletCoffre): void {
  demande = onglet;
}
export function ongletDemande(): OngletCoffre | null {
  return demande;
}
export function oublierOngletDemande(): void {
  demande = null;
}
