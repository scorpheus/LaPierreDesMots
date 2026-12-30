/*
 * Service worker de La Pierre des Mots.
 *
 * Ce fichier est un MODELE. `scripts/preparer-publication-pages.mjs --finaliser` remplace les
 * quatre marqueurs puis ecrit `client/dist-pwa/service-worker.js`.
 *
 * Cache hybride, volontairement : le noyau (HTML, JS, WASM, polices, SVG, JSON et voix Opus)
 * est installe avant que ce worker ne devienne actif. Les PNG/WebP/JPEG, environ 187 Mo dans
 * l'etat mesure du depot, sont mis en cache a leur premiere lecture. Ainsi « disponible hors
 * connexion » signifie honnêtement : tout le noyau et tous les ecrans illustres deja visites.
 *
 * Une image inchangee survit aux mises a jour (T71) : son empreinte fait partie de sa cle. Avant, chaque
 * publication vidait ce cache, et chaque decor attendait de nouveau le reseau a sa premiere visite.
 */
/* global self, caches */

const VERSION = '235970c1f07119da';
const BASE = '/LaPierreDesMots/';
const PRECACHE = [
  "/LaPierreDesMots/.vite/manifest.json",
  "/LaPierreDesMots/404.html",
  "/LaPierreDesMots/assets/activites-7IFE15NH.js",
  "/LaPierreDesMots/assets/adaptateur-sqlite-wasm-BS2tuAD_.js",
  "/LaPierreDesMots/assets/aide-gobi-montre-cible.normal.16d5cf94-D9FLCR52.opus",
  "/LaPierreDesMots/assets/aide-gobi-montre-couleur.normal.293474c6-DY6POJC6.opus",
  "/LaPierreDesMots/assets/aide-gobi-relire-consigne.normal.6e817c2f-CRw15hbc.opus",
  "/LaPierreDesMots/assets/aide-gobi-souffle-syllabe.normal.1bbba033-Bap0nSfv.opus",
  "/LaPierreDesMots/assets/aide-gobi-surligne-graphene.normal.8134f11b-C-mY8epe.opus",
  "/LaPierreDesMots/assets/aide-p02K0_sd.svg",
  "/LaPierreDesMots/assets/apparition-B3Oqm2Q5.svg",
  "/LaPierreDesMots/assets/banniere-IwedCa9j.svg",
  "/LaPierreDesMots/assets/bestiaire-BNo_WDm2.svg",
  "/LaPierreDesMots/assets/bibliotheque-C3N8Fr2e.svg",
  "/LaPierreDesMots/assets/brume-CrjCvpBi.svg",
  "/LaPierreDesMots/assets/buee-BFmoDiUk.svg",
  "/LaPierreDesMots/assets/CadreSceneActivite-Dt8AGjQf.js",
  "/LaPierreDesMots/assets/campement-B66OET3w.svg",
  "/LaPierreDesMots/assets/campement-carte.normal.4505365f-BUb7bkc8.opus",
  "/LaPierreDesMots/assets/campement-chaudron.normal.7896797f-ixkUeisi.opus",
  "/LaPierreDesMots/assets/campement-coffre.normal.6d09ac0f-Cmg1djv5.opus",
  "/LaPierreDesMots/assets/campement-feu.normal.329b0a90-Bt1g7ytO.opus",
  "/LaPierreDesMots/assets/campement-grenouille.normal.c6ef9774-QCaM2MbU.opus",
  "/LaPierreDesMots/assets/campement-IFS5-5Al.json",
  "/LaPierreDesMots/assets/campement-livre-ouvert.normal.fb223587-BnMwWXmr.opus",
  "/LaPierreDesMots/assets/campement-panier-de-pommes.normal.32355f1c-DjSGSggF.opus",
  "/LaPierreDesMots/assets/campement-pierre-gravee.normal.549e535c-3CH3F7rk.opus",
  "/LaPierreDesMots/assets/campement-tente.normal.fa31ff09-DbgFngx7.opus",
  "/LaPierreDesMots/assets/carte-monde-v3-3LKIB-1N.svg",
  "/LaPierreDesMots/assets/cartes-CZU4QRk9.svg",
  "/LaPierreDesMots/assets/CestQuoi-CCbXIYr6.js",
  "/LaPierreDesMots/assets/cite-des-histoires-bibliotheque-histoire-02-c2.normal.a5661597-Csuudp03.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c1.normal.91794913-CvDgWCRz.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c2.normal.1b40af02-DXtcmEkz.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c3.normal.3822c60c-fWLOIuSR.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c4.normal.1ad2d227-XDgYABEt.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c5.normal.e2fce046-B0_zJsGe.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c6.normal.c2e9bd78-CvEh4jBh.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c7.normal.f7cc6a0f-C5gfVxtH.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-rayonnages-tri-01-rayon-droite.normal.9542befc-xhgNSn0D.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-rayonnages-tri-01-rayon-gauche.normal.d2a7a22b-DhIyUe9F.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c1.normal.f120a39a-CsbYrOr-.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c2.normal.c22fab4f-BiXLDBoP.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c4.normal.bb152992-B03oWk_b.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c5.normal.c0696cc7-CqT1YW1W.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-01-c2.normal.4692bc08-Afib39sM.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-01-c3.normal.0f689e5c-Bsvl2hta.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c1.normal.7ff47ea1-DFJnldfz.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c2.normal.9e674565-DPAxaOLq.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c3.normal.7a290a6a-6YGy7F5X.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c4.normal.26b9dacb-CNwKWLTH.opus",
  "/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c5.normal.2a8830e9-D3D67uG9.opus",
  "/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c1.normal.093e8fb3-DVWIA6ik.opus",
  "/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c2.normal.50059312-B6kfn4TA.opus",
  "/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c3.normal.01b0857d-DP3m4TVg.opus",
  "/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c4.normal.fd0871fa-BH2NeNP6.opus",
  "/LaPierreDesMots/assets/clairiere-paniers-couleurs-01-panier-des-autres.normal.569f82fd-BaPlITsN.opus",
  "/LaPierreDesMots/assets/clairiere-paniers-couleurs-01-panier-des-couleurs.normal.04ed83a9-DvNyYD0k.opus",
  "/LaPierreDesMots/assets/clairiere-paniers-voyelles-01-panier-du-a.normal.fbad21c6-BEro3FyG.opus",
  "/LaPierreDesMots/assets/clairiere-paniers-voyelles-01-panier-du-i.normal.1f5c7d60-CSUa01gs.opus",
  "/LaPierreDesMots/assets/clairiere-veillee-histoire-01-c2.normal.771de859-qvZQArOY.opus",
  "/LaPierreDesMots/assets/collier-Ab_KlpVI.svg",
  "/LaPierreDesMots/assets/commun-BGaluCk_.js",
  "/LaPierreDesMots/assets/competences-OMAh9bxl.json",
  "/LaPierreDesMots/assets/coquillages-BM65uvex.svg",
  "/LaPierreDesMots/assets/coulee-DYHvFA3G.svg",
  "/LaPierreDesMots/assets/cristal-L00bfdnI.svg",
  "/LaPierreDesMots/assets/DispositionMoteur-BPktHdro.js",
  "/LaPierreDesMots/assets/ductus-minuscules-B8XBqC8V.json",
  "/LaPierreDesMots/assets/echo-conte-DTHgHUJQ.svg",
  "/LaPierreDesMots/assets/echos-BVVjzekT.svg",
  "/LaPierreDesMots/assets/ecole-BK-Txehm.svg",
  "/LaPierreDesMots/assets/ecole-place-jNX_q4hV.svg",
  "/LaPierreDesMots/assets/ecole-v2-DGBEfK6b.svg",
  "/LaPierreDesMots/assets/EcranChevalet-BFQyn75e.js",
  "/LaPierreDesMots/assets/EcranCuisine-DgEq1I89.js",
  "/LaPierreDesMots/assets/EcranDashboard-CSmttoiD.js",
  "/LaPierreDesMots/assets/EcranDebugRecompenses-C73vMXVc.js",
  "/LaPierreDesMots/assets/EcranGalerieParent-Bor6t7XN.js",
  "/LaPierreDesMots/assets/EcranJardin-DdBH3Gi4.js",
  "/LaPierreDesMots/assets/EcranNoeud-B9fUmzCC.js",
  "/LaPierreDesMots/assets/enseigne-BH2kTI7w.svg",
  "/LaPierreDesMots/assets/etoiles-filantes-BB5-xaYc.svg",
  "/LaPierreDesMots/assets/feuilles-DB99FsvZ.svg",
  "/LaPierreDesMots/assets/foret-muette-feuilles-attrape-02-c1.normal.bffb6236-B34RzhT0.opus",
  "/LaPierreDesMots/assets/foret-muette-souche-tri-01-souche-droite.normal.5892d126-CzK44Mdd.opus",
  "/LaPierreDesMots/assets/foret-muette-souche-tri-01-souche-gauche.normal.8460a67f-DvCuA_OU.opus",
  "/LaPierreDesMots/assets/foret-muette-souche-tri-02-souche-droite.normal.e18654e2-xkasB5N0.opus",
  "/LaPierreDesMots/assets/foret-muette-souche-tri-02-souche-gauche.normal.61553fd6-BvC7d5Dj.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c1.normal.57f167af-vyWowasW.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c2.normal.03d114af-XGuAHjvA.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c3.normal.54263032-DFbJ_2wM.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c4.normal.70294e5c-BV1APFQQ.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c5.normal.fb46d489-BoNv4ZHU.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c6.normal.3e411036-DOMiUc9U.opus",
  "/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c7.normal.8a52411a-CVBUT9NL.opus",
  "/LaPierreDesMots/assets/forge-vsYd3Oef.svg",
  "/LaPierreDesMots/assets/fresque-murale-75yQBRgW.svg",
  "/LaPierreDesMots/assets/fresque-yWpnM1i8.svg",
  "/LaPierreDesMots/assets/frise-EQvAs4qp.svg",
  "/LaPierreDesMots/assets/GalerieExercices-CIVblWjy.js",
  "/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c1.normal.4ed6432b-700Q7yJX.opus",
  "/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c2.normal.69d1de9d-VQ88aFoe.opus",
  "/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c3.normal.3b7f8ef3-DUAfdBiw.opus",
  "/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c6.normal.dfc5892d-DCTb78ez.opus",
  "/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c8.normal.bfc183c8-DUGqGUoX.opus",
  "/LaPierreDesMots/assets/galeries-grottes-bd-01-grotte-deux.normal.608f15aa-Cp0Z8Hfc.opus",
  "/LaPierreDesMots/assets/galeries-grottes-bd-01-grotte-un.normal.79457dc6-ezYPfDH3.opus",
  "/LaPierreDesMots/assets/galeries-grottes-fv-01-grotte-deux.normal.935949c5-DRdjNxmM.opus",
  "/LaPierreDesMots/assets/galeries-grottes-fv-01-grotte-un.normal.99a4a2fb-Uq_Ki0oO.opus",
  "/LaPierreDesMots/assets/galeries-miroir-bd-01-c1.normal.23c3cfef-C7WHIbCE.opus",
  "/LaPierreDesMots/assets/galeries-miroir-bp-01-c1.normal.386ccc9d-D5mndOG9.opus",
  "/LaPierreDesMots/assets/galeries-paroi-libre-01-c1.normal.40aef061-Dh0fOY40.opus",
  "/LaPierreDesMots/assets/geodes-D3RddT-c.svg",
  "/LaPierreDesMots/assets/gobi-stades-Bocc4r_k.json",
  "/LaPierreDesMots/assets/grenouilles-BuCMD2GP.svg",
  "/LaPierreDesMots/assets/guirlande-BoZr2VSf.svg",
  "/LaPierreDesMots/assets/hesitation-BBCjGqUA.svg",
  "/LaPierreDesMots/assets/index-BqFvybUD.js",
  "/LaPierreDesMots/assets/index-DRefDHMM.js",
  "/LaPierreDesMots/assets/joie-C4xsL_9o.svg",
  "/LaPierreDesMots/assets/lianes-Llw4yK2T.svg",
  "/LaPierreDesMots/assets/locuteur-bulle.normal.8dad8c39-B5CjukoM.opus",
  "/LaPierreDesMots/assets/locuteur-filou.normal.8dad8c39-DqLszMNw.opus",
  "/LaPierreDesMots/assets/locuteur-gobi.normal.8dad8c39-D4XEviZc.opus",
  "/LaPierreDesMots/assets/locuteur-maitresse.normal.8dad8c39-C1gnM7FI.opus",
  "/LaPierreDesMots/assets/locuteur-narrateur.normal.8dad8c39-_HfqqwHL.opus",
  "/LaPierreDesMots/assets/locuteur-plume.normal.8dad8c39-dG2QiKxu.opus",
  "/LaPierreDesMots/assets/locuteur-roc.normal.8dad8c39-C8KoiqSE.opus",
  "/LaPierreDesMots/assets/luciole-DH4Solvz.svg",
  "/LaPierreDesMots/assets/lucioles-Cs67ijOd.svg",
  "/LaPierreDesMots/assets/manifeste-yn_RQ29t.json",
  "/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c1.normal.6aae9a1b-hutb5MN0.opus",
  "/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c2.normal.85a122e1-BUciX3Qw.opus",
  "/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c3.normal.db964e3a-BmME0QKp.opus",
  "/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c4.normal.b28fed15-YEGWn63X.opus",
  "/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c5.normal.5d8a0093-BzHDHzIC.opus",
  "/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c6.normal.776038f3-DczfMRnB.opus",
  "/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-01-feuille-droite.normal.aabd919a-YMXrdvV6.opus",
  "/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-01-feuille-gauche.normal.d2f13c41-Byy5xulL.opus",
  "/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-02-feuille-droite.normal.f354bac2-Bl47nJpw.opus",
  "/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-02-feuille-gauche.normal.0df336cd-BMzNS8Sy.opus",
  "/LaPierreDesMots/assets/message-B-MGyrbk.svg",
  "/LaPierreDesMots/assets/minuscules-BZoXV0wx.json",
  "/LaPierreDesMots/assets/mot-ami.syllabe.5152cc21-BO-0LHsN.opus",
  "/LaPierreDesMots/assets/mot-assemble.syllabe.63ebfab6-D0ltv2FQ.opus",
  "/LaPierreDesMots/assets/mot-attrape.syllabe.ddaa6f07-CfmRrV4g.opus",
  "/LaPierreDesMots/assets/mot-autres.normal.3f927a48-BdYHY3D8.opus",
  "/LaPierreDesMots/assets/mot-balle.syllabe.a89481fe-Dh4mTOh7.opus",
  "/LaPierreDesMots/assets/mot-ballon.normal.371be576-zmRe_9Jr.opus",
  "/LaPierreDesMots/assets/mot-ballon.syllabe.371be576-DnLfRbNI.opus",
  "/LaPierreDesMots/assets/mot-barque.syllabe.c6e0f975-DtVxY_PV.opus",
  "/LaPierreDesMots/assets/mot-bateau.syllabe.25c9ec1e-B8hYMmCd.opus",
  "/LaPierreDesMots/assets/mot-billot.normal.5b5a1d62-WIZRafjU.opus",
  "/LaPierreDesMots/assets/mot-billot.syllabe.5b5a1d62-B-dJFxNy.opus",
  "/LaPierreDesMots/assets/mot-cadeau.syllabe.620db8af-BRY7Bkfk.opus",
  "/LaPierreDesMots/assets/mot-colorie.syllabe.9de926e8-7AuPXBIF.opus",
  "/LaPierreDesMots/assets/mot-cristal.syllabe.b3f465e9-Cg4fuUj-.opus",
  "/LaPierreDesMots/assets/mot-dernier.syllabe.fe23d0ab-BnfTen8U.opus",
  "/LaPierreDesMots/assets/mot-derniers.syllabe.4f67ef59-B06OGWcS.opus",
  "/LaPierreDesMots/assets/mot-dessin.syllabe.4098b292-Cf-h1KA9.opus",
  "/LaPierreDesMots/assets/mot-drapeau.syllabe.27b86c4e-RbJ-pFGo.opus",
  "/LaPierreDesMots/assets/mot-droite.syllabe.612fd4b4-DLexqCJf.opus",
  "/LaPierreDesMots/assets/mot-ecole.syllabe.f0f772e1-OoJNh3ur.opus",
  "/LaPierreDesMots/assets/mot-enclume.syllabe.aeecec7a-BCXtPyfq.opus",
  "/LaPierreDesMots/assets/mot-escargot.normal.3b144795-CPMw0_ys.opus",
  "/LaPierreDesMots/assets/mot-escargot.syllabe.3b144795-Cx0xRRiy.opus",
  "/LaPierreDesMots/assets/mot-farine.syllabe.192503e6-DP00IzKp.opus",
  "/LaPierreDesMots/assets/mot-fenetres.syllabe.28662666-DXhey6vN.opus",
  "/LaPierreDesMots/assets/mot-feuille.syllabe.b901fe4b-0jhffG3c.opus",
  "/LaPierreDesMots/assets/mot-feuilles.syllabe.62a43c6b-9dtZkB1s.opus",
  "/LaPierreDesMots/assets/mot-fille.syllabe.23588f83-BswwBysI.opus",
  "/LaPierreDesMots/assets/mot-gateau.syllabe.fc330c3b-Bfc_b-qG.opus",
  "/LaPierreDesMots/assets/mot-gauche.syllabe.96cbc489-rfpKE0hi.opus",
  "/LaPierreDesMots/assets/mot-grave.syllabe.ebefe184-BozUyLGM.opus",
  "/LaPierreDesMots/assets/mot-grotte.syllabe.d3521485-JuB-z-Ry.opus",
  "/LaPierreDesMots/assets/mot-histoire.syllabe.d15eec53-CP4ViJh4.opus",
  "/LaPierreDesMots/assets/mot-image.syllabe.6105d6cc-Bhf5rSx8.opus",
  "/LaPierreDesMots/assets/mot-images.syllabe.21b2eed1-CeYYXK_u.opus",
  "/LaPierreDesMots/assets/mot-jardin.syllabe.44a8bb1d-Bq4-c9SD.opus",
  "/LaPierreDesMots/assets/mot-lanterne.syllabe.23df2ca4-8gPv2DSA.opus",
  "/LaPierreDesMots/assets/mot-lapin.syllabe.7b2f2147-292uRNbO.opus",
  "/LaPierreDesMots/assets/mot-luciole.syllabe.47bf7ff9-gjUZZwT_.opus",
  "/LaPierreDesMots/assets/mot-maitresse.syllabe.58493a86-CdBJzIU_.opus",
  "/LaPierreDesMots/assets/mot-maman.syllabe.d271a043-B77bTk1A.opus",
  "/LaPierreDesMots/assets/mot-marche.syllabe.26074bd0-BkUfjK5a.opus",
  "/LaPierreDesMots/assets/mot-marteau.syllabe.ff60b514-DrAkYKvS.opus",
  "/LaPierreDesMots/assets/mot-matin.syllabe.f3cce486-CkAD7bv9.opus",
  "/LaPierreDesMots/assets/mot-montagne.normal.16f3b307-lZpW6RGE.opus",
  "/LaPierreDesMots/assets/mot-montagne.syllabe.16f3b307-DzuGZ3DM.opus",
  "/LaPierreDesMots/assets/mot-nenuphar.normal.ff760d4b-BHUGepcd.opus",
  "/LaPierreDesMots/assets/mot-nenuphar.syllabe.ff760d4b-BZri-kdI.opus",
  "/LaPierreDesMots/assets/mot-orange.syllabe.1b4c9133-Caf1tVsr.opus",
  "/LaPierreDesMots/assets/mot-petite.syllabe.9d11836c-Cp2xTz2M.opus",
  "/LaPierreDesMots/assets/mot-plume.normal.0ef0c490-BPUzuyWv.opus",
  "/LaPierreDesMots/assets/mot-pomme.syllabe.9169bf3e-D0xmyV-A.opus",
  "/LaPierreDesMots/assets/mot-range.syllabe.2269c0be-DiEfIjB2.opus",
  "/LaPierreDesMots/assets/mot-rideau.syllabe.b6584c5b-PQjI3pae.opus",
  "/LaPierreDesMots/assets/mot-syllabe.syllabe.60461a93-CZViOFv9.opus",
  "/LaPierreDesMots/assets/mot-syllabes.syllabe.d98e3cad-p8ct9J3G.opus",
  "/LaPierreDesMots/assets/mot-tableau.syllabe.5f0974ee-BIkemM1g.opus",
  "/LaPierreDesMots/assets/mot-trouve.syllabe.d8631f57-Oi5U9sWw.opus",
  "/LaPierreDesMots/assets/mot-viande.syllabe.6c910eb0-BSaC3uKV.opus",
  "/LaPierreDesMots/assets/mot-violet.syllabe.22d2084f-D7-gx6mn.opus",
  "/LaPierreDesMots/assets/mot-voiture.syllabe.6ac56698-57jnrBO3.opus",
  "/LaPierreDesMots/assets/MoteurLibre-CIpgYvz5.js",
  "/LaPierreDesMots/assets/nenuphars-D1XEdgCp.svg",
  "/LaPierreDesMots/assets/oiseau-FBCoe-WG.svg",
  "/LaPierreDesMots/assets/orage-2MJkMS12.svg",
  "/LaPierreDesMots/assets/paniers-Ci1wActs.svg",
  "/LaPierreDesMots/assets/Panneau-B4856PK_.js",
  "/LaPierreDesMots/assets/parapluie-xj_jpAmg.svg",
  "/LaPierreDesMots/assets/ParcoursChemins-u9PDcDZn.js",
  "/LaPierreDesMots/assets/paroi-libre-DBhH1Jh2.svg",
  "/LaPierreDesMots/assets/partage-aD04-ase.js",
  "/LaPierreDesMots/assets/partage-vallee-BgN7aMWT.js",
  "/LaPierreDesMots/assets/pas-japonais-tp6CkWy7.svg",
  "/LaPierreDesMots/assets/passage-BBo75E7t.svg",
  "/LaPierreDesMots/assets/pellicule-dV3TP-hu.svg",
  "/LaPierreDesMots/assets/pierre-gL_LryVd.svg",
  "/LaPierreDesMots/assets/poisson-T3d7wgfp.svg",
  "/LaPierreDesMots/assets/poissons-B2yEcocG.svg",
  "/LaPierreDesMots/assets/ponton-BAopEDcG.svg",
  "/LaPierreDesMots/assets/ponts-DnMR1Jxq.svg",
  "/LaPierreDesMots/assets/port-local-B2_bsB6a.js",
  "/LaPierreDesMots/assets/rayonnages-BeJ6vWwN.svg",
  "/LaPierreDesMots/assets/referentiels-Dkz15O57.js",
  "/LaPierreDesMots/assets/regions-DeBlE4Jj.json",
  "/LaPierreDesMots/assets/repos-DBQqkFKN.svg",
  "/LaPierreDesMots/assets/roseaux-D1etFX69.svg",
  "/LaPierreDesMots/assets/sable-CvRf_qDg.svg",
  "/LaPierreDesMots/assets/soleil-CVU_LB_i.svg",
  "/LaPierreDesMots/assets/souche-DCHNaS0B.svg",
  "/LaPierreDesMots/assets/sqlite-wasm.worker-C5yZby0v.js",
  "/LaPierreDesMots/assets/sqlite3-BVKGSWc-.wasm",
  "/LaPierreDesMots/assets/sqlite3-opfs-async-proxy-D_xnb1D8.js",
  "/LaPierreDesMots/assets/sqlite3-worker1-B532Kw8W.js",
  "/LaPierreDesMots/assets/stade-1-CthjjCEp.svg",
  "/LaPierreDesMots/assets/stade-10-CZ7_Z-rx.svg",
  "/LaPierreDesMots/assets/stade-2-Cqn-wJEu.svg",
  "/LaPierreDesMots/assets/stade-3-BX1TgdiU.svg",
  "/LaPierreDesMots/assets/stade-4-BDV0NFIT.svg",
  "/LaPierreDesMots/assets/stade-5-DGn9Kokz.svg",
  "/LaPierreDesMots/assets/stade-6-Kp2v33JV.svg",
  "/LaPierreDesMots/assets/stade-7-CG1WPJN5.svg",
  "/LaPierreDesMots/assets/stade-8-CB2Ros1z.svg",
  "/LaPierreDesMots/assets/stade-9-BPM2raNh.svg",
  "/LaPierreDesMots/assets/stalagmites-D7RvGHa5.svg",
  "/LaPierreDesMots/assets/style-A-hzC_xf.css",
  "/LaPierreDesMots/assets/tapis-Do3rL1TA.svg",
  "/LaPierreDesMots/assets/theatre-ombres-sezFftCi.svg",
  "/LaPierreDesMots/assets/train-DUP2gaNd.svg",
  "/LaPierreDesMots/assets/veillee-automne-CS7C5A2G.svg",
  "/LaPierreDesMots/assets/veillee-DjFouPXW.svg",
  "/LaPierreDesMots/assets/veine-20F4Jbxj.svg",
  "/LaPierreDesMots/assets/VisiteDesEcrans-Cu7R6m6Z.js",
  "/LaPierreDesMots/assets/vitrail-D5w1Z3Hp.svg",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c1.normal.3fc70897-CpDo00A4.opus",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c2.normal.8dcf50d9-6no27JNG.opus",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c3.normal.d854bb3f-p9RMjLaj.opus",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c4.normal.dd0030a4-HcKC6k_w.opus",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c6.normal.0570fb33-C7T7b42O.opus",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c7.normal.d2600f70-DCaNI22d.opus",
  "/LaPierreDesMots/assets/volcan-forge-colorie-01-c8.normal.cd6253a4-C8bfV-3r.opus",
  "/LaPierreDesMots/assets/volcan-wagons-tri-01-wagon-droite.normal.d3ab3b07-C6EDm3WC.opus",
  "/LaPierreDesMots/assets/volcan-wagons-tri-01-wagon-gauche.normal.cd9bdddb-1NomKvfP.opus",
  "/LaPierreDesMots/assets/volcan-wagons-tri-01-wagon-milieu.normal.93fc5f2c-lGe_2WCY.opus",
  "/LaPierreDesMots/assets/volcan-wagons-tri-02-wagon-gauche.normal.b1ff73c7-DzorLug9.opus",
  "/LaPierreDesMots/assets/volcan-wagons-tri-02-wagon-milieu.normal.1576ca5f-vSg04-dQ.opus",
  "/LaPierreDesMots/assets/wagons-DKqS6zvD.svg",
  "/LaPierreDesMots/audio/aides-gobi/aide-gobi-montre-cible.normal.16d5cf94.opus",
  "/LaPierreDesMots/audio/aides-gobi/aide-gobi-montre-couleur.normal.293474c6.opus",
  "/LaPierreDesMots/audio/aides-gobi/aide-gobi-relire-consigne.normal.6e817c2f.opus",
  "/LaPierreDesMots/audio/aides-gobi/aide-gobi-souffle-syllabe.normal.1bbba033.opus",
  "/LaPierreDesMots/audio/aides-gobi/aide-gobi-surligne-graphene.normal.8134f11b.opus",
  "/LaPierreDesMots/audio/campement/campement-carte.normal.4505365f.opus",
  "/LaPierreDesMots/audio/campement/campement-chaudron.normal.7896797f.opus",
  "/LaPierreDesMots/audio/campement/campement-coffre.normal.6d09ac0f.opus",
  "/LaPierreDesMots/audio/campement/campement-feu.normal.329b0a90.opus",
  "/LaPierreDesMots/audio/campement/campement-grenouille.normal.c6ef9774.opus",
  "/LaPierreDesMots/audio/campement/campement-livre-ouvert.normal.fb223587.opus",
  "/LaPierreDesMots/audio/campement/campement-lunette.normal.1d0d17a6.opus",
  "/LaPierreDesMots/audio/campement/campement-panier-de-pommes.normal.32355f1c.opus",
  "/LaPierreDesMots/audio/campement/campement-pierre-gravee.normal.549e535c.opus",
  "/LaPierreDesMots/audio/campement/campement-tente.normal.fa31ff09.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-bibliotheque-histoire-02-c2.normal.a5661597.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-bibliotheque-histoire-02-c3.normal.c2e31c0d.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c1.normal.91794913.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c2.normal.1b40af02.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c3.normal.3822c60c.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c4.normal.1ad2d227.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c5.normal.e2fce046.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c6.normal.c2e9bd78.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-fresque-murale-colorie-01-c7.normal.f7cc6a0f.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-rayonnages-tri-01-rayon-droite.normal.9542befc.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-rayonnages-tri-01-rayon-gauche.normal.d2a7a22b.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-theatre-ombres-histoire-01-c1.normal.f120a39a.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-theatre-ombres-histoire-01-c2.normal.c22fab4f.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-theatre-ombres-histoire-01-c4.normal.bb152992.opus",
  "/LaPierreDesMots/audio/cite-des-histoires/cite-des-histoires-theatre-ombres-histoire-01-c5.normal.c0696cc7.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-01-c2.normal.4692bc08.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-01-c3.normal.0f689e5c.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-03-mots-outils-c1.normal.7ff47ea1.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-03-mots-outils-c2.normal.9e674565.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-03-mots-outils-c3.normal.7a290a6a.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-03-mots-outils-c4.normal.26b9dacb.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-ecole-03-mots-outils-c5.normal.2a8830e9.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-lucioles-attrape-01-c1.normal.093e8fb3.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-lucioles-attrape-01-c2.normal.50059312.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-lucioles-attrape-01-c3.normal.01b0857d.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-lucioles-attrape-01-c4.normal.fd0871fa.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-paniers-couleurs-01-panier-des-autres.normal.569f82fd.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-paniers-couleurs-01-panier-des-couleurs.normal.04ed83a9.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-paniers-voyelles-01-panier-du-a.normal.fbad21c6.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-paniers-voyelles-01-panier-du-i.normal.1f5c7d60.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-veillee-histoire-01-c1.normal.e9c10bb8.opus",
  "/LaPierreDesMots/audio/clairiere/clairiere-veillee-histoire-01-c2.normal.771de859.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-feuilles-attrape-02-c1.normal.bffb6236.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-souche-tri-01-souche-droite.normal.5892d126.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-souche-tri-01-souche-gauche.normal.8460a67f.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-souche-tri-02-souche-droite.normal.e18654e2.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-souche-tri-02-souche-gauche.normal.61553fd6.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c1.normal.57f167af.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c2.normal.03d114af.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c3.normal.54263032.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c4.normal.70294e5c.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c5.normal.fb46d489.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c6.normal.3e411036.opus",
  "/LaPierreDesMots/audio/foret-muette/foret-muette-tapis-colorie-01-c7.normal.8a52411a.opus",
  "/LaPierreDesMots/audio/galeries/galeries-echo-conte-histoire-01-c1.normal.4ed6432b.opus",
  "/LaPierreDesMots/audio/galeries/galeries-echo-conte-histoire-01-c2.normal.69d1de9d.opus",
  "/LaPierreDesMots/audio/galeries/galeries-echo-conte-histoire-01-c3.normal.3b7f8ef3.opus",
  "/LaPierreDesMots/audio/galeries/galeries-echo-conte-histoire-01-c6.normal.dfc5892d.opus",
  "/LaPierreDesMots/audio/galeries/galeries-echo-conte-histoire-01-c8.normal.bfc183c8.opus",
  "/LaPierreDesMots/audio/galeries/galeries-grottes-bd-01-grotte-deux.normal.608f15aa.opus",
  "/LaPierreDesMots/audio/galeries/galeries-grottes-bd-01-grotte-un.normal.79457dc6.opus",
  "/LaPierreDesMots/audio/galeries/galeries-grottes-fv-01-grotte-deux.normal.935949c5.opus",
  "/LaPierreDesMots/audio/galeries/galeries-grottes-fv-01-grotte-un.normal.99a4a2fb.opus",
  "/LaPierreDesMots/audio/galeries/galeries-miroir-bd-01-c1.normal.23c3cfef.opus",
  "/LaPierreDesMots/audio/galeries/galeries-miroir-bp-01-c1.normal.386ccc9d.opus",
  "/LaPierreDesMots/audio/galeries/galeries-paroi-libre-01-c1.normal.40aef061.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-bulle.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-filou.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-gobi.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-maitresse.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-narrateur.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-plume.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/locuteurs/locuteur-roc.normal.8dad8c39.opus",
  "/LaPierreDesMots/audio/manifeste.json",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-brume-colorie-01-c1.normal.6aae9a1b.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-brume-colorie-01-c2.normal.85a122e1.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-brume-colorie-01-c3.normal.db964e3a.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-brume-colorie-01-c4.normal.b28fed15.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-brume-colorie-01-c5.normal.5d8a0093.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-brume-colorie-01-c6.normal.776038f3.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-grenouilles-tri-01-feuille-droite.normal.aabd919a.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-grenouilles-tri-01-feuille-gauche.normal.d2f13c41.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-grenouilles-tri-02-feuille-droite.normal.f354bac2.opus",
  "/LaPierreDesMots/audio/marais-jumeau/marais-jumeau-grenouilles-tri-02-feuille-gauche.normal.0df336cd.opus",
  "/LaPierreDesMots/audio/mots/mot-ami.normal.5152cc21.opus",
  "/LaPierreDesMots/audio/mots/mot-ami.syllabe.5152cc21.opus",
  "/LaPierreDesMots/audio/mots/mot-arbre.normal.5b81c7c3.opus",
  "/LaPierreDesMots/audio/mots/mot-arbre.syllabe.5b81c7c3.opus",
  "/LaPierreDesMots/audio/mots/mot-arbres.normal.b08004b5.opus",
  "/LaPierreDesMots/audio/mots/mot-arbres.syllabe.b08004b5.opus",
  "/LaPierreDesMots/audio/mots/mot-assemble.normal.63ebfab6.opus",
  "/LaPierreDesMots/audio/mots/mot-assemble.syllabe.63ebfab6.opus",
  "/LaPierreDesMots/audio/mots/mot-attrape.normal.ddaa6f07.opus",
  "/LaPierreDesMots/audio/mots/mot-attrape.syllabe.ddaa6f07.opus",
  "/LaPierreDesMots/audio/mots/mot-autres.normal.3f927a48.opus",
  "/LaPierreDesMots/audio/mots/mot-autres.syllabe.3f927a48.opus",
  "/LaPierreDesMots/audio/mots/mot-bain.normal.e39456c1.opus",
  "/LaPierreDesMots/audio/mots/mot-bain.syllabe.e39456c1.opus",
  "/LaPierreDesMots/audio/mots/mot-balle.normal.a89481fe.opus",
  "/LaPierreDesMots/audio/mots/mot-balle.syllabe.a89481fe.opus",
  "/LaPierreDesMots/audio/mots/mot-ballon.normal.371be576.opus",
  "/LaPierreDesMots/audio/mots/mot-ballon.syllabe.371be576.opus",
  "/LaPierreDesMots/audio/mots/mot-banc.normal.d9ad4a57.opus",
  "/LaPierreDesMots/audio/mots/mot-banc.syllabe.d9ad4a57.opus",
  "/LaPierreDesMots/audio/mots/mot-barque.normal.c6e0f975.opus",
  "/LaPierreDesMots/audio/mots/mot-barque.syllabe.c6e0f975.opus",
  "/LaPierreDesMots/audio/mots/mot-bas.normal.cc9fa8a9.opus",
  "/LaPierreDesMots/audio/mots/mot-bas.syllabe.cc9fa8a9.opus",
  "/LaPierreDesMots/audio/mots/mot-bateau.normal.25c9ec1e.opus",
  "/LaPierreDesMots/audio/mots/mot-bateau.syllabe.25c9ec1e.opus",
  "/LaPierreDesMots/audio/mots/mot-billot.normal.5b5a1d62.opus",
  "/LaPierreDesMots/audio/mots/mot-billot.syllabe.5b5a1d62.opus",
  "/LaPierreDesMots/audio/mots/mot-bleu.normal.50ab0299.opus",
  "/LaPierreDesMots/audio/mots/mot-bleu.syllabe.50ab0299.opus",
  "/LaPierreDesMots/audio/mots/mot-bol.normal.cd8b78cd.opus",
  "/LaPierreDesMots/audio/mots/mot-bol.syllabe.cd8b78cd.opus",
  "/LaPierreDesMots/audio/mots/mot-bon.normal.72b90a0d.opus",
  "/LaPierreDesMots/audio/mots/mot-bon.syllabe.72b90a0d.opus",
  "/LaPierreDesMots/audio/mots/mot-boule.normal.c75e7e2c.opus",
  "/LaPierreDesMots/audio/mots/mot-boule.syllabe.c75e7e2c.opus",
  "/LaPierreDesMots/audio/mots/mot-brun.normal.3fa8a7bb.opus",
  "/LaPierreDesMots/audio/mots/mot-brun.syllabe.3fa8a7bb.opus",
  "/LaPierreDesMots/audio/mots/mot-cadeau.normal.620db8af.opus",
  "/LaPierreDesMots/audio/mots/mot-cadeau.syllabe.620db8af.opus",
  "/LaPierreDesMots/audio/mots/mot-cahier.normal.c567233f.opus",
  "/LaPierreDesMots/audio/mots/mot-cahier.syllabe.c567233f.opus",
  "/LaPierreDesMots/audio/mots/mot-caillou.normal.2e266839.opus",
  "/LaPierreDesMots/audio/mots/mot-caillou.syllabe.2e266839.opus",
  "/LaPierreDesMots/audio/mots/mot-chapeau.normal.b54ae0fe.opus",
  "/LaPierreDesMots/audio/mots/mot-chapeau.syllabe.b54ae0fe.opus",
  "/LaPierreDesMots/audio/mots/mot-chat.normal.31e06f7d.opus",
  "/LaPierreDesMots/audio/mots/mot-chat.syllabe.31e06f7d.opus",
  "/LaPierreDesMots/audio/mots/mot-chaud.normal.9b53eea6.opus",
  "/LaPierreDesMots/audio/mots/mot-chaud.syllabe.9b53eea6.opus",
  "/LaPierreDesMots/audio/mots/mot-ciel.normal.9d4f829a.opus",
  "/LaPierreDesMots/audio/mots/mot-ciel.syllabe.9d4f829a.opus",
  "/LaPierreDesMots/audio/mots/mot-citron.normal.191f148d.opus",
  "/LaPierreDesMots/audio/mots/mot-citron.syllabe.191f148d.opus",
  "/LaPierreDesMots/audio/mots/mot-colorie.normal.9de926e8.opus",
  "/LaPierreDesMots/audio/mots/mot-colorie.syllabe.9de926e8.opus",
  "/LaPierreDesMots/audio/mots/mot-coq.normal.9a3071b8.opus",
  "/LaPierreDesMots/audio/mots/mot-coq.syllabe.9a3071b8.opus",
  "/LaPierreDesMots/audio/mots/mot-couleur.normal.cb1d1dbb.opus",
  "/LaPierreDesMots/audio/mots/mot-couleur.syllabe.cb1d1dbb.opus",
  "/LaPierreDesMots/audio/mots/mot-cour.normal.4917b6fb.opus",
  "/LaPierreDesMots/audio/mots/mot-cour.syllabe.4917b6fb.opus",
  "/LaPierreDesMots/audio/mots/mot-cristal.normal.b3f465e9.opus",
  "/LaPierreDesMots/audio/mots/mot-cristal.syllabe.b3f465e9.opus",
  "/LaPierreDesMots/audio/mots/mot-dernier.normal.fe23d0ab.opus",
  "/LaPierreDesMots/audio/mots/mot-dernier.syllabe.fe23d0ab.opus",
  "/LaPierreDesMots/audio/mots/mot-derniers.normal.4f67ef59.opus",
  "/LaPierreDesMots/audio/mots/mot-derniers.syllabe.4f67ef59.opus",
  "/LaPierreDesMots/audio/mots/mot-dessin.normal.4098b292.opus",
  "/LaPierreDesMots/audio/mots/mot-dessin.syllabe.4098b292.opus",
  "/LaPierreDesMots/audio/mots/mot-drapeau.normal.27b86c4e.opus",
  "/LaPierreDesMots/audio/mots/mot-drapeau.syllabe.27b86c4e.opus",
  "/LaPierreDesMots/audio/mots/mot-droite.normal.612fd4b4.opus",
  "/LaPierreDesMots/audio/mots/mot-droite.syllabe.612fd4b4.opus",
  "/LaPierreDesMots/audio/mots/mot-eau.normal.c9b12f5e.opus",
  "/LaPierreDesMots/audio/mots/mot-eau.syllabe.c9b12f5e.opus",
  "/LaPierreDesMots/audio/mots/mot-ecole.normal.f0f772e1.opus",
  "/LaPierreDesMots/audio/mots/mot-ecole.syllabe.f0f772e1.opus",
  "/LaPierreDesMots/audio/mots/mot-enclume.normal.aeecec7a.opus",
  "/LaPierreDesMots/audio/mots/mot-enclume.syllabe.aeecec7a.opus",
  "/LaPierreDesMots/audio/mots/mot-enfant.normal.d244f9e1.opus",
  "/LaPierreDesMots/audio/mots/mot-enfant.syllabe.d244f9e1.opus",
  "/LaPierreDesMots/audio/mots/mot-entends.normal.ebece743.opus",
  "/LaPierreDesMots/audio/mots/mot-entends.syllabe.ebece743.opus",
  "/LaPierreDesMots/audio/mots/mot-escargot.normal.3b144795.opus",
  "/LaPierreDesMots/audio/mots/mot-escargot.syllabe.3b144795.opus",
  "/LaPierreDesMots/audio/mots/mot-farine.normal.192503e6.opus",
  "/LaPierreDesMots/audio/mots/mot-farine.syllabe.192503e6.opus",
  "/LaPierreDesMots/audio/mots/mot-fenetres.normal.28662666.opus",
  "/LaPierreDesMots/audio/mots/mot-fenetres.syllabe.28662666.opus",
  "/LaPierreDesMots/audio/mots/mot-feu.normal.d23e0043.opus",
  "/LaPierreDesMots/audio/mots/mot-feu.syllabe.d23e0043.opus",
  "/LaPierreDesMots/audio/mots/mot-feuille.normal.b901fe4b.opus",
  "/LaPierreDesMots/audio/mots/mot-feuille.syllabe.b901fe4b.opus",
  "/LaPierreDesMots/audio/mots/mot-feuilles.normal.62a43c6b.opus",
  "/LaPierreDesMots/audio/mots/mot-feuilles.syllabe.62a43c6b.opus",
  "/LaPierreDesMots/audio/mots/mot-fille.normal.23588f83.opus",
  "/LaPierreDesMots/audio/mots/mot-fille.syllabe.23588f83.opus",
  "/LaPierreDesMots/audio/mots/mot-fleurs.normal.a23faa7d.opus",
  "/LaPierreDesMots/audio/mots/mot-fleurs.syllabe.a23faa7d.opus",
  "/LaPierreDesMots/audio/mots/mot-four.normal.04efaf08.opus",
  "/LaPierreDesMots/audio/mots/mot-four.syllabe.04efaf08.opus",
  "/LaPierreDesMots/audio/mots/mot-froid.normal.1cf63f8c.opus",
  "/LaPierreDesMots/audio/mots/mot-froid.syllabe.1cf63f8c.opus",
  "/LaPierreDesMots/audio/mots/mot-gant.normal.9b795bba.opus",
  "/LaPierreDesMots/audio/mots/mot-gant.syllabe.9b795bba.opus",
  "/LaPierreDesMots/audio/mots/mot-gateau.normal.fc330c3b.opus",
  "/LaPierreDesMots/audio/mots/mot-gateau.syllabe.fc330c3b.opus",
  "/LaPierreDesMots/audio/mots/mot-gauche.normal.96cbc489.opus",
  "/LaPierreDesMots/audio/mots/mot-gauche.syllabe.96cbc489.opus",
  "/LaPierreDesMots/audio/mots/mot-gobi.normal.ed7206a0.opus",
  "/LaPierreDesMots/audio/mots/mot-gobi.syllabe.ed7206a0.opus",
  "/LaPierreDesMots/audio/mots/mot-grand.normal.4361cc01.opus",
  "/LaPierreDesMots/audio/mots/mot-grand.syllabe.4361cc01.opus",
  "/LaPierreDesMots/audio/mots/mot-grave.normal.ebefe184.opus",
  "/LaPierreDesMots/audio/mots/mot-grave.syllabe.ebefe184.opus",
  "/LaPierreDesMots/audio/mots/mot-grotte.normal.d3521485.opus",
  "/LaPierreDesMots/audio/mots/mot-grotte.syllabe.d3521485.opus",
  "/LaPierreDesMots/audio/mots/mot-haut.normal.8a627e1a.opus",
  "/LaPierreDesMots/audio/mots/mot-haut.syllabe.8a627e1a.opus",
  "/LaPierreDesMots/audio/mots/mot-hibou.normal.45e24a00.opus",
  "/LaPierreDesMots/audio/mots/mot-hibou.syllabe.45e24a00.opus",
  "/LaPierreDesMots/audio/mots/mot-histoire.normal.d15eec53.opus",
  "/LaPierreDesMots/audio/mots/mot-histoire.syllabe.d15eec53.opus",
  "/LaPierreDesMots/audio/mots/mot-image.normal.6105d6cc.opus",
  "/LaPierreDesMots/audio/mots/mot-image.syllabe.6105d6cc.opus",
  "/LaPierreDesMots/audio/mots/mot-images.normal.21b2eed1.opus",
  "/LaPierreDesMots/audio/mots/mot-images.syllabe.21b2eed1.opus",
  "/LaPierreDesMots/audio/mots/mot-jardin.normal.44a8bb1d.opus",
  "/LaPierreDesMots/audio/mots/mot-jardin.syllabe.44a8bb1d.opus",
  "/LaPierreDesMots/audio/mots/mot-jaune.normal.d0a127e3.opus",
  "/LaPierreDesMots/audio/mots/mot-jaune.syllabe.d0a127e3.opus",
  "/LaPierreDesMots/audio/mots/mot-jaunes.normal.b34eda92.opus",
  "/LaPierreDesMots/audio/mots/mot-jaunes.syllabe.b34eda92.opus",
  "/LaPierreDesMots/audio/mots/mot-joue.normal.de4b90d9.opus",
  "/LaPierreDesMots/audio/mots/mot-joue.syllabe.de4b90d9.opus",
  "/LaPierreDesMots/audio/mots/mot-jour.normal.b5977b83.opus",
  "/LaPierreDesMots/audio/mots/mot-jour.syllabe.b5977b83.opus",
  "/LaPierreDesMots/audio/mots/mot-lanterne.normal.23df2ca4.opus",
  "/LaPierreDesMots/audio/mots/mot-lanterne.syllabe.23df2ca4.opus",
  "/LaPierreDesMots/audio/mots/mot-lapin.normal.7b2f2147.opus",
  "/LaPierreDesMots/audio/mots/mot-lapin.syllabe.7b2f2147.opus",
  "/LaPierreDesMots/audio/mots/mot-lettre.normal.1a48b8a2.opus",
  "/LaPierreDesMots/audio/mots/mot-lettre.syllabe.1a48b8a2.opus",
  "/LaPierreDesMots/audio/mots/mot-lis.normal.afc0b0d1.opus",
  "/LaPierreDesMots/audio/mots/mot-lis.syllabe.afc0b0d1.opus",
  "/LaPierreDesMots/audio/mots/mot-lu.normal.80c0fcbb.opus",
  "/LaPierreDesMots/audio/mots/mot-lu.syllabe.80c0fcbb.opus",
  "/LaPierreDesMots/audio/mots/mot-luciole.normal.47bf7ff9.opus",
  "/LaPierreDesMots/audio/mots/mot-luciole.syllabe.47bf7ff9.opus",
  "/LaPierreDesMots/audio/mots/mot-lune.normal.5c7f259c.opus",
  "/LaPierreDesMots/audio/mots/mot-lune.syllabe.5c7f259c.opus",
  "/LaPierreDesMots/audio/mots/mot-main.normal.0d6e4079.opus",
  "/LaPierreDesMots/audio/mots/mot-main.syllabe.0d6e4079.opus",
  "/LaPierreDesMots/audio/mots/mot-maitresse.normal.58493a86.opus",
  "/LaPierreDesMots/audio/mots/mot-maitresse.syllabe.58493a86.opus",
  "/LaPierreDesMots/audio/mots/mot-maman.normal.d271a043.opus",
  "/LaPierreDesMots/audio/mots/mot-maman.syllabe.d271a043.opus",
  "/LaPierreDesMots/audio/mots/mot-marche.normal.26074bd0.opus",
  "/LaPierreDesMots/audio/mots/mot-marche.syllabe.26074bd0.opus",
  "/LaPierreDesMots/audio/mots/mot-marteau.normal.ff60b514.opus",
  "/LaPierreDesMots/audio/mots/mot-marteau.syllabe.ff60b514.opus",
  "/LaPierreDesMots/audio/mots/mot-matin.normal.f3cce486.opus",
  "/LaPierreDesMots/audio/mots/mot-matin.syllabe.f3cce486.opus",
  "/LaPierreDesMots/audio/mots/mot-montagne.normal.16f3b307.opus",
  "/LaPierreDesMots/audio/mots/mot-montagne.syllabe.16f3b307.opus",
  "/LaPierreDesMots/audio/mots/mot-mot.normal.01459f1a.opus",
  "/LaPierreDesMots/audio/mots/mot-mot.syllabe.01459f1a.opus",
  "/LaPierreDesMots/audio/mots/mot-mots.normal.c8c589d0.opus",
  "/LaPierreDesMots/audio/mots/mot-mots.syllabe.c8c589d0.opus",
  "/LaPierreDesMots/audio/mots/mot-nenuphar.normal.ff760d4b.opus",
  "/LaPierreDesMots/audio/mots/mot-nenuphar.syllabe.ff760d4b.opus",
  "/LaPierreDesMots/audio/mots/mot-nid.normal.fad9ac0e.opus",
  "/LaPierreDesMots/audio/mots/mot-nid.syllabe.fad9ac0e.opus",
  "/LaPierreDesMots/audio/mots/mot-noir.normal.c203c6bc.opus",
  "/LaPierreDesMots/audio/mots/mot-noir.syllabe.c203c6bc.opus",
  "/LaPierreDesMots/audio/mots/mot-oiseau.normal.1fb96943.opus",
  "/LaPierreDesMots/audio/mots/mot-oiseau.syllabe.1fb96943.opus",
  "/LaPierreDesMots/audio/mots/mot-ombre.normal.a777e4bc.opus",
  "/LaPierreDesMots/audio/mots/mot-ombre.syllabe.a777e4bc.opus",
  "/LaPierreDesMots/audio/mots/mot-ont.normal.f2b39dda.opus",
  "/LaPierreDesMots/audio/mots/mot-ont.syllabe.f2b39dda.opus",
  "/LaPierreDesMots/audio/mots/mot-orange.normal.1b4c9133.opus",
  "/LaPierreDesMots/audio/mots/mot-orange.syllabe.1b4c9133.opus",
  "/LaPierreDesMots/audio/mots/mot-ordre.normal.84952c95.opus",
  "/LaPierreDesMots/audio/mots/mot-ordre.syllabe.84952c95.opus",
  "/LaPierreDesMots/audio/mots/mot-ou.normal.e4e8fba4.opus",
  "/LaPierreDesMots/audio/mots/mot-ou.syllabe.e4e8fba4.opus",
  "/LaPierreDesMots/audio/mots/mot-ours.normal.ae0bec9e.opus",
  "/LaPierreDesMots/audio/mots/mot-ours.syllabe.ae0bec9e.opus",
  "/LaPierreDesMots/audio/mots/mot-page.normal.3660315a.opus",
  "/LaPierreDesMots/audio/mots/mot-page.syllabe.3660315a.opus",
  "/LaPierreDesMots/audio/mots/mot-pain.normal.5c78c8e7.opus",
  "/LaPierreDesMots/audio/mots/mot-pain.syllabe.5c78c8e7.opus",
  "/LaPierreDesMots/audio/mots/mot-panier.normal.edfbc24a.opus",
  "/LaPierreDesMots/audio/mots/mot-panier.syllabe.edfbc24a.opus",
  "/LaPierreDesMots/audio/mots/mot-pas.normal.7f1f073d.opus",
  "/LaPierreDesMots/audio/mots/mot-pas.syllabe.7f1f073d.opus",
  "/LaPierreDesMots/audio/mots/mot-petit.normal.8e3cefcb.opus",
  "/LaPierreDesMots/audio/mots/mot-petit.syllabe.8e3cefcb.opus",
  "/LaPierreDesMots/audio/mots/mot-petite.normal.9d11836c.opus",
  "/LaPierreDesMots/audio/mots/mot-petite.syllabe.9d11836c.opus",
  "/LaPierreDesMots/audio/mots/mot-photo.normal.55c64d0f.opus",
  "/LaPierreDesMots/audio/mots/mot-photo.syllabe.55c64d0f.opus",
  "/LaPierreDesMots/audio/mots/mot-phrase.normal.c00062f7.opus",
  "/LaPierreDesMots/audio/mots/mot-phrase.syllabe.c00062f7.opus",
  "/LaPierreDesMots/audio/mots/mot-pierre.normal.d5a5d66b.opus",
  "/LaPierreDesMots/audio/mots/mot-pierre.syllabe.d5a5d66b.opus",
  "/LaPierreDesMots/audio/mots/mot-plume.normal.0ef0c490.opus",
  "/LaPierreDesMots/audio/mots/mot-plume.syllabe.0ef0c490.opus",
  "/LaPierreDesMots/audio/mots/mot-poire.normal.e7854e19.opus",
  "/LaPierreDesMots/audio/mots/mot-poire.syllabe.e7854e19.opus",
  "/LaPierreDesMots/audio/mots/mot-poisson.normal.c8c3727d.opus",
  "/LaPierreDesMots/audio/mots/mot-poisson.syllabe.c8c3727d.opus",
  "/LaPierreDesMots/audio/mots/mot-pomme.normal.9169bf3e.opus",
  "/LaPierreDesMots/audio/mots/mot-pomme.syllabe.9169bf3e.opus",
  "/LaPierreDesMots/audio/mots/mot-pont.normal.59e5c331.opus",
  "/LaPierreDesMots/audio/mots/mot-pont.syllabe.59e5c331.opus",
  "/LaPierreDesMots/audio/mots/mot-ponton.normal.552cf43b.opus",
  "/LaPierreDesMots/audio/mots/mot-ponton.syllabe.552cf43b.opus",
  "/LaPierreDesMots/audio/mots/mot-porte.normal.002c16d9.opus",
  "/LaPierreDesMots/audio/mots/mot-porte.syllabe.002c16d9.opus",
  "/LaPierreDesMots/audio/mots/mot-pot.normal.74a51c3c.opus",
  "/LaPierreDesMots/audio/mots/mot-pot.syllabe.74a51c3c.opus",
  "/LaPierreDesMots/audio/mots/mot-poule.normal.6047c27b.opus",
  "/LaPierreDesMots/audio/mots/mot-poule.syllabe.6047c27b.opus",
  "/LaPierreDesMots/audio/mots/mot-pull.normal.c5f5571c.opus",
  "/LaPierreDesMots/audio/mots/mot-pull.syllabe.c5f5571c.opus",
  "/LaPierreDesMots/audio/mots/mot-qui.normal.76017619.opus",
  "/LaPierreDesMots/audio/mots/mot-qui.syllabe.76017619.opus",
  "/LaPierreDesMots/audio/mots/mot-range.normal.2269c0be.opus",
  "/LaPierreDesMots/audio/mots/mot-range.syllabe.2269c0be.opus",
  "/LaPierreDesMots/audio/mots/mot-rat.normal.9950cec2.opus",
  "/LaPierreDesMots/audio/mots/mot-rat.syllabe.9950cec2.opus",
  "/LaPierreDesMots/audio/mots/mot-renard.normal.7e9de079.opus",
  "/LaPierreDesMots/audio/mots/mot-renard.syllabe.7e9de079.opus",
  "/LaPierreDesMots/audio/mots/mot-rideau.normal.b6584c5b.opus",
  "/LaPierreDesMots/audio/mots/mot-rideau.syllabe.b6584c5b.opus",
  "/LaPierreDesMots/audio/mots/mot-rond.normal.65711adc.opus",
  "/LaPierreDesMots/audio/mots/mot-rond.syllabe.65711adc.opus",
  "/LaPierreDesMots/audio/mots/mot-ronde.normal.9174d5bc.opus",
  "/LaPierreDesMots/audio/mots/mot-ronde.syllabe.9174d5bc.opus",
  "/LaPierreDesMots/audio/mots/mot-rose.normal.618d663a.opus",
  "/LaPierreDesMots/audio/mots/mot-rose.syllabe.618d663a.opus",
  "/LaPierreDesMots/audio/mots/mot-roses.normal.0515aa08.opus",
  "/LaPierreDesMots/audio/mots/mot-roses.syllabe.0515aa08.opus",
  "/LaPierreDesMots/audio/mots/mot-rouge.normal.36d8324d.opus",
  "/LaPierreDesMots/audio/mots/mot-rouge.syllabe.36d8324d.opus",
  "/LaPierreDesMots/audio/mots/mot-route.normal.8a84e406.opus",
  "/LaPierreDesMots/audio/mots/mot-route.syllabe.8a84e406.opus",
  "/LaPierreDesMots/audio/mots/mot-sac.normal.162bd1e6.opus",
  "/LaPierreDesMots/audio/mots/mot-sac.syllabe.162bd1e6.opus",
  "/LaPierreDesMots/audio/mots/mot-saule.normal.9ddf37a1.opus",
  "/LaPierreDesMots/audio/mots/mot-saule.syllabe.9ddf37a1.opus",
  "/LaPierreDesMots/audio/mots/mot-seau.normal.0ad57799.opus",
  "/LaPierreDesMots/audio/mots/mot-seau.syllabe.0ad57799.opus",
  "/LaPierreDesMots/audio/mots/mot-sel.normal.69110cef.opus",
  "/LaPierreDesMots/audio/mots/mot-sel.syllabe.69110cef.opus",
  "/LaPierreDesMots/audio/mots/mot-soleil.normal.e93e24c1.opus",
  "/LaPierreDesMots/audio/mots/mot-soleil.syllabe.e93e24c1.opus",
  "/LaPierreDesMots/audio/mots/mot-son.normal.98aa6675.opus",
  "/LaPierreDesMots/audio/mots/mot-son.syllabe.98aa6675.opus",
  "/LaPierreDesMots/audio/mots/mot-suis.normal.1dad10cd.opus",
  "/LaPierreDesMots/audio/mots/mot-suis.syllabe.1dad10cd.opus",
  "/LaPierreDesMots/audio/mots/mot-syllabe.normal.60461a93.opus",
  "/LaPierreDesMots/audio/mots/mot-syllabe.syllabe.60461a93.opus",
  "/LaPierreDesMots/audio/mots/mot-syllabes.normal.d98e3cad.opus",
  "/LaPierreDesMots/audio/mots/mot-syllabes.syllabe.d98e3cad.opus",
  "/LaPierreDesMots/audio/mots/mot-tableau.normal.5f0974ee.opus",
  "/LaPierreDesMots/audio/mots/mot-tableau.syllabe.5f0974ee.opus",
  "/LaPierreDesMots/audio/mots/mot-tapis.normal.3031e08e.opus",
  "/LaPierreDesMots/audio/mots/mot-tapis.syllabe.3031e08e.opus",
  "/LaPierreDesMots/audio/mots/mot-tente.normal.906b8abc.opus",
  "/LaPierreDesMots/audio/mots/mot-tente.syllabe.906b8abc.opus",
  "/LaPierreDesMots/audio/mots/mot-toit.normal.8693a230.opus",
  "/LaPierreDesMots/audio/mots/mot-toit.syllabe.8693a230.opus",
  "/LaPierreDesMots/audio/mots/mot-touche.normal.7d54967d.opus",
  "/LaPierreDesMots/audio/mots/mot-touche.syllabe.7d54967d.opus",
  "/LaPierreDesMots/audio/mots/mot-tronc.normal.3065950f.opus",
  "/LaPierreDesMots/audio/mots/mot-tronc.syllabe.3065950f.opus",
  "/LaPierreDesMots/audio/mots/mot-trou.normal.c5041cd3.opus",
  "/LaPierreDesMots/audio/mots/mot-trou.syllabe.c5041cd3.opus",
  "/LaPierreDesMots/audio/mots/mot-trouve.normal.d8631f57.opus",
  "/LaPierreDesMots/audio/mots/mot-trouve.syllabe.d8631f57.opus",
  "/LaPierreDesMots/audio/mots/mot-veau.normal.679cf52c.opus",
  "/LaPierreDesMots/audio/mots/mot-veau.syllabe.679cf52c.opus",
  "/LaPierreDesMots/audio/mots/mot-vent.normal.aa7ff82f.opus",
  "/LaPierreDesMots/audio/mots/mot-vent.syllabe.aa7ff82f.opus",
  "/LaPierreDesMots/audio/mots/mot-verre.normal.5a8a59d9.opus",
  "/LaPierreDesMots/audio/mots/mot-verre.syllabe.5a8a59d9.opus",
  "/LaPierreDesMots/audio/mots/mot-vert.normal.6a103aec.opus",
  "/LaPierreDesMots/audio/mots/mot-vert.syllabe.6a103aec.opus",
  "/LaPierreDesMots/audio/mots/mot-viande.normal.6c910eb0.opus",
  "/LaPierreDesMots/audio/mots/mot-viande.syllabe.6c910eb0.opus",
  "/LaPierreDesMots/audio/mots/mot-violet.normal.22d2084f.opus",
  "/LaPierreDesMots/audio/mots/mot-violet.syllabe.22d2084f.opus",
  "/LaPierreDesMots/audio/mots/mot-voiture.normal.6ac56698.opus",
  "/LaPierreDesMots/audio/mots/mot-voiture.syllabe.6ac56698.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c1.normal.3fc70897.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c2.normal.8dcf50d9.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c3.normal.d854bb3f.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c4.normal.dd0030a4.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c6.normal.0570fb33.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c7.normal.d2600f70.opus",
  "/LaPierreDesMots/audio/volcan/volcan-forge-colorie-01-c8.normal.cd6253a4.opus",
  "/LaPierreDesMots/audio/volcan/volcan-wagons-tri-01-wagon-droite.normal.d3ab3b07.opus",
  "/LaPierreDesMots/audio/volcan/volcan-wagons-tri-01-wagon-gauche.normal.cd9bdddb.opus",
  "/LaPierreDesMots/audio/volcan/volcan-wagons-tri-01-wagon-milieu.normal.93fc5f2c.opus",
  "/LaPierreDesMots/audio/volcan/volcan-wagons-tri-02-wagon-gauche.normal.b1ff73c7.opus",
  "/LaPierreDesMots/audio/volcan/volcan-wagons-tri-02-wagon-milieu.normal.1576ca5f.opus",
  "/LaPierreDesMots/icones/gobi-gardien.svg",
  "/LaPierreDesMots/index.html",
  "/LaPierreDesMots/manifest.webmanifest",
  "/LaPierreDesMots/polices/andika-bold.woff2",
  "/LaPierreDesMots/polices/andika-regular.woff2",
  "/LaPierreDesMots/polices/atkinson-hyperlegible-bold.woff2",
  "/LaPierreDesMots/polices/atkinson-hyperlegible-regular.woff2",
  "/LaPierreDesMots/polices/fredoka-variable.woff2",
  "/LaPierreDesMots/polices/LICENCES.md",
  "/LaPierreDesMots/polices/OFL.txt",
  "/LaPierreDesMots/polices/opendyslexic-regular.woff2"
];
/** Chemin public de chaque image → empreinte de son contenu. */
const EMPREINTES_IMAGES = {"/LaPierreDesMots/assets/a-MVv_-Zyt.png":"17e69e8d36ed","/LaPierreDesMots/assets/abeille-fleur-rouge-Dy44nfTE.webp":"df3061d44199","/LaPierreDesMots/assets/agneau-DZqwtq1v.webp":"6f57a3a44bc1","/LaPierreDesMots/assets/aide-CT8fvZ95.webp":"5d225a521c13","/LaPierreDesMots/assets/ami-ZWpmRz59.png":"c4651a3ba9ff","/LaPierreDesMots/assets/an-C265AQdF.png":"356ae255c343","/LaPierreDesMots/assets/apparition-BNQtmq3q.webp":"2f8231f62185","/LaPierreDesMots/assets/appel-C4SYKruv.png":"84f62ffa6898","/LaPierreDesMots/assets/arbre-CxFiCEU3.png":"e03f866b35f7","/LaPierreDesMots/assets/arbre-vert-BsCleBnm.png":"e59fa18db36e","/LaPierreDesMots/assets/arbres-automne-D1zoGSU3.webp":"31c2e2c1d50a","/LaPierreDesMots/assets/b-Bnm6fQNt.png":"44a5204e7a65","/LaPierreDesMots/assets/bac-arrosee-CWV1x8zK.webp":"6a410c2d6d33","/LaPierreDesMots/assets/bac-bechee-Brl7hRJS.webp":"e8e043363dfa","/LaPierreDesMots/assets/bac-herbe-Bb9wRhQe.webp":"366924629f64","/LaPierreDesMots/assets/bac-seche-BPR8kjNg.webp":"30d1ebc167e9","/LaPierreDesMots/assets/bain-n7AvcC2C.webp":"c79919efcd76","/LaPierreDesMots/assets/balle-CVZSVo9V.webp":"2c27b0b5223e","/LaPierreDesMots/assets/ballon-7DNxe1Hp.webp":"1e1897f41ab2","/LaPierreDesMots/assets/banc-DTgoMvRD.webp":"bfd4ca0c6b90","/LaPierreDesMots/assets/barbe-DKUgyAmk.webp":"b6e47f9c5712","/LaPierreDesMots/assets/bateau-BkJ54KDN.webp":"a0273f8724f0","/LaPierreDesMots/assets/bientot-n1LCZaIH.webp":"ab131d28b4e8","/LaPierreDesMots/assets/bille-CU-UH9n0.png":"ed7653e66317","/LaPierreDesMots/assets/boite-OPHZaNgJ.webp":"1c2759184a7a","/LaPierreDesMots/assets/bol-Cy0ymjDt.webp":"30d29490daf2","/LaPierreDesMots/assets/bol-fini-BJwl_S97.webp":"df7f50bf32e6","/LaPierreDesMots/assets/bol-S2v9HOFp.webp":"b0c7635bb04e","/LaPierreDesMots/assets/boule-CxZumoOd.webp":"51d11e6b8baa","/LaPierreDesMots/assets/bourdon-B9TxyCdf.webp":"7f5a5e111c23","/LaPierreDesMots/assets/braise-attend-uzhoHDfz.webp":"62d26246a98c","/LaPierreDesMots/assets/braise-B4Qzu4dy.png":"4af116d43539","/LaPierreDesMots/assets/braise-bravo-SjRsPcA0.webp":"54959bf05ea1","/LaPierreDesMots/assets/braise-BThd3qfs.webp":"b7dc41c74b81","/LaPierreDesMots/assets/braise-cherche-C5qkhXDh.webp":"23a3f7be1c86","/LaPierreDesMots/assets/braise-table-thOPa0XV.webp":"be13b8c89637","/LaPierreDesMots/assets/braise-volcan-TkQZZoxZ.png":"3e2656e1d87d","/LaPierreDesMots/assets/brume-coloriage-v3-DLaXiTv9.png":"5b5c2634653a","/LaPierreDesMots/assets/brume-DuB9hMM3.png":"c6963af174d5","/LaPierreDesMots/assets/bulle-8-B8FbU5M8.png":"6c8a76496302","/LaPierreDesMots/assets/bulle-attend-HFsL_vDP.webp":"7166159f4a50","/LaPierreDesMots/assets/bulle-BpL1ZfXg.png":"b36e117abbf9","/LaPierreDesMots/assets/bulle-bravo-C43xChsm.webp":"a77e7462022f","/LaPierreDesMots/assets/bulle-Cgok79EC.webp":"7de05ad72337","/LaPierreDesMots/assets/bulle-cherche-NQzP1582.webp":"0008257223a0","/LaPierreDesMots/assets/bulle-table-6ByO5Wij.webp":"eab03802690b","/LaPierreDesMots/assets/bus-B_Jwk4HV.webp":"a4deb9c3ebd6","/LaPierreDesMots/assets/cabane-Bii2nDOE.webp":"8cbd3db2ab51","/LaPierreDesMots/assets/cadeau-Dl5Oab_I.webp":"fa05635cc415","/LaPierreDesMots/assets/cahier-FRE2jHvp.png":"ec25c2ee9457","/LaPierreDesMots/assets/caisse-BCwv_Cnm.webp":"97f3f4908bf4","/LaPierreDesMots/assets/campement-1qNEm2nu.webp":"89181c3c6415","/LaPierreDesMots/assets/campement-couche-mzXV3KjO.webp":"ded647c216c1","/LaPierreDesMots/assets/campement-debout-Cfsmq0tY.webp":"f2ad026b03e7","/LaPierreDesMots/assets/canard-V30mX7n-.webp":"fd7d4941c839","/LaPierreDesMots/assets/carotte-1-B5KGEgVm.webp":"7cf0310d4019","/LaPierreDesMots/assets/carotte-2-DYEPRB0W.webp":"0cefccb5cf5b","/LaPierreDesMots/assets/carotte-3-DRq-jcEO.webp":"2f9bd0a84535","/LaPierreDesMots/assets/carotte-BTsnMoB0.webp":"3adb66c79d64","/LaPierreDesMots/assets/carotte-C4DSRKqq.png":"8f08acdfb097","/LaPierreDesMots/assets/carotte-carotte-DMDEIVVk.webp":"5a0903c29571","/LaPierreDesMots/assets/carotte-citrouille-D9znWNBx.webp":"3cfe5da34218","/LaPierreDesMots/assets/carotte-salade-JBRL2oDG.webp":"a384f0312e68","/LaPierreDesMots/assets/carotte-tomate-Cl9daJzD.webp":"730c75b02d93","/LaPierreDesMots/assets/cartable-BHpZlkY-.png":"77a13b30ffad","/LaPierreDesMots/assets/cartable-CrIbp1kQ.webp":"bab8c704aefe","/LaPierreDesMots/assets/ch-7yoRENMB.png":"98548316dc54","/LaPierreDesMots/assets/chantier-DpNwbjKF.webp":"38b61ae6d7fc","/LaPierreDesMots/assets/chapeau-Br59wvUL.webp":"7fa08b6c7d06","/LaPierreDesMots/assets/chat-BvaWg-aV.webp":"a9de70978c19","/LaPierreDesMots/assets/chat-gris-table-KTCSf3Zg.webp":"e354b6e92506","/LaPierreDesMots/assets/chateau-CDcem6nJ.webp":"968f48f8ce2f","/LaPierreDesMots/assets/chaudron-CRGbVJz5.webp":"92c460627b61","/LaPierreDesMots/assets/chaudron-DjlipdwQ.webp":"e04e7bc7ef97","/LaPierreDesMots/assets/chaudron-fond-BGKodKwu.png":"e8af9b72da72","/LaPierreDesMots/assets/chaudron-masque-Ci9-EJhn.png":"0b1453aef494","/LaPierreDesMots/assets/chaudron-trait-Dq3NC921.png":"d6934e496854","/LaPierreDesMots/assets/chemin-BIvx0kvH.webp":"1542476834bd","/LaPierreDesMots/assets/cheval-8JszUtYk.webp":"508a0b08b468","/LaPierreDesMots/assets/cheval-BBogWFTp.png":"5f69d1c96e0e","/LaPierreDesMots/assets/chevalet-BaAIHs7K.webp":"90abb9352eb5","/LaPierreDesMots/assets/cite-banniere-DBEtGIQb.png":"10724850d8a5","/LaPierreDesMots/assets/cite-bibliotheque-s4rAf9eh.png":"72250451e6f2","/LaPierreDesMots/assets/cite-BLuwOwv_.webp":"ee1e0a294120","/LaPierreDesMots/assets/cite-cartes-Dk72xaXM.png":"0c79e4fd5f86","/LaPierreDesMots/assets/cite-des-histoires-Dd7UlEW6.png":"1f00709b024f","/LaPierreDesMots/assets/cite-des-histoires-DGkYgnl4.webp":"f76a6b4e4095","/LaPierreDesMots/assets/cite-edn6NmjV.webp":"28c69cb37871","/LaPierreDesMots/assets/cite-enseigne-ImsQ0nff.png":"c57439dbd1cb","/LaPierreDesMots/assets/cite-pellicule-_oEUz1If.png":"94a2ccd32a9d","/LaPierreDesMots/assets/cite-ponts-utAfVRLm.png":"f0fd01b5e5d8","/LaPierreDesMots/assets/cite-rayonnages-CaNaCS6Q.png":"8eea28c60229","/LaPierreDesMots/assets/cite-theatre-ombres-Ov4ABdJ7.png":"8578d88203b9","/LaPierreDesMots/assets/cite-vitrail-u13Evw3M.png":"b3ab0c14e264","/LaPierreDesMots/assets/citron-CWFYsFV6.webp":"7307c669abaa","/LaPierreDesMots/assets/citron-DI0YZEw5.png":"b9cd79148b30","/LaPierreDesMots/assets/citrouille-1-DCkX6L1E.webp":"9f74489c7c9a","/LaPierreDesMots/assets/citrouille-2-OD-EjMj4.webp":"ec7928957c4c","/LaPierreDesMots/assets/citrouille-3-B5Dc0SyV.webp":"5e1068a16e21","/LaPierreDesMots/assets/citrouille-citrouille-roowktm3.webp":"87e2af904063","/LaPierreDesMots/assets/clairiere-BeFbBf7_.png":"225098160012","/LaPierreDesMots/assets/clairiere-CM69bVyS.webp":"603eb67d99e6","/LaPierreDesMots/assets/clairiere-collier-D__M-2d-.png":"6593389d422f","/LaPierreDesMots/assets/clairiere-DCCV4vdb.webp":"598db5be8e94","/LaPierreDesMots/assets/clairiere-Doan__5a.webp":"dd8859bbfc62","/LaPierreDesMots/assets/clairiere-guirlande-DzAoxgPR.png":"aca958d36f30","/LaPierreDesMots/assets/clairiere-lianes-BWmAVtEW.png":"97f6acb1fb96","/LaPierreDesMots/assets/clairiere-luciole-BfieGSDG.png":"aa3cd106d6ec","/LaPierreDesMots/assets/clairiere-lucioles-DnTlsZqG.png":"20bdb6678f6b","/LaPierreDesMots/assets/clairiere-paniers-DJfSEfsX.png":"6b1afa341112","/LaPierreDesMots/assets/clairiere-veillee-BlHaOuM8.png":"afd3d91bc0c6","/LaPierreDesMots/assets/cle-rouge-BQ8eEKf3.webp":"52d96cc48b44","/LaPierreDesMots/assets/coccinelle-BfCM9ZWp.webp":"0b5907be4239","/LaPierreDesMots/assets/cochon-BhM_54x4.png":"4cf8e741db82","/LaPierreDesMots/assets/cochon-CPMhuUr6.webp":"bae55fd47b77","/LaPierreDesMots/assets/coffre-dedans-NOsvSoEQ.webp":"80523dce3496","/LaPierreDesMots/assets/coffre-ouvert-v1-De2taQ7j.png":"11440ae12d14","/LaPierreDesMots/assets/coin-couche-D1VS5bPy.webp":"8221262d347a","/LaPierreDesMots/assets/coin-debout-06lXSZk1.webp":"24a6f4f433ba","/LaPierreDesMots/assets/cour-DSCFZLPS.png":"50c0f483b78f","/LaPierreDesMots/assets/cuillere-DAYvr4ec.webp":"2cba2476a8c3","/LaPierreDesMots/assets/d-e-F9zPAm.png":"71ec0fe2e3fc","/LaPierreDesMots/assets/danse-svNpJhZF.webp":"af365918ee63","/LaPierreDesMots/assets/dauphin-CS1SmxUO.png":"e65424f25379","/LaPierreDesMots/assets/domino-CRULAwH0.webp":"72f3ea0d5bbd","/LaPierreDesMots/assets/dos-Q80tGhgQ.webp":"904621481d22","/LaPierreDesMots/assets/drapeau-DyYZyZg2.webp":"8ec245eedeba","/LaPierreDesMots/assets/e-Ddh_-0OM.png":"aa2f7baa1d36","/LaPierreDesMots/assets/eau-B2nvDfZi.png":"86300235e370","/LaPierreDesMots/assets/ecole-CBTkiI_8.png":"012aaa14841c","/LaPierreDesMots/assets/ecole-CSOx9k8X.png":"e60ef6da6177","/LaPierreDesMots/assets/enfant-ballon-rouge-CZClaaL7.webp":"d2019ca2cbaa","/LaPierreDesMots/assets/enfants-B6yIK4Tv.png":"613d1778b633","/LaPierreDesMots/assets/ent-DMEL51gv.png":"d67d8d4cff08","/LaPierreDesMots/assets/er-3l50oSbw.png":"0ba0d6a5ecaf","/LaPierreDesMots/assets/escargot-C3Zlf4Rv.webp":"79caffc8e977","/LaPierreDesMots/assets/etoiles-BuoiSE-6.webp":"ee4deff132a9","/LaPierreDesMots/assets/etoiles-CL7-hNk6.webp":"7bfcd7a50308","/LaPierreDesMots/assets/etoiles-qCSk6RST.png":"0f197bf331b7","/LaPierreDesMots/assets/ez-zVcExzBz.png":"e6b15f47234e","/LaPierreDesMots/assets/famille-DfWQXQ0B.png":"1bb6b2a770ec","/LaPierreDesMots/assets/fanion-clairiere-BewHo1FH.png":"8e8943f3c350","/LaPierreDesMots/assets/feu-CZAkyBW4.png":"cf7bb1c83dd9","/LaPierreDesMots/assets/feu-rouge-xC4ZMoRI.webp":"01a064d74812","/LaPierreDesMots/assets/feu-Zgg2xbn5.webp":"cb75f0ba1f5f","/LaPierreDesMots/assets/feuille-DuhhWBxJ.png":"84ac0490e135","/LaPierreDesMots/assets/feuille-foret-BiYVZazz.png":"52900e45e52f","/LaPierreDesMots/assets/feuille-N3w39S5U.png":"89c62d596927","/LaPierreDesMots/assets/fille-MnRkkcT1.png":"47841d005aba","/LaPierreDesMots/assets/filou-8-C34TIxBy.png":"5f38975d7cb4","/LaPierreDesMots/assets/filou-attend-BvrmEGWd.webp":"f9e940bccceb","/LaPierreDesMots/assets/filou-BFHZKPPQ.png":"0311d8cd0e55","/LaPierreDesMots/assets/filou-BfWz0YJx.webp":"177b42d90dd9","/LaPierreDesMots/assets/filou-bravo-FjrAIOeD.webp":"fae6a6b5d98c","/LaPierreDesMots/assets/filou-C8i2U0Kx.webp":"56a1f0fd9e13","/LaPierreDesMots/assets/filou-cherche-DGZGNoSE.webp":"7848f60dab8c","/LaPierreDesMots/assets/filou-lunettes-BwhOwbop.webp":"fe415b70375f","/LaPierreDesMots/assets/filou-table-CL0kqk_s.webp":"cf1f96b63e93","/LaPierreDesMots/assets/fiole-Dy4YArK4.webp":"8d3d9375e5fd","/LaPierreDesMots/assets/fleur-DW8BFlVI.png":"256162da66fe","/LaPierreDesMots/assets/foret-bestiaire-5DNNSg4Y.png":"bafd2f39b88f","/LaPierreDesMots/assets/foret-buee-Bnv0vX5w.png":"f101f6aac28f","/LaPierreDesMots/assets/foret-Cm3_kHCo.webp":"61e5ca7cf87a","/LaPierreDesMots/assets/foret-D9wGXNM9.webp":"c54c019edbdc","/LaPierreDesMots/assets/foret-feuilles-B8Px_yHv.png":"6934a076aee4","/LaPierreDesMots/assets/foret-message-z1ouV0I3.png":"d7dfba91046f","/LaPierreDesMots/assets/foret-muette-Dw_QXwdV.webp":"d1cc193d7a68","/LaPierreDesMots/assets/foret-muette-mOrkRsAN.png":"777d103701ab","/LaPierreDesMots/assets/foret-pas-japonais-DKUmGWiY.png":"5b1f604f48f6","/LaPierreDesMots/assets/foret-souche-CNy-1hql.png":"7b9671af93cc","/LaPierreDesMots/assets/foret-veillee-automne-CUNkURXy.png":"7bb19384bc48","/LaPierreDesMots/assets/forge-BlQJzkVn.png":"c00c473e8296","/LaPierreDesMots/assets/forge-coloriage-v3-CXSiLROy.png":"69530231e593","/LaPierreDesMots/assets/formes-DzcWtPcR.webp":"0ec5bd729877","/LaPierreDesMots/assets/fresque-coloriage-v3-DAZL4yYP.png":"3be0677fd162","/LaPierreDesMots/assets/fresque-murale-DAJFnzCw.png":"974c802adb95","/LaPierreDesMots/assets/galeries-BkLr0n8f.webp":"a666505ef481","/LaPierreDesMots/assets/galeries-cristal-C2rk7bqz.png":"a81eb2427a35","/LaPierreDesMots/assets/galeries-DBQ8p6a6.webp":"15285e96f66b","/LaPierreDesMots/assets/galeries-DZS1bovm.png":"4dba84075c7a","/LaPierreDesMots/assets/galeries-echo-conte-ClQW-PQU.png":"0bde1c77c571","/LaPierreDesMots/assets/galeries-echos-Bdf6LJTF.png":"772187147b7b","/LaPierreDesMots/assets/galeries-frise-7H2du2aN.png":"87ad3335990b","/LaPierreDesMots/assets/galeries-grottes-CboQB7_c.png":"32e7eef0c8bc","/LaPierreDesMots/assets/galeries-passage-DFw_IRN9.png":"f1e7565f9953","/LaPierreDesMots/assets/galeries-pierre-UsB7Xt2Z.png":"f1fe88df24b2","/LaPierreDesMots/assets/galeries-stalagmites-DPmDDLsN.png":"d40c44ae55df","/LaPierreDesMots/assets/galeries-tracer-cristal-CMyEO64J.png":"dbe70d10c9ff","/LaPierreDesMots/assets/galeries-tracer-paroi-BifJ7jB7.png":"197b567639ea","/LaPierreDesMots/assets/galeries-veine-BIMRiqof.png":"bdf990377d79","/LaPierreDesMots/assets/gants-DvZOzu4n.webp":"de6143a94b4d","/LaPierreDesMots/assets/gateau-fete-BHTTkvxo.webp":"9037d7482c17","/LaPierreDesMots/assets/geode-galeries-DX7Yy6DI.png":"ca69f16e471d","/LaPierreDesMots/assets/gn-RSRZ_uor.png":"b49a2a4a6803","/LaPierreDesMots/assets/gobi-BzmdApyj.webp":"37e7249117e7","/LaPierreDesMots/assets/gobi-joie-B_Wkzcx2.webp":"b93c26357e54","/LaPierreDesMots/assets/grenouille-Cr8jmEV0.png":"60506c51e6f3","/LaPierreDesMots/assets/grenouille-DoocMKdb.webp":"0a689b9052f3","/LaPierreDesMots/assets/grisaille-DqK2qfGj.png":"2ff78c4c7a68","/LaPierreDesMots/assets/habitants-lc5JSFiX.png":"2c2e2132dd16","/LaPierreDesMots/assets/hesitation-DurgfMjU.webp":"90f5ccd7bfc4","/LaPierreDesMots/assets/hibou-B6szR9ME.png":"368c2b1190d1","/LaPierreDesMots/assets/hibou-gris-_zJ15_KH.webp":"3f11f481e0ca","/LaPierreDesMots/assets/hibou-gris-BZq1hIRn.png":"c36b78030ab3","/LaPierreDesMots/assets/hibou-XM-9wSYP.webp":"70d309adfbb2","/LaPierreDesMots/assets/histoire-BZ-838In.webp":"d25012b547b5","/LaPierreDesMots/assets/histoires-DEhkjznj.webp":"869bb1a08f7d","/LaPierreDesMots/assets/horloge-BGyHniYm.webp":"18467f85446d","/LaPierreDesMots/assets/i-C8L-UiCO.png":"97913af7e0d5","/LaPierreDesMots/assets/ill-BCAGQxX1.png":"edb188172cb2","/LaPierreDesMots/assets/in-Bz4EIOzZ.png":"00266ec64453","/LaPierreDesMots/assets/jardin-ahjHIp95.webp":"cb8b663519af","/LaPierreDesMots/assets/jardin-C9dLPm1w.png":"49a59f6802f6","/LaPierreDesMots/assets/jardin-campement-BtmGOUYK.webp":"b75af25dc3ee","/LaPierreDesMots/assets/joie-B4XLsCIs.webp":"479f757d268f","/LaPierreDesMots/assets/joueurs-B-jS8KoH.webp":"cbacaaf6ec36","/LaPierreDesMots/assets/jupe-C6Vg9bdI.webp":"68cf7f4f2eaa","/LaPierreDesMots/assets/lapin-8GGqp80C.png":"f0c3c5363a24","/LaPierreDesMots/assets/lapin-BIdNN2FO.webp":"c06d2d2b1be3","/LaPierreDesMots/assets/lapin-YhQIHMpl.webp":"bf444fa9fea4","/LaPierreDesMots/assets/lavabo-CQze59bS.webp":"ec939a3eed6e","/LaPierreDesMots/assets/livre-cite-Cs_bBvx0.png":"8b5e3fd8b1ad","/LaPierreDesMots/assets/livre-DxWG-Ds4.png":"faa36bbb9b9b","/LaPierreDesMots/assets/locomotive-YIs5JCY3.webp":"03e2ce74ce95","/LaPierreDesMots/assets/luciole-jaune-BAXcXYSb.webp":"f95d6762ed61","/LaPierreDesMots/assets/lune-CCnh69ci.webp":"6440c0ec1fd3","/LaPierreDesMots/assets/main-D-t1ZWeK.png":"8ce8df681ded","/LaPierreDesMots/assets/maitresse-CO7m_HUa.png":"85a0d6f310f7","/LaPierreDesMots/assets/marais-CFwBJzgy.webp":"24c25239f552","/LaPierreDesMots/assets/marais-coquillages-8rmftg8i.png":"52581ccc3d2c","/LaPierreDesMots/assets/marais-DBuoFNDn.webp":"fbddca2ce0d6","/LaPierreDesMots/assets/marais-grenouilles-ClRICqDH.png":"58d09059d0a1","/LaPierreDesMots/assets/marais-jumeau-BFiF0VrZ.png":"f9da338f077b","/LaPierreDesMots/assets/marais-jumeau-DlKf_TQy.webp":"4401de3025a0","/LaPierreDesMots/assets/marais-nenuphars-BlkZeZGG.png":"00fa759266bf","/LaPierreDesMots/assets/marais-orage-DSRg5KQU.png":"216c7c698145","/LaPierreDesMots/assets/marais-poissons-Cf9I4v55.png":"33dc01533d34","/LaPierreDesMots/assets/marais-ponton-B0a-XLjY.png":"545f0e8a6d8a","/LaPierreDesMots/assets/marais-roseaux-rZhKsWDQ.png":"2554499a9010","/LaPierreDesMots/assets/marche-C4rCXckY.webp":"90199631e7fe","/LaPierreDesMots/assets/marguerite-1-C3OLXPy1.webp":"68e25d847f18","/LaPierreDesMots/assets/marguerite-2-ugNYax0R.webp":"e114fbd9feac","/LaPierreDesMots/assets/marguerite-3-Bo0n105D.webp":"a345616a0918","/LaPierreDesMots/assets/marmite-couche-pVk1td3S.webp":"a320226de2a1","/LaPierreDesMots/assets/marmite-debout-B0sv97CO.webp":"a3928de446da","/LaPierreDesMots/assets/matin-C2MVy_1-.png":"f8a93f12f10b","/LaPierreDesMots/assets/matin-gris-yjdIWu9M.png":"f5d9257e76cc","/LaPierreDesMots/assets/monde-couleurs-vgrf_kaD.webp":"f6434e080525","/LaPierreDesMots/assets/moto-C5ijzU-R.webp":"f1f7bd256696","/LaPierreDesMots/assets/moulin-CYGTb2ia.webp":"0dd64e167d91","/LaPierreDesMots/assets/moulin-DsjPxG6H.webp":"102cd2e1f184","/LaPierreDesMots/assets/moustique-DnWjrs-b.webp":"10f032a0f2ce","/LaPierreDesMots/assets/mouton-CY_DGpUM.webp":"0817ae589b1c","/LaPierreDesMots/assets/musique-CIqH_dGP.png":"16534a8d2540","/LaPierreDesMots/assets/nenu-attend-DMqC_6en.webp":"a1d276a5202e","/LaPierreDesMots/assets/nenu-BH_g3IIM.png":"062e1bdd6199","/LaPierreDesMots/assets/nenu-bravo-XlJk4QFd.webp":"30da48daed04","/LaPierreDesMots/assets/nenu-BV0igP42.webp":"7cb841b24a2b","/LaPierreDesMots/assets/nenu-cherche-DonZL9Pm.webp":"4a915a8a0e43","/LaPierreDesMots/assets/nenu-table-2H4zKyzI.webp":"ec8f09ffa305","/LaPierreDesMots/assets/nenuphar-marais-BgkbVIQh.png":"ac01b54f799b","/LaPierreDesMots/assets/nid-feuilles-B4M1JlwQ.webp":"64b7b2a6eb52","/LaPierreDesMots/assets/noix-champignons-Db07LkY4.webp":"e19c7ddc04d8","/LaPierreDesMots/assets/noix-D2tDyXcS.webp":"d294f13a8cd3","/LaPierreDesMots/assets/noms-P6NmectV.png":"5c049e901f96","/LaPierreDesMots/assets/nuage-CXRVeNeD.webp":"8f66452f8f1b","/LaPierreDesMots/assets/o-CzR1e5-5.png":"62e3329f5898","/LaPierreDesMots/assets/objet-bille-CjKITk-J.webp":"b0bfe8637f13","/LaPierreDesMots/assets/objet-carotte-C_MzS2dx.webp":"e2817377914d","/LaPierreDesMots/assets/objet-carotte-wuenKTBy.webp":"fbd9c7637557","/LaPierreDesMots/assets/objet-cartable-CJU2mxWO.webp":"69662900af13","/LaPierreDesMots/assets/objet-citron-DmIIcE95.webp":"bac91776a20c","/LaPierreDesMots/assets/objet-citrouille-CHJsqcyA.webp":"4ee422b36f70","/LaPierreDesMots/assets/objet-marguerite-1Xy7FHKZ.webp":"7c64164eab60","/LaPierreDesMots/assets/objet-pain-IWyj4Rks.webp":"99dd3c62dea5","/LaPierreDesMots/assets/objet-pomme-panier-Jl8a45vW.webp":"1181891f8dc7","/LaPierreDesMots/assets/objet-quille-Ba8foD7O.webp":"3ec936f5fe3b","/LaPierreDesMots/assets/objet-radis-BtOumu1m.webp":"00d9d1602a23","/LaPierreDesMots/assets/objet-raisin-CucPOk_9.webp":"12699327014a","/LaPierreDesMots/assets/objet-salade-BTifCPjI.webp":"f03f4ad1d00a","/LaPierreDesMots/assets/objet-salade-CStVP7hG.webp":"98857c37a72c","/LaPierreDesMots/assets/objet-tomate-BZcSYryw.webp":"e7ab8bcc9413","/LaPierreDesMots/assets/objet-tomate-C9VxRxAA.webp":"cd7cb6a3bef6","/LaPierreDesMots/assets/objet-tournesol-Bly7XFSB.webp":"21034440a919","/LaPierreDesMots/assets/objet-tulipe-DDlSI1j8.webp":"47c0ed14984f","/LaPierreDesMots/assets/oi-kER6EpFH.png":"bfa0bde7839c","/LaPierreDesMots/assets/oiseau-Bz88OEBs.webp":"65418db8c13d","/LaPierreDesMots/assets/oiseau-Dx9v0-no.png":"a5754ce475e7","/LaPierreDesMots/assets/oiseaux-HW5Msl-t.png":"fbc724f5fba3","/LaPierreDesMots/assets/olive-8F891d7z.png":"16d9bb08e0fc","/LaPierreDesMots/assets/on-pZwE1syq.png":"590f8bcef8f1","/LaPierreDesMots/assets/oncle-manteau-B8Zq_RLQ.webp":"d69537e29759","/LaPierreDesMots/assets/orage-NjGRROsj.webp":"398d93f7c53c","/LaPierreDesMots/assets/ou-VZyRu2ot.png":"8bc75ae13284","/LaPierreDesMots/assets/ours-AHDJFSlc.webp":"54f06fc0e08c","/LaPierreDesMots/assets/ours-BVQPpcz-.webp":"a4420943b977","/LaPierreDesMots/assets/ours-DMfvapIl.png":"8f97299350ff","/LaPierreDesMots/assets/ours-hiver-D4YOqm9o.webp":"d4a14f05e5d1","/LaPierreDesMots/assets/outil-arroser-S1M3OWtF.webp":"e74f1d8197dc","/LaPierreDesMots/assets/outil-becher-B_RVJjNj.webp":"659445f12978","/LaPierreDesMots/assets/outil-planter-CwQFWQ5A.webp":"a69e3221b204","/LaPierreDesMots/assets/outil-recolter-BsIlSj1i.webp":"df02246dc64d","/LaPierreDesMots/assets/p-QUrfxtGx.png":"8ca03204d701","/LaPierreDesMots/assets/pain-5TwL1t7F.webp":"027b44701198","/LaPierreDesMots/assets/pain-DKF1M5vk.png":"94d34820af1a","/LaPierreDesMots/assets/papier-msbUojhM.webp":"68ed082959f2","/LaPierreDesMots/assets/papillon-Beonzb4K.png":"301746aef0f3","/LaPierreDesMots/assets/papillon-BLHA6Yg_.webp":"faf82d2d0608","/LaPierreDesMots/assets/parapluie-CS3BMGbO.webp":"38b030976a5f","/LaPierreDesMots/assets/ph-PBCJIcEO.png":"788af6b68768","/LaPierreDesMots/assets/phare-p6um3Oif.png":"bb86d286327d","/LaPierreDesMots/assets/pic-C0STnt6b.webp":"3ca1a00a2cf5","/LaPierreDesMots/assets/pied-D1S3olvL.webp":"7012c419d568","/LaPierreDesMots/assets/pierre-brisee-DCYIk9B6.webp":"e408e2acbb53","/LaPierreDesMots/assets/pierre-CjonYxw2.png":"577bf1088dbc","/LaPierreDesMots/assets/plouf-DQqXuog4.webp":"b74aaf6da305","/LaPierreDesMots/assets/plume-8-v2-C4Hz39jJ.png":"584a3b785d21","/LaPierreDesMots/assets/plume-attend-DrLuapM6.webp":"62de02e6948f","/LaPierreDesMots/assets/plume-bravo-B7f1f50e.webp":"8908d5d748c9","/LaPierreDesMots/assets/plume-cherche-CEpPeiuA.webp":"9e71287a4ecf","/LaPierreDesMots/assets/plume-IAQJL75E.png":"dc737b81cc84","/LaPierreDesMots/assets/plume-STKGVujz.webp":"b3cdaac9f5f6","/LaPierreDesMots/assets/plume-table-BKUHVAuB.webp":"9ed2979a49b0","/LaPierreDesMots/assets/poisson-orange-DVp2pP49.webp":"4942a6f1b13c","/LaPierreDesMots/assets/pomme-panier-Duq_50L-.png":"9dd300d318b1","/LaPierreDesMots/assets/pont-CbMz27Tw.webp":"7f7ecc9be879","/LaPierreDesMots/assets/ponts-des-rives-v1-CKOekF0J.png":"557a4c29d361","/LaPierreDesMots/assets/porte-zwlxFp_Q.webp":"48588e7ddced","/LaPierreDesMots/assets/pot-fzYvTp6j.webp":"027b2a190a6f","/LaPierreDesMots/assets/poule-CAV6WtoZ.webp":"8fb0abefbfbf","/LaPierreDesMots/assets/poule-m7MqsqNm.webp":"ab268116b91e","/LaPierreDesMots/assets/prune-bol-Cdg8VIyS.png":"594930df890a","/LaPierreDesMots/assets/q-DyPfpcYu.png":"f5114ab14aa2","/LaPierreDesMots/assets/queue-vC42Cbtv.png":"59ca49d0a41d","/LaPierreDesMots/assets/quille-BDflINXY.png":"7801290dc4f3","/LaPierreDesMots/assets/radis-1-DEP8o8_k.webp":"296c39497dc5","/LaPierreDesMots/assets/radis-2-D9f-BaBB.webp":"f41f2ca25f9c","/LaPierreDesMots/assets/radis-3-DGK9eGz8.webp":"c3bce8cbfc22","/LaPierreDesMots/assets/radis-carotte-DedkfR2u.webp":"2469d75741e0","/LaPierreDesMots/assets/radis-citrouille-BP-II-Bg.webp":"7eaa98b05675","/LaPierreDesMots/assets/radis-radis-Bpjvfn2l.webp":"3e81feb9b9f0","/LaPierreDesMots/assets/radis-salade-BU7a5bJz.webp":"8d4fa83443b4","/LaPierreDesMots/assets/radis-tomate-BPxgEYFb.webp":"477b78a33038","/LaPierreDesMots/assets/raisin-CzguQ49o.png":"5b73c56f8a12","/LaPierreDesMots/assets/rat-C3ZF_Khs.webp":"356eef32dc6c","/LaPierreDesMots/assets/renard-Bn5LifQ6.webp":"7c07df658d31","/LaPierreDesMots/assets/renard-DDlB9Cmg.png":"ba00e0e07798","/LaPierreDesMots/assets/repos-GCz9uAPH.webp":"e1cd4082b13b","/LaPierreDesMots/assets/rideau-CUYIe8r4.webp":"4a6d147b7e9c","/LaPierreDesMots/assets/riviere-DX45jvwD.webp":"38b679d0e3f0","/LaPierreDesMots/assets/robe-DG51grQJ.webp":"df61f91c8e35","/LaPierreDesMots/assets/roc-4DvoLANS.webp":"276337010d8d","/LaPierreDesMots/assets/roc-8-ZxXTrrfi.png":"8d7b0c5224dc","/LaPierreDesMots/assets/roc-attend-DMia7IG0.webp":"d21144ec54d0","/LaPierreDesMots/assets/roc-bravo-jD5hhMCi.webp":"1bc3b514a83a","/LaPierreDesMots/assets/roc-cherche-DN6gu_hF.webp":"d743d357c026","/LaPierreDesMots/assets/roc-Dq9kgLSf.png":"292916041919","/LaPierreDesMots/assets/roc-table-Cqzconw_.webp":"c7969d2676b4","/LaPierreDesMots/assets/s-DnjDIIIc.png":"8da712633e30","/LaPierreDesMots/assets/salade-1-BQ3hl7d3.webp":"2a7d87a256a5","/LaPierreDesMots/assets/salade-2-JgJHGY98.webp":"062b664b7b1a","/LaPierreDesMots/assets/salade-3-CocqQrzu.webp":"b09443799db5","/LaPierreDesMots/assets/salade-CBE8xs4U.png":"4130ccd49be0","/LaPierreDesMots/assets/salade-citrouille-DFNnVOaa.webp":"b4f3d1478109","/LaPierreDesMots/assets/salade-salade-D_YSGlFR.webp":"93473fb76283","/LaPierreDesMots/assets/salade-tomate-Cyt5PdSe.webp":"cf687b0bd6a7","/LaPierreDesMots/assets/sapin-D8wwfAAA.png":"18d857de0a61","/LaPierreDesMots/assets/sapin-Dafi29fZ.webp":"f07efa0a9cd3","/LaPierreDesMots/assets/sardine-BzSJCyU0.webp":"89952e6d1ac5","/LaPierreDesMots/assets/savon-yX8ESpzb.webp":"252bbeab5dbb","/LaPierreDesMots/assets/serpent-HUDQ6IaR.webp":"7a3c73593fec","/LaPierreDesMots/assets/sirene-CWgvUmKE.webp":"6942906b43c6","/LaPierreDesMots/assets/soleil-BzxkjL3-.webp":"b4a8ef9a63cc","/LaPierreDesMots/assets/stade-1-DZ_QSAf8.webp":"f8751acedb4c","/LaPierreDesMots/assets/stade-10-Cemxq9ot.webp":"388ade41bc63","/LaPierreDesMots/assets/stade-2-BNmNZIco.webp":"d388d40a993d","/LaPierreDesMots/assets/stade-3-Cg9W9155.webp":"038231d04d34","/LaPierreDesMots/assets/stade-4-CkMp1B7B.webp":"cfb4571c1301","/LaPierreDesMots/assets/stade-5-DAQkq5Dj.webp":"231a2bb4ca52","/LaPierreDesMots/assets/stade-6-DJE3Q16c.webp":"7486df801ab3","/LaPierreDesMots/assets/stade-7-yJMP5qOX.webp":"75000123689a","/LaPierreDesMots/assets/stade-8-C2Y_JhdN.webp":"b7d1288c196f","/LaPierreDesMots/assets/stade-9-BFxA8hgP.webp":"b0a88d347227","/LaPierreDesMots/assets/t-B5Ak1k15.png":"9b90565fd854","/LaPierreDesMots/assets/tapis-7-MZ4tmB.png":"4a17b2c55121","/LaPierreDesMots/assets/tapis-fjFmBoDG.webp":"abd31adabdb2","/LaPierreDesMots/assets/tapis-objets-v2-CCJxXpZ8.png":"cd7c1200bd75","/LaPierreDesMots/assets/tele-CN6q2kzx.webp":"bffc6a94f3a1","/LaPierreDesMots/assets/toit-BySN-asm.webp":"3999b1eb5f2a","/LaPierreDesMots/assets/tomate-1-Cp3baf8n.webp":"a035234098ce","/LaPierreDesMots/assets/tomate-2-Bc7nPec_.webp":"9962332ae0bf","/LaPierreDesMots/assets/tomate-3-DoEhu3V_.webp":"e68bb3468bfe","/LaPierreDesMots/assets/tomate-citrouille-DOxgdM5j.webp":"fcab3f8df75b","/LaPierreDesMots/assets/tomate-DasGPkBv.png":"b7ff5e18c193","/LaPierreDesMots/assets/tomate-DdCciGgR.webp":"dd6b277b8746","/LaPierreDesMots/assets/tomate-tomate-BQqnOYeH.webp":"109888a79659","/LaPierreDesMots/assets/tortue-Ca-riGh0.webp":"4f5a00df9229","/LaPierreDesMots/assets/tournesol-1-Dr4AtJau.webp":"982d2fe74de6","/LaPierreDesMots/assets/tournesol-2-DpAj7Fum.webp":"e21315080713","/LaPierreDesMots/assets/tournesol-3-BQBEltR3.webp":"05aff58c7eb7","/LaPierreDesMots/assets/trois-mots-Dg5Itqfz.webp":"1e69c421c0af","/LaPierreDesMots/assets/tulipe-1-D7fwCV3N.webp":"a5826286e8ae","/LaPierreDesMots/assets/tulipe-2-D3hgWq95.webp":"0a7e270bc3ec","/LaPierreDesMots/assets/tulipe-3-BShAD1Z8.webp":"25dcc11b8c41","/LaPierreDesMots/assets/u-BX2u9DP3.png":"eb69ddcfe580","/LaPierreDesMots/assets/vache-9mt5XckJ.webp":"a3b882550c6f","/LaPierreDesMots/assets/vache-DdmOlBoA.png":"c32f2ded1a3c","/LaPierreDesMots/assets/vallee-rHT9fUU1.webp":"2dd4ad86ad66","/LaPierreDesMots/assets/vapeur-RhSGl3gO.webp":"72ed91fbd370","/LaPierreDesMots/assets/velo-C1ocR2xR.webp":"d8e7318864f6","/LaPierreDesMots/assets/vignette-abeille-nez-BnAt1hkV.png":"88f6e44bae43","/LaPierreDesMots/assets/vignette-arc-en-ciel-Cx5lubwy.png":"accc68b02017","/LaPierreDesMots/assets/vignette-balle-lancee-DSznW7CH.png":"43f831945157","/LaPierreDesMots/assets/vignette-balle-lancee-KBXlrY5u.png":"13b7724ac00a","/LaPierreDesMots/assets/vignette-balle-rapportee-DqHQoOmi.png":"1795d125f6cc","/LaPierreDesMots/assets/vignette-balle-tenue-BQmTNiq_.png":"0463be98bdcd","/LaPierreDesMots/assets/vignette-bol-range-B8OoZ3PS.png":"b7614aa95330","/LaPierreDesMots/assets/vignette-cahier-ouvert-WutEW9vS.png":"04633508cfce","/LaPierreDesMots/assets/vignette-cahier-range-CBoLu0VC.png":"cbea62b03ea0","/LaPierreDesMots/assets/vignette-cahier-termine-CIQOir1e.png":"b5ee71bf2521","/LaPierreDesMots/assets/vignette-caillou-BJcaGMrp.png":"9c296a761bc0","/LaPierreDesMots/assets/vignette-champignon-BRKpsWRB.png":"fe170bd0f4e5","/LaPierreDesMots/assets/vignette-cochon-court-Cy9ZnVCr.png":"b6fe25fb5c35","/LaPierreDesMots/assets/vignette-cochon-ruche-CjypZl5w.png":"5a6cb55c2725","/LaPierreDesMots/assets/vignette-danse-BwuOy0pP.png":"adc0aa9e6143","/LaPierreDesMots/assets/vignette-deux-cubes-DKI1eR1B.png":"be74ebad101c","/LaPierreDesMots/assets/vignette-fleur-arrosee-BaOLsny7.png":"1ab0b7226bfe","/LaPierreDesMots/assets/vignette-fleur-ouverte-CTCoeiJC.png":"390bed20b4d0","/LaPierreDesMots/assets/vignette-fleur-seche-qpSyq2WO.png":"2b37a5b9d05c","/LaPierreDesMots/assets/vignette-grand-DKWxHiw0.png":"93e559ad7364","/LaPierreDesMots/assets/vignette-lit-DUYKp5dL.png":"053469b3b75f","/LaPierreDesMots/assets/vignette-montre-c5BIFUVZ.png":"edcfc28c0269","/LaPierreDesMots/assets/vignette-nuage-gris-GNaEwvOJ.png":"71a03cca6e9a","/LaPierreDesMots/assets/vignette-panier-porte-BxZ3NQ88.png":"1402dfa0de3b","/LaPierreDesMots/assets/vignette-panier-vide-CCguprsk.png":"10163170ef93","/LaPierreDesMots/assets/vignette-papa-aide-D2H9GT2s.png":"f28e39fa7af3","/LaPierreDesMots/assets/vignette-petit-CloWOb0p.png":"32fd7565a94c","/LaPierreDesMots/assets/vignette-pierre-CWKyRphu.png":"301279d93409","/LaPierreDesMots/assets/vignette-pierre-soulevee-BcccERTK.png":"fdd0c19ff926","/LaPierreDesMots/assets/vignette-plage-DxZTN4pm.png":"0917288420ec","/LaPierreDesMots/assets/vignette-pluie-forte-Batanzv3.png":"d3f60016def2","/LaPierreDesMots/assets/vignette-plume-C3-Cdj9e.png":"c8b5f9853bfe","/LaPierreDesMots/assets/vignette-pot-bout-DWblaS79.png":"17dc238858e1","/LaPierreDesMots/assets/vignette-pot-feu-D7JWUv7J.png":"b0255c4df336","/LaPierreDesMots/assets/vignette-pot-rempli-CnEdnnN1.png":"b864a9cdbf54","/LaPierreDesMots/assets/vignette-quilles-placees-Dmuaw3uU.png":"808ed30df5a9","/LaPierreDesMots/assets/vignette-quilles-tombees-BBUa1GMQ.png":"008ce0dda0e1","/LaPierreDesMots/assets/vignette-sable-BPACcjEZ.png":"094870468f99","/LaPierreDesMots/assets/vignette-sac-CUxszlE7.png":"d6d6ca815577","/LaPierreDesMots/assets/vignette-sac-ferme-COYLDLLZ.png":"f6817d6959b4","/LaPierreDesMots/assets/vignette-seau-Bo16GIMe.png":"a41e1f25635b","/LaPierreDesMots/assets/vignette-tonneau-plein-BddlUXI7.png":"812434444817","/LaPierreDesMots/assets/vignette-tonneau-rempli-CtE4EW5l.png":"868aac6dce74","/LaPierreDesMots/assets/vignette-tonneau-vide-BMRhYbVI.png":"ee712698f910","/LaPierreDesMots/assets/vignette-trois-cubes-Cq9alnk_.png":"1a00c88ed595","/LaPierreDesMots/assets/vignette-troisieme-cube-BP6Uy570.png":"42f15c467819","/LaPierreDesMots/assets/village-DK2LavmJ.webp":"2ce6259dc2f2","/LaPierreDesMots/assets/ville-BK2zY7_I.webp":"364e045ff022","/LaPierreDesMots/assets/voiture-jaune-gare-C6dkSwia.webp":"e13d4a6bf7c9","/LaPierreDesMots/assets/volcan-B9fuMrMo.webp":"db0d19a27b14","/LaPierreDesMots/assets/volcan-coulee-DYDGPkpz.png":"69d0d435b514","/LaPierreDesMots/assets/volcan-DjXhS8DU.webp":"2c292811615e","/LaPierreDesMots/assets/volcan-etoiles-filantes-D35yHbGM.png":"8b86ed42b2f0","/LaPierreDesMots/assets/volcan-fresque-C8APKHbC.png":"80e5b057e28c","/LaPierreDesMots/assets/volcan-geodes-BFs7uq5B.png":"8b58f79a6a54","/LaPierreDesMots/assets/volcan-IkarJtBt.png":"909363960aa1","/LaPierreDesMots/assets/volcan-IQiZAWXC.webp":"e92f3bff63ec","/LaPierreDesMots/assets/volcan-sable-DLE4FP0j.png":"a364807deb64","/LaPierreDesMots/assets/volcan-train-B_xek_u6.png":"1bf7e3bbdb88","/LaPierreDesMots/assets/volcan-wagons-Dl67Duap.png":"6be0c68fe470","/LaPierreDesMots/assets/wagon-CYjCtZGp.webp":"679631170412","/LaPierreDesMots/assets/x-c0IGhbPq.png":"85d8b805b693","/LaPierreDesMots/icones/gobi-gardien-192.png":"0aa5542d3d37","/LaPierreDesMots/icones/gobi-gardien-512.png":"159a85128c47"} ?? {};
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

async function mettreEnCacheNoyau() {
  const cache = await caches.open(CACHE_NOYAU);
  try {
    for (let debut = 0; debut < PRECACHE.length; debut += TAILLE_LOT) {
      const lot = PRECACHE.slice(debut, debut + TAILLE_LOT);
      // Attendre chaque écriture avant le nettoyage : Promise.all rejetait pendant que les
      // autres réponses remplissaient encore le cache que le catch venait de supprimer.
      const resultats = await Promise.allSettled(lot.map((url) => prechargerRessource(cache, url)));
      const echec = resultats.find((resultat) => resultat.status === 'rejected');
      if (echec !== undefined) throw echec.reason;
    }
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
