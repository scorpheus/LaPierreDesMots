/*
 * Service worker de La Pierre des Mots.
 *
 * Ce fichier est un MODELE. `scripts/preparer-publication-pages.mjs --finaliser` remplace les
 * cinq marqueurs puis ecrit `client/dist-pwa/service-worker.js`.
 *
 * Cache hybride, volontairement : le noyau (HTML, JS, WASM, polices, SVG, JSON et voix Opus)
 * est installe avant que ce worker ne devienne actif. Les images sont mises en cache a leur
 * premiere lecture, puis prises d'avance en fond quand la page le demande (`images-d-avance.ts`) :
 * elles ne retardent jamais l'installation. « Disponible hors connexion » signifie donc : tout le
 * noyau, les ecrans deja visites, et tout le reste une fois le fond termine.
 *
 * Une image inchangee survit aux mises a jour (T71) : son empreinte fait partie de sa cle. Avant, chaque
 * publication vidait ce cache, et chaque decor attendait de nouveau le reseau a sa premiere visite.
 */
/* global self, caches */

const VERSION = '__PIERRE_VERSION__';
const BASE = '__PIERRE_BASE__';
const PRECACHE = globalThis.__PIERRE_PRECACHE__;
/** Chemin public de chaque image → empreinte de son contenu. */
const EMPREINTES_IMAGES = globalThis.__PIERRE_IMAGES__ ?? {};
/** Chemin public de chaque fichier du noyau → empreinte de son contenu. */
const EMPREINTES_NOYAU = globalThis.__PIERRE_NOYAU__ ?? {};
const CLE_EMPREINTES = `${BASE}__empreintes-noyau.json`;
const PREFIXE = 'pierre-des-mots-pwa-';
const CACHE_NOYAU = `${PREFIXE}noyau-${VERSION}`;
const CACHE_IMAGES = `${PREFIXE}images`;
const INDEX = `${BASE}index.html`;
const TAILLE_LOT = 24;
const ESSAIS_MAXIMUM = 3;
const DELAI_REQUETE_MS = 15_000;

async function prechargerRessource(cache, url) {
  for (let essai = 1; essai <= ESSAIS_MAXIMUM; essai += 1) {
    const annulation = new AbortController();
    const expiration = setTimeout(() => annulation.abort(), DELAI_REQUETE_MS);
    let recuperable = true;
    try {
      const requete = new Request(url, {
        cache: 'reload', credentials: 'same-origin', signal: annulation.signal
      });
      const reponse = await fetch(requete);
      if (!reponse.ok) {
        recuperable = reponse.status === 408 || reponse.status === 429 || reponse.status >= 500;
        await reponse.body?.cancel();
        throw new Error(`precache ${url} : HTTP ${String(reponse.status)}`);
      }
      // Le délai couvre aussi le corps. Un en-tête reçu ne signifie pas que le fichier est complet.
      await cache.put(requete, reponse);
      return;
    } catch (cause) {
      if (!recuperable || essai === ESSAIS_MAXIMUM) throw cause;
    } finally {
      clearTimeout(expiration);
    }
    // Repli borné pour les seules erreurs transitoires, sans recommencer les fichiers déjà reçus.
    await new Promise((resoudre) => setTimeout(resoudre, 250 * 2 ** (essai - 1)));
  }
}

/** Les noyaux des versions precedentes, avec les empreintes qu'elles ont laissees. */
async function lireNoyauxPrecedents() {
  const noms = (await caches.keys()).filter((nom) => nom.startsWith(`${PREFIXE}noyau-`) && nom !== CACHE_NOYAU);
  const precedents = [];
  for (const nom of noms) {
    const cache = await caches.open(nom);
    const empreintes = await (await cache.match(CLE_EMPREINTES))?.json().catch(() => null);
    if (empreintes) precedents.push({ cache, empreintes });
  }
  return precedents;
}

/**
 * Un fichier inchange se recopie de la version precedente au lieu de repasser par le reseau. Seulement sous
 * `assets/`, ou le nom suit le contenu : ailleurs, un fichier servi en retard par le reseau resterait garde.
 */
