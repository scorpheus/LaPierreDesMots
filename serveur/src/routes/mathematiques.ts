import type { FastifyInstance, FastifyReply } from 'fastify';
import type { ContexteServeur } from '../configuration.js';
import { creerApiMathematiques } from '@pierre/partage/base';
import { STATUT_HTTP_MATHS } from '@pierre/partage/mathematiques';
import type { FinirPierre, ResultatApiMaths } from '@pierre/partage/mathematiques';

const chaine = (valeur: unknown): valeur is string => typeof valeur === 'string' && valeur.length > 0 && valeur.length <= 200;
const entier = (valeur: unknown): valeur is number => typeof valeur === 'number' && Number.isSafeInteger(valeur) && valeur >= 0;
/** Le chemin, le rang et les comptes sont contrôlés par le service, commun aux deux ports. */
function pierreFinie(valeur: unknown): valeur is FinirPierre {
  if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) return false;
  const corps = valeur as Record<string, unknown>;
  return chaine(corps['profilId']) && entier(corps['generationMaths']) && chaine(corps['cleGeste']) && chaine(corps['chemin']);
}
function envoyer<T>(reponse: FastifyReply, resultat: ResultatApiMaths<T>): FastifyReply {
  if (resultat.ok) return reponse.code(200).send(resultat);
  return reponse.code(STATUT_HTTP_MATHS[resultat.erreur.code]).send(resultat);
}
function invalide(reponse: FastifyReply): FastifyReply {
  return envoyer(reponse, { ok: false, erreur: { code: 'requete-invalide', message: 'La demande de maths est incomplète ou invalide.' } });
}

export function enregistrerRoutesMathematiques(app: FastifyInstance, contexte: ContexteServeur): void {
  const api = creerApiMathematiques(async () => contexte.base, contexte.horloge);
  app.get<{ Querystring: { profilId?: string } }>('/api/mathematiques/etat', async (requete, reponse) =>
    chaine(requete.query.profilId) ? envoyer(reponse, await api.lireEtat(requete.query.profilId)) : invalide(reponse));
  app.get<{ Querystring: { profilId?: string } }>('/api/mathematiques/chemins', async (requete, reponse) =>
    chaine(requete.query.profilId) ? envoyer(reponse, await api.lireChemins(requete.query.profilId)) : invalide(reponse));
  app.post('/api/mathematiques/chemins', async (requete, reponse) =>
    pierreFinie(requete.body) ? envoyer(reponse, await api.finirPierre(requete.body)) : invalide(reponse));
}
