/**
 * L'ancienne Vallée (ateliers, projets, souvenirs) n'est plus servie à l'enfant depuis les six
 * chemins (23 déc. 2026). Tant que le parent n'a pas décidé de la supprimer, ses parcours la jouent
 * encore : la construction de test l'ouvre à la place des chemins quand cette marque est posée.
 */
import type { Page } from '@playwright/test';

export async function servirAncienneVallee(page: Page): Promise<void> {
  await page.addInitScript(() => { window.localStorage.setItem('pierre.essai.ancienne-vallee', 'oui'); });
}