async function reprendreRessource(cache, url, precedents) {
  if (!url.startsWith(`${BASE}assets/`) || EMPREINTES_NOYAU[url] === undefined) return false;
  for (const precedent of precedents) {
    if (precedent.empreintes[url] !== EMPREINTES_NOYAU[url]) continue;
    const presente = await precedent.cache.match(url, { ignoreVary: true });
    if (presente === undefined) continue;
    await cache.put(url, presente);
    return true;
  }
  return false;
}

async function mettreEnCacheNoyau() {
  const cache = await caches.open(CACHE_NOYAU);
  try {
    const precedents = await lireNoyauxPrecedents();
    for (let debut = 0; debut < PRECACHE.length; debut += TAILLE_LOT) {
      const lot = PRECACHE.slice(debut, debut + TAILLE_LOT);
      // Attendre chaque écriture avant le nettoyage : Promise.all rejetait pendant que les
      // autres réponses remplissaient encore le cache que le catch venait de supprimer.
      const resultats = await Promise.allSettled(lot.map(async (url) => {
        if (!await reprendreRessource(cache, url, precedents)) await prechargerRessource(cache, url);
      }));
      const echec = resultats.find((resultat) => resultat.status === 'rejected');
      if (echec !== undefined) throw echec.reason;
    }
    if (Object.keys(EMPREINTES_NOYAU).length > 0) await cache.put(CLE_EMPREINTES, new Response(JSON.stringify(EMPREINTES_NOYAU)));
  } catch (cause) {
    await caches.delete(CACHE_NOYAU);
    throw cause;
  }
}

self.addEventListener('install', (evenement) => {
  evenement.waitUntil(mettreEnCacheNoyau());
});

function estFenetreDuJeu(client) {
  if (client?.type !== 'window' || typeof client.url !== 'string') return false;
  try {
    const url = new URL(client.url);
    return url.origin === self.location.origin && url.pathname.startsWith(BASE);
  } catch {
    return false;
  }
}

self.addEventListener('message', (evenement) => {
  const type = evenement.data?.type;
  const port = evenement.ports?.[0];
  if (port !== undefined && type === 'pierre:images') {
    evenement.waitUntil(prendreImagesDAvance(evenement.data.lot).then(
      (restantes) => port.postMessage({ ok: true, restantes }),
      () => port.postMessage({ ok: false, message: 'Les images attendront le prochain retour du réseau.' })
    ));
    return;
  }
  if (port === undefined || (type !== 'pierre:version' && type !== 'pierre:activer')) return;

  evenement.waitUntil((async () => {
    try {
      if (type === 'pierre:activer') {
        if (!estFenetreDuJeu(evenement.source)) {
          port.postMessage({ ok: false, message: 'La demande doit venir d’une fenêtre du jeu.' });
          return;
        }
        if (evenement.data.version !== VERSION) {
          port.postMessage({ ok: false, message: 'La version demandée ne correspond plus à cette mise à jour.' });
          return;
        }
      }

      // Un second onglet peut être ouvert avant de recevoir son contrôleur : il compte aussi.
      const fenetres = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
        .filter(estFenetreDuJeu);
      if (type === 'pierre:version') {
        port.postMessage({ ok: true, version: VERSION, fenetres: fenetres.length });
        return;
      }
      if (fenetres.some((client) => client.id !== evenement.source.id)) {
        port.postMessage({
          ok: false,
          message: 'Fermez les autres onglets du jeu avant d’installer la mise à jour.',
        });
        return;
      }

      // L’installation seule ne force jamais le remplacement du worker encore utilisé.
      await self.skipWaiting();
      port.postMessage({ ok: true, version: VERSION });
    } catch {
      port.postMessage({ ok: false, message: 'Impossible de préparer la mise à jour. Réessayez.' });
    }
  })());
});

self.addEventListener('activate', (evenement) => {
  evenement.waitUntil(
    (async () => {
      const noms = await caches.keys();
      await Promise.all(
        noms
          .filter(
            (nom) => nom.startsWith(PREFIXE) && nom !== CACHE_NOYAU && nom !== CACHE_IMAGES
          )
          .map((nom) => caches.delete(nom))
      );
      if (noms.includes(CACHE_IMAGES)) await oublierImagesPerimees();
      await self.clients.claim();
    })()
  );
});

/** Une image sans empreinte connue ne vaut que pour cette version. */
function cleImage(url) {
  return `${self.location.origin}${url.pathname}?empreinte=${EMPREINTES_IMAGES[url.pathname] ?? VERSION}`;
}

