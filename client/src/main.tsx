// Point d'entrée du client — contrat technique v1 § 1.4 et § 7.2.
//
// LE POINT LE PLUS SENSIBLE DU LOT tient en six lignes, plus bas : la garde
// `import.meta.env.MODE === 'test'`. Trois propriétés se combinent (§ 7.2) — Vite remplace
// `import.meta.env.MODE` par un LITTÉRAL au build, la condition devient statiquement fausse en
// production, et Rollup élimine à la fois la branche ET le chunk dynamique qui n'est plus
// référencé. `src/testabilite/crochets.ts` n'est donc jamais émis dans `client/dist/`, ce que
// `scripts/verifier-bundle.mjs` (L-G) vérifie en cherchant les six chaînes interdites.
//
// Corollaire opposable : le montage doit rester un `await import()` DANS la garde. Un import
// statique en tête de fichier, même inutilisé, ferait entrer les crochets dans le bundle de
// production et ferait échouer `test:qualite`.
// Le socle précède les feuilles des écrans : leur composition garde la priorité.
import './styles/global.css';
import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { initialiserRegistreMoteurs } from '@pierre/partage';
import { Application, creerFileDAttente } from './Application.js';
import { creerMagasin } from './etat/magasin.js';
import { creerServicesParDefaut, resoudreGraineParDefaut } from './etat/services.js';
import { appliquerVariablesPalette } from './habillages/chargeur.js';
import { demanderPersistanceStockage } from './pwa/persistance-stockage.js';
import { depotRepriseLecture, definirPreparationSauvegarde } from './api/client.js';

// Idempotent, et appelé par CHAQUE racine de composition (§ 4.3) : client, serveur, tests.
initialiserRegistreMoteurs();

// La couleur vient du code, pas du CSS : `PALETTE` et `NUANCIER` (L-B) écrasent les littéraux
// de `global.css`, qui n'existent que pour que Tailwind engendre ses utilitaires au build.
const variablesEcrites = appliquerVariablesPalette(document.documentElement);
if (variablesEcrites === 0) {
  console.warn('[palette] aucune variable dérivée de PALETTE — le CSS fait foi par défaut.');
}

const graine = resoudreGraineParDefaut();
const services = creerServicesParDefaut(graine);
const magasin = creerMagasin(services, graine, undefined, undefined, depotRepriseLecture);
definirPreparationSauvegarde(async () => { await magasin.getState().suspendreLecture(); });
const fileDAttente = creerFileDAttente();

if (import.meta.env.MODE === 'pwa') {
  void demanderPersistanceStockage();
}

// Le module racine doit finir son évaluation avant de charger les crochets :
// les chunks partagés des écrans différés peuvent eux-mêmes référencer cette racine.
/**
 * L'écran d'attente de `index.html` s'en va dans l'image même où un écran se pose. React se monte avant, et un
 * rechargement en plein exercice cherche d'abord où aller : la page clignoterait en blanc entre les deux.
 */
function retirerLAttente(racine: HTMLElement): void {
  const attente = document.getElementById('depart');
  if (attente === null) return;
  const observateur = new MutationObserver(() => {
    if (racine.querySelector('[data-ecran]') === null) return;
    attente.remove();
    observateur.disconnect();
  });
  observateur.observe(racine, { childList: true, subtree: true });
}

async function demarrer(): Promise<void> {
  if (import.meta.env.MODE === 'test') {
    const { monterCrochetsDeTest } = await import('./testabilite/crochets.js');
    monterCrochetsDeTest({ magasin, services, fileDAttente });
  }

  const racine = document.getElementById('racine');
  if (racine === null) {
    throw new Error('Élément #racine introuvable : `index.html` a-t-il été modifié ?');
  }

  // `StrictMode` uniquement en développement : son double montage ferait partir deux fois les
  // effets pilotés par `window.__test` pendant les parcours Playwright.
  const arbre: ReactNode = (
    <Application magasin={magasin} services={services} fileDAttente={fileDAttente} />
  );

  retirerLAttente(racine);
  createRoot(racine).render(
    import.meta.env.MODE === 'development' ? <StrictMode>{arbre}</StrictMode> : arbre
  );
}

void demarrer();
