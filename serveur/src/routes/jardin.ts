import type { FastifyInstance, FastifyReply } from 'fastify';
import { ErreurJardin, STATUT_HTTP_JARDIN, creerApiCuisine, creerApiGrilles, creerApiJardin, creerApiLivre } from '@pierre/partage/base';
import type { PoserGesteCuisine } from '@pierre/partage/cuisine';
import type { PoserGesteJardin } from '@pierre/partage/jardin';
import type { GarderPage } from '@pierre/partage/livre';
import type { GarderGrille } from '@pierre/partage/mots-croises';
import { erreurApi } from '../configuration.js';
import type { ContexteServeur } from '../configuration.js';

const chaine = (valeur: unknown): valeur is string => typeof valeur === 'string' && valeur.length > 0 && valeur.length <= 200;

/** Le détail du geste est contrôlé par le service, commun aux deux ports. */
function geste(valeur: unknown): valeur is { readonly profilId: string; readonly cleGeste: string } {
  if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) return false;
  const corps = valeur as Record<string, unknown>;
  return chaine(corps['profilId']) && chaine(corps['cleGeste']);
}

async function executer(reponse: FastifyReply, action: () => Promise<unknown>): Promise<FastifyReply> {
  try { return reponse.send(await action()); }
  catch (cause) {
    if (!(cause instanceof ErreurJardin)) throw cause;
    return reponse.code(STATUT_HTTP_JARDIN[cause.code]).send(erreurApi(cause.code, cause.message));
  }
}

const invalide = (reponse: FastifyReply): FastifyReply =>
  reponse.code(400).send(erreurApi('invalide', 'La demande du jardin est incomplète ou invalide.'));

export function enregistrerRoutesJardin(app: FastifyInstance, contexte: ContexteServeur): void {
  const api = creerApiJardin(async () => contexte.base, contexte.horloge);
  app.get<{ Querystring: { profilId?: unknown } }>('/api/jardin', async ({ query: { profilId } }, reponse) =>
    chaine(profilId) ? executer(reponse, () => api.lireJardin(profilId)) : invalide(reponse));
  app.post('/api/jardin', async ({ body }, reponse) =>
    geste(body) ? executer(reponse, () => api.poserGesteJardin(body as PoserGesteJardin)) : invalide(reponse));

  // La cuisine vit des récoltes : mêmes erreurs, mêmes statuts.
  const cuisine = creerApiCuisine(async () => contexte.base, contexte.horloge);
  app.get<{ Querystring: { profilId?: unknown } }>('/api/cuisine', async ({ query: { profilId } }, reponse) =>
    chaine(profilId) ? executer(reponse, () => cuisine.lireCuisine(profilId)) : invalide(reponse));
  app.post('/api/cuisine', async ({ body }, reponse) =>
    geste(body) ? executer(reponse, () => cuisine.poserGesteCuisine(body as PoserGesteCuisine)) : invalide(reponse));

  // Le livre des histoires partage leur façon de dire non.
  const livre = creerApiLivre(async () => contexte.base, contexte.horloge);
  app.get<{ Querystring: { profilId?: unknown } }>('/api/livre', async ({ query: { profilId } }, reponse) =>
    chaine(profilId) ? executer(reponse, () => livre.lireLivre(profilId)) : invalide(reponse));
  app.post('/api/livre', async ({ body }, reponse) =>
    typeof body === 'object' && body !== null && chaine((body as Record<string, unknown>)['profilId'])
      ? executer(reponse, () => livre.garderPage(body as GarderPage)) : invalide(reponse));

  // Les mots croisés, en français et en anglais, aussi.
  const grilles = creerApiGrilles(async () => contexte.base, contexte.horloge);
  app.get<{ Querystring: { profilId?: unknown } }>('/api/grilles-mots', async ({ query: { profilId } }, reponse) =>
    chaine(profilId) ? executer(reponse, () => grilles.lireGrilles(profilId)) : invalide(reponse));
  app.post('/api/grilles-mots', async ({ body }, reponse) =>
    typeof body === 'object' && body !== null && chaine((body as Record<string, unknown>)['profilId'])
      ? executer(reponse, () => grilles.garderGrille(body as GarderGrille)) : invalide(reponse));
}