async function oublierImagesPerimees() {
  const cache = await caches.open(CACHE_IMAGES);
  const cles = await cache.keys();
  await Promise.all(cles.filter((cle) => cle.url !== cleImage(new URL(cle.url))).map((cle) => cache.delete(cle)));
}

function estImageLourde(url) {
  return /\.(?:avif|jpe?g|png|webp)$/iu.test(url.pathname);
}

function analyserPlage(entete, taille) {
  const correspondance = /^bytes=(\d*)-(\d*)$/u.exec(entete.trim());
  if (correspondance === null) return null;
  const debutTexte = correspondance[1];
  const finTexte = correspondance[2];
  if (debutTexte === '' && finTexte === '') return null;

  let debut;
  let fin;
  if (debutTexte === '') {
    const suffixe = Number(finTexte);
    if (!Number.isFinite(suffixe) || suffixe <= 0) return null;
    debut = Math.max(0, taille - suffixe);
    fin = taille - 1;
  } else {
    debut = Number(debutTexte);
    fin = finTexte === '' ? taille - 1 : Number(finTexte);
  }
  if (!Number.isInteger(debut) || !Number.isInteger(fin) || debut < 0 || debut >= taille) {
    return null;
  }
  return { debut, fin: Math.min(fin, taille - 1) };
}

async function reponsePartielle(reponse, plageDemandee) {
  const octets = await reponse.arrayBuffer();
  const plage = analyserPlage(plageDemandee, octets.byteLength);
  if (plage === null || plage.fin < plage.debut) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${String(octets.byteLength)}` }
    });
  }
  const corps = octets.slice(plage.debut, plage.fin + 1);
  const entetes = new Headers();
  const type = reponse.headers.get('Content-Type');
  if (type !== null) entetes.set('Content-Type', type);
  entetes.set('Accept-Ranges', 'bytes');
  entetes.set('Content-Length', String(corps.byteLength));
  entetes.set(
    'Content-Range',
    `bytes ${String(plage.debut)}-${String(plage.fin)}/${String(octets.byteLength)}`
  );
  return new Response(corps, { status: 206, headers: entetes });
}

async function lireImage(url) {
  const cache = await caches.open(CACHE_IMAGES);
  const cle = cleImage(url);
  const presente = await cache.match(cle, { ignoreVary: true });
  if (presente !== undefined) return presente;
  // `no-cache` : le navigateur verifie son exemplaire, sinon une ancienne image prendrait la nouvelle cle.
  const reponse = await fetch(new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' }));
  if (reponse.ok) await cache.put(cle, reponse.clone());
  return reponse;
}

/** Une image a la fois : le jeu garde le reseau pour ce que l'enfant regarde. */
async function prendreImagesDAvance(lot) {
  const cache = await caches.open(CACHE_IMAGES);
  const presentes = new Set((await cache.keys()).map((cle) => cle.url));
  const manquantes = Object.keys(EMPREINTES_IMAGES).map((chemin) => new URL(chemin, self.location.origin))
    .filter((url) => !presentes.has(cleImage(url)));
  const prises = manquantes.slice(0, lot);
  for (const url of prises) {
    const reponse = await lireImage(url);
    if (!reponse.ok) throw new Error(`image ${url.pathname} : HTTP ${String(reponse.status)}`);
  }
  return manquantes.length - prises.length;
}

self.addEventListener('fetch', (evenement) => {
  const requete = evenement.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  evenement.respondWith(
    (async () => {
      if (requete.mode === 'navigate') {
        const cache = await caches.open(CACHE_NOYAU);
        const index = await cache.match(INDEX, { ignoreSearch: true });
        return index ?? fetch(requete);
      }

      const plage = requete.headers.get('Range');
      if (plage !== null) {
        const sansPlage = new Request(requete.url, { credentials: 'same-origin' });
        const cache = await caches.open(CACHE_NOYAU);
        const complete =
          estImageLourde(url) ? await lireImage(url) : (await cache.match(sansPlage, { ignoreVary: true })) ?? (await fetch(sansPlage));
        return reponsePartielle(complete, plage);
      }

      if (estImageLourde(url)) {
        return lireImage(url);
      }

      const cache = await caches.open(CACHE_NOYAU);
      const noyau = await cache.match(requete, { ignoreVary: true });
      return noyau ?? fetch(requete);
    })()
  );
});
