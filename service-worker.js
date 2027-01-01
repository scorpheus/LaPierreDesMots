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

const VERSION = '5c0cb3b58e480ccf';
const BASE = '/LaPierreDesMots/';
const PRECACHE = [
  "/LaPierreDesMots/.vite/manifest.json",
  "/LaPierreDesMots/404.html",
  "/LaPierreDesMots/assets/adaptateur-sqlite-wasm-DTrDYlR-.js",
  "/LaPierreDesMots/assets/aide-gobi-montre-cible.normal.16d5cf94-D9FLCR52.opus",
  "/LaPierreDesMots/assets/aide-gobi-montre-couleur.normal.293474c6-DY6POJC6.opus",
  "/LaPierreDesMots/assets/aide-gobi-relire-consigne.normal.6e817c2f-CRw15hbc.opus",
  "/LaPierreDesMots/assets/aide-gobi-souffle-syllabe.normal.1bbba033-Bap0nSfv.opus",
  "/LaPierreDesMots/assets/aide-gobi-surligne-graphene.normal.8134f11b-C-mY8epe.opus",
  "/LaPierreDesMots/assets/aide-p02K0_sd.svg",
  "/LaPierreDesMots/assets/aller-kb0Id8Sm.js",
  "/LaPierreDesMots/assets/apparition-B3Oqm2Q5.svg",
  "/LaPierreDesMots/assets/banniere-IwedCa9j.svg",
  "/LaPierreDesMots/assets/bestiaire-BNo_WDm2.svg",
  "/LaPierreDesMots/assets/bibliotheque-C3N8Fr2e.svg",
  "/LaPierreDesMots/assets/brume-CrjCvpBi.svg",
  "/LaPierreDesMots/assets/buee-BFmoDiUk.svg",
  "/LaPierreDesMots/assets/Butin-4jyQ3sgP.js",
  "/LaPierreDesMots/assets/CadreSceneActivite-BSz8SPsy.js",
  "/LaPierreDesMots/assets/campement-B66OET3w.svg",
  "/LaPierreDesMots/assets/campement-carte.normal.4505365f-BUb7bkc8.opus",
  "/LaPierreDesMots/assets/campement-chaudron.normal.7896797f-ixkUeisi.opus",
  "/LaPierreDesMots/assets/campement-coffre.normal.6d09ac0f-Cmg1djv5.opus",
  "/LaPierreDesMots/assets/campement-feu.normal.329b0a90-Bt1g7ytO.opus",
  "/LaPierreDesMots/assets/campement-grenouille.normal.c6ef9774-QCaM2MbU.opus",
  "/LaPierreDesMots/assets/campement-IFS5-5Al.json",
  "/LaPierreDesMots/assets/campement-livre-ouvert.normal.fb223587-BnMwWXmr.opus",
  "/LaPierreDesMots/assets/campement-lunette.normal.1d0d17a6-DPeJ1zV9.opus",
  "/LaPierreDesMots/assets/campement-panier-de-pommes.normal.32355f1c-DjSGSggF.opus",
  "/LaPierreDesMots/assets/campement-pierre-gravee.normal.549e535c-3CH3F7rk.opus",
  "/LaPierreDesMots/assets/campement-tente.normal.fa31ff09-DbgFngx7.opus",
  "/LaPierreDesMots/assets/carte-monde-v3-3LKIB-1N.svg",
  "/LaPierreDesMots/assets/cartes-CZU4QRk9.svg",
  "/LaPierreDesMots/assets/CascadeRecompense-DDsxV632.js",
  "/LaPierreDesMots/assets/CestQuoi-D6uab5cw.js",
  "/LaPierreDesMots/assets/chemins-Bz_qUGow.js",
  "/LaPierreDesMots/assets/cite-des-histoires-bibliotheque-histoire-02-c2.normal.a5661597-Csuudp03.opus",
  "/LaPierreDesMots/assets/cite-des-histoires-bibliotheque-histoire-02-c3.normal.c2e31c0d-B1emWyP9.opus",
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
  "/LaPierreDesMots/assets/clairiere-veillee-histoire-01-c1.normal.e9c10bb8-74zQsdid.opus",
  "/LaPierreDesMots/assets/clairiere-veillee-histoire-01-c2.normal.771de859-qvZQArOY.opus",
  "/LaPierreDesMots/assets/collier-Ab_KlpVI.svg",
  "/LaPierreDesMots/assets/commun-BGaluCk_.js",
  "/LaPierreDesMots/assets/compagnon-memorise-C9mOfRMT.js",
  "/LaPierreDesMots/assets/competences-OMAh9bxl.json",
  "/LaPierreDesMots/assets/contenu-embarque-CFGS1nsr.js",
  "/LaPierreDesMots/assets/coquillages-BM65uvex.svg",
  "/LaPierreDesMots/assets/coulee-DYHvFA3G.svg",
  "/LaPierreDesMots/assets/cristal-L00bfdnI.svg",
  "/LaPierreDesMots/assets/decor-KEEOWJU-.js",
  "/LaPierreDesMots/assets/DispositionMoteur-D2gYq6t3.js",
  "/LaPierreDesMots/assets/ductus-minuscules-B8XBqC8V.json",
  "/LaPierreDesMots/assets/echo-conte-DTHgHUJQ.svg",
  "/LaPierreDesMots/assets/echos-BVVjzekT.svg",
  "/LaPierreDesMots/assets/eclats-Drj-2MCy.js",
  "/LaPierreDesMots/assets/ecole-BK-Txehm.svg",
  "/LaPierreDesMots/assets/ecole-place-jNX_q4hV.svg",
  "/LaPierreDesMots/assets/ecole-v2-DGBEfK6b.svg",
  "/LaPierreDesMots/assets/EcranCabane-DSVo0dyi.js",
  "/LaPierreDesMots/assets/EcranCampement-8e_LtXK9.js",
  "/LaPierreDesMots/assets/EcranCarte-D_Zvb9Tk.js",
  "/LaPierreDesMots/assets/EcranChevalet-D6zcSkWT.js",
  "/LaPierreDesMots/assets/EcranCodeParent-CsUBRYVQ.js",
  "/LaPierreDesMots/assets/EcranCoffre-KFrQeEDL.js",
  "/LaPierreDesMots/assets/EcranCuisine-B67YVg5u.js",
  "/LaPierreDesMots/assets/EcranDashboard-CjxTu1Wh.js",
  "/LaPierreDesMots/assets/EcranDebugRecompenses-BTR2yZh-.js",
  "/LaPierreDesMots/assets/EcranFerme-cpFeB8Xe.js",
  "/LaPierreDesMots/assets/EcranGalerieParent-CxVI9SGM.js",
  "/LaPierreDesMots/assets/EcranJardin-DM2riahP.js",
  "/LaPierreDesMots/assets/EcranLivre-55ekd_5L.js",
  "/LaPierreDesMots/assets/EcranMontgolfiere-CDS8JgpI.js",
  "/LaPierreDesMots/assets/EcranOuverture-Ci9AAbj1.js",
  "/LaPierreDesMots/assets/enseigne-BH2kTI7w.svg",
  "/LaPierreDesMots/assets/EnteteActivite-Bk1vSSax.js",
  "/LaPierreDesMots/assets/etoiles-filantes-BB5-xaYc.svg",
  "/LaPierreDesMots/assets/ferme-PuKnkIgs.js",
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
  "/LaPierreDesMots/assets/Gestes-BkZkfD1k.js",
  "/LaPierreDesMots/assets/Gobi-BkWi2GhR.js",
  "/LaPierreDesMots/assets/gobi-stades-Bocc4r_k.json",
  "/LaPierreDesMots/assets/grenouilles-BuCMD2GP.svg",
  "/LaPierreDesMots/assets/guirlande-BoZr2VSf.svg",
  "/LaPierreDesMots/assets/hesitation-BBCjGqUA.svg",
  "/LaPierreDesMots/assets/images-CHKS667I.js",
  "/LaPierreDesMots/assets/images-cK3LMTNJ.js",
  "/LaPierreDesMots/assets/images-monde-B3NkpULx.js",
  "/LaPierreDesMots/assets/index-BbSgApVI.js",
  "/LaPierreDesMots/assets/index-DRefDHMM.js",
  "/LaPierreDesMots/assets/joie-C4xsL_9o.svg",
  "/LaPierreDesMots/assets/lianes-Llw4yK2T.svg",
  "/LaPierreDesMots/assets/lieux-annonces-Blacre8J.js",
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
  "/LaPierreDesMots/assets/modele-Dxr2ptFg.js",
  "/LaPierreDesMots/assets/mot-ami.normal.5152cc21-BPXkuPDj.opus",
  "/LaPierreDesMots/assets/mot-ami.syllabe.5152cc21-BO-0LHsN.opus",
  "/LaPierreDesMots/assets/mot-arbre.normal.5b81c7c3-BHDv_U81.opus",
  "/LaPierreDesMots/assets/mot-arbre.syllabe.5b81c7c3-0GVlYzKr.opus",
  "/LaPierreDesMots/assets/mot-arbres.normal.b08004b5-pmsArniC.opus",
  "/LaPierreDesMots/assets/mot-arbres.syllabe.b08004b5-oHmgZMC2.opus",
  "/LaPierreDesMots/assets/mot-assemble.normal.63ebfab6-Dx4xrGwc.opus",
  "/LaPierreDesMots/assets/mot-assemble.syllabe.63ebfab6-D0ltv2FQ.opus",
  "/LaPierreDesMots/assets/mot-attrape.normal.ddaa6f07-DwVpXHjD.opus",
  "/LaPierreDesMots/assets/mot-attrape.syllabe.ddaa6f07-CfmRrV4g.opus",
  "/LaPierreDesMots/assets/mot-autres.normal.3f927a48-BdYHY3D8.opus",
  "/LaPierreDesMots/assets/mot-autres.syllabe.3f927a48-Bm2rCFR1.opus",
  "/LaPierreDesMots/assets/mot-bain.normal.e39456c1-DWroKNk6.opus",
  "/LaPierreDesMots/assets/mot-bain.syllabe.e39456c1-BaVSdOYF.opus",
  "/LaPierreDesMots/assets/mot-balle.normal.a89481fe-DCYXx3zZ.opus",
  "/LaPierreDesMots/assets/mot-balle.syllabe.a89481fe-Dh4mTOh7.opus",
  "/LaPierreDesMots/assets/mot-ballon.normal.371be576-zmRe_9Jr.opus",
  "/LaPierreDesMots/assets/mot-ballon.syllabe.371be576-DnLfRbNI.opus",
  "/LaPierreDesMots/assets/mot-banc.normal.d9ad4a57-CDjLffQI.opus",
  "/LaPierreDesMots/assets/mot-banc.syllabe.d9ad4a57-z3_dnWex.opus",
  "/LaPierreDesMots/assets/mot-barque.normal.c6e0f975-eD50ZuCh.opus",
  "/LaPierreDesMots/assets/mot-barque.syllabe.c6e0f975-DtVxY_PV.opus",
  "/LaPierreDesMots/assets/mot-bas.normal.cc9fa8a9-CQSgtFGk.opus",
  "/LaPierreDesMots/assets/mot-bas.syllabe.cc9fa8a9-4DqOtGop.opus",
  "/LaPierreDesMots/assets/mot-bateau.normal.25c9ec1e-CkDjPwNx.opus",
  "/LaPierreDesMots/assets/mot-bateau.syllabe.25c9ec1e-B8hYMmCd.opus",
  "/LaPierreDesMots/assets/mot-billot.normal.5b5a1d62-WIZRafjU.opus",
  "/LaPierreDesMots/assets/mot-billot.syllabe.5b5a1d62-B-dJFxNy.opus",
  "/LaPierreDesMots/assets/mot-bleu.normal.50ab0299-BT6MWW60.opus",
  "/LaPierreDesMots/assets/mot-bleu.syllabe.50ab0299-CMK_RKfj.opus",
  "/LaPierreDesMots/assets/mot-bol.normal.cd8b78cd-BctaaPdA.opus",
  "/LaPierreDesMots/assets/mot-bol.syllabe.cd8b78cd-Tb-CXKza.opus",
  "/LaPierreDesMots/assets/mot-bon.normal.72b90a0d-G08G8XX3.opus",
  "/LaPierreDesMots/assets/mot-bon.syllabe.72b90a0d-C8VaU2oz.opus",
  "/LaPierreDesMots/assets/mot-boule.normal.c75e7e2c-CMhFBUEb.opus",
  "/LaPierreDesMots/assets/mot-boule.syllabe.c75e7e2c-zwnqJBDs.opus",
  "/LaPierreDesMots/assets/mot-brun.normal.3fa8a7bb-BxOIOzTn.opus",
  "/LaPierreDesMots/assets/mot-brun.syllabe.3fa8a7bb-C_y45zvZ.opus",
  "/LaPierreDesMots/assets/mot-cadeau.normal.620db8af-D81r8Kpk.opus",
  "/LaPierreDesMots/assets/mot-cadeau.syllabe.620db8af-BRY7Bkfk.opus",
  "/LaPierreDesMots/assets/mot-cahier.normal.c567233f-DLVsQRBM.opus",
  "/LaPierreDesMots/assets/mot-cahier.syllabe.c567233f-D3L6bgZ5.opus",
  "/LaPierreDesMots/assets/mot-caillou.normal.2e266839-CZaNAhLk.opus",
  "/LaPierreDesMots/assets/mot-caillou.syllabe.2e266839-LmUtiPmN.opus",
  "/LaPierreDesMots/assets/mot-chapeau.normal.b54ae0fe-BCem-C2-.opus",
  "/LaPierreDesMots/assets/mot-chapeau.syllabe.b54ae0fe-DsM4Ea1x.opus",
  "/LaPierreDesMots/assets/mot-chat.normal.31e06f7d-DWZ6uIzR.opus",
  "/LaPierreDesMots/assets/mot-chat.syllabe.31e06f7d-C4EZ1SpF.opus",
  "/LaPierreDesMots/assets/mot-chaud.normal.9b53eea6-B1cKKe9T.opus",
  "/LaPierreDesMots/assets/mot-chaud.syllabe.9b53eea6-8YHZLHHb.opus",
  "/LaPierreDesMots/assets/mot-ciel.normal.9d4f829a-DVpMszuW.opus",
  "/LaPierreDesMots/assets/mot-ciel.syllabe.9d4f829a-sm1mGpmH.opus",
  "/LaPierreDesMots/assets/mot-citron.normal.191f148d-CmreCx8f.opus",
  "/LaPierreDesMots/assets/mot-citron.syllabe.191f148d-CZ3y8ziZ.opus",
  "/LaPierreDesMots/assets/mot-colorie.normal.9de926e8-CcRr-H7G.opus",
  "/LaPierreDesMots/assets/mot-colorie.syllabe.9de926e8-7AuPXBIF.opus",
  "/LaPierreDesMots/assets/mot-coq.normal.9a3071b8-Bg0-S06K.opus",
  "/LaPierreDesMots/assets/mot-coq.syllabe.9a3071b8-aqypVTv1.opus",
  "/LaPierreDesMots/assets/mot-couleur.normal.cb1d1dbb-Bhn-_qp_.opus",
  "/LaPierreDesMots/assets/mot-couleur.syllabe.cb1d1dbb-CU_tT-7M.opus",
  "/LaPierreDesMots/assets/mot-cour.normal.4917b6fb-C9B2Q2bF.opus",
  "/LaPierreDesMots/assets/mot-cour.syllabe.4917b6fb-eeOxuxrG.opus",
  "/LaPierreDesMots/assets/mot-cristal.normal.b3f465e9-PXm-HfCT.opus",
  "/LaPierreDesMots/assets/mot-cristal.syllabe.b3f465e9-Cg4fuUj-.opus",
  "/LaPierreDesMots/assets/mot-dernier.normal.fe23d0ab-CU7OdtvI.opus",
  "/LaPierreDesMots/assets/mot-dernier.syllabe.fe23d0ab-BnfTen8U.opus",
  "/LaPierreDesMots/assets/mot-derniers.normal.4f67ef59-Dyd_4Tjj.opus",
  "/LaPierreDesMots/assets/mot-derniers.syllabe.4f67ef59-B06OGWcS.opus",
  "/LaPierreDesMots/assets/mot-dessin.normal.4098b292-DPHZBeLC.opus",
  "/LaPierreDesMots/assets/mot-dessin.syllabe.4098b292-Cf-h1KA9.opus",
  "/LaPierreDesMots/assets/mot-drapeau.normal.27b86c4e-CzlnzYi4.opus",
  "/LaPierreDesMots/assets/mot-drapeau.syllabe.27b86c4e-RbJ-pFGo.opus",
  "/LaPierreDesMots/assets/mot-droite.normal.612fd4b4-OhGeb_Cr.opus",
  "/LaPierreDesMots/assets/mot-droite.syllabe.612fd4b4-DLexqCJf.opus",
  "/LaPierreDesMots/assets/mot-eau.normal.c9b12f5e-lkRCwXAD.opus",
  "/LaPierreDesMots/assets/mot-eau.syllabe.c9b12f5e-C5HPCRSJ.opus",
  "/LaPierreDesMots/assets/mot-ecole.normal.f0f772e1-GF3yyer4.opus",
  "/LaPierreDesMots/assets/mot-ecole.syllabe.f0f772e1-OoJNh3ur.opus",
  "/LaPierreDesMots/assets/mot-enclume.normal.aeecec7a-iPBRQ4Zh.opus",
  "/LaPierreDesMots/assets/mot-enclume.syllabe.aeecec7a-BCXtPyfq.opus",
  "/LaPierreDesMots/assets/mot-enfant.normal.d244f9e1-DDNsvCXK.opus",
  "/LaPierreDesMots/assets/mot-enfant.syllabe.d244f9e1-BcRjZSai.opus",
  "/LaPierreDesMots/assets/mot-entends.normal.ebece743-DTIf3RQy.opus",
  "/LaPierreDesMots/assets/mot-entends.syllabe.ebece743-BUIwSDgP.opus",
  "/LaPierreDesMots/assets/mot-escargot.normal.3b144795-CPMw0_ys.opus",
  "/LaPierreDesMots/assets/mot-escargot.syllabe.3b144795-Cx0xRRiy.opus",
  "/LaPierreDesMots/assets/mot-farine.normal.192503e6-D-G7-eSs.opus",
  "/LaPierreDesMots/assets/mot-farine.syllabe.192503e6-DP00IzKp.opus",
  "/LaPierreDesMots/assets/mot-fenetres.normal.28662666-Dc6l2ZBB.opus",
  "/LaPierreDesMots/assets/mot-fenetres.syllabe.28662666-DXhey6vN.opus",
  "/LaPierreDesMots/assets/mot-feu.normal.d23e0043-DXWX5lDb.opus",
  "/LaPierreDesMots/assets/mot-feu.syllabe.d23e0043-Dh0B5v2D.opus",
  "/LaPierreDesMots/assets/mot-feuille.normal.b901fe4b-B2lFl-wU.opus",
  "/LaPierreDesMots/assets/mot-feuille.syllabe.b901fe4b-0jhffG3c.opus",
  "/LaPierreDesMots/assets/mot-feuilles.normal.62a43c6b-BSW9VN4y.opus",
  "/LaPierreDesMots/assets/mot-feuilles.syllabe.62a43c6b-9dtZkB1s.opus",
  "/LaPierreDesMots/assets/mot-fille.normal.23588f83-D795WG1G.opus",
  "/LaPierreDesMots/assets/mot-fille.syllabe.23588f83-BswwBysI.opus",
  "/LaPierreDesMots/assets/mot-fleurs.normal.a23faa7d-BST3GPRJ.opus",
  "/LaPierreDesMots/assets/mot-fleurs.syllabe.a23faa7d-DhU1u_iQ.opus",
  "/LaPierreDesMots/assets/mot-four.normal.04efaf08-WoVszpcG.opus",
  "/LaPierreDesMots/assets/mot-four.syllabe.04efaf08-DN97JDnJ.opus",
  "/LaPierreDesMots/assets/mot-froid.normal.1cf63f8c-DV5uKuSp.opus",
  "/LaPierreDesMots/assets/mot-froid.syllabe.1cf63f8c-BGY6rrMY.opus",
  "/LaPierreDesMots/assets/mot-gant.normal.9b795bba-DrzKGdAp.opus",
  "/LaPierreDesMots/assets/mot-gant.syllabe.9b795bba-LSwcp4BJ.opus",
  "/LaPierreDesMots/assets/mot-gateau.normal.fc330c3b-3obbO_AC.opus",
  "/LaPierreDesMots/assets/mot-gateau.syllabe.fc330c3b-Bfc_b-qG.opus",
  "/LaPierreDesMots/assets/mot-gauche.normal.96cbc489-P55oRXjG.opus",
  "/LaPierreDesMots/assets/mot-gauche.syllabe.96cbc489-rfpKE0hi.opus",
  "/LaPierreDesMots/assets/mot-gobi.normal.ed7206a0-DK3JA9OU.opus",
  "/LaPierreDesMots/assets/mot-gobi.syllabe.ed7206a0-BSBP4UrO.opus",
  "/LaPierreDesMots/assets/mot-grand.normal.4361cc01-DUBcBUfc.opus",
  "/LaPierreDesMots/assets/mot-grand.syllabe.4361cc01-Bm_iv2It.opus",
  "/LaPierreDesMots/assets/mot-grave.normal.ebefe184-Ba3r2rJ-.opus",
  "/LaPierreDesMots/assets/mot-grave.syllabe.ebefe184-BozUyLGM.opus",
  "/LaPierreDesMots/assets/mot-grotte.normal.d3521485-DYfaQ-CS.opus",
  "/LaPierreDesMots/assets/mot-grotte.syllabe.d3521485-JuB-z-Ry.opus",
  "/LaPierreDesMots/assets/mot-haut.normal.8a627e1a-1A3NDxk3.opus",
  "/LaPierreDesMots/assets/mot-haut.syllabe.8a627e1a-RGiumZMG.opus",
  "/LaPierreDesMots/assets/mot-hibou.normal.45e24a00-BnJLEXN3.opus",
  "/LaPierreDesMots/assets/mot-hibou.syllabe.45e24a00-D6ShDIkv.opus",
  "/LaPierreDesMots/assets/mot-histoire.normal.d15eec53-DHYk5_2k.opus",
  "/LaPierreDesMots/assets/mot-histoire.syllabe.d15eec53-CP4ViJh4.opus",
  "/LaPierreDesMots/assets/mot-image.normal.6105d6cc-CZmP_rgL.opus",
  "/LaPierreDesMots/assets/mot-image.syllabe.6105d6cc-Bhf5rSx8.opus",
  "/LaPierreDesMots/assets/mot-images.normal.21b2eed1-BGqrJ0BD.opus",
  "/LaPierreDesMots/assets/mot-images.syllabe.21b2eed1-CeYYXK_u.opus",
  "/LaPierreDesMots/assets/mot-jardin.normal.44a8bb1d-CcjUAtsG.opus",
  "/LaPierreDesMots/assets/mot-jardin.syllabe.44a8bb1d-Bq4-c9SD.opus",
  "/LaPierreDesMots/assets/mot-jaune.normal.d0a127e3-CRGF2WQU.opus",
  "/LaPierreDesMots/assets/mot-jaune.syllabe.d0a127e3-Bww-io_H.opus",
  "/LaPierreDesMots/assets/mot-jaunes.normal.b34eda92-t0eOTRdT.opus",
  "/LaPierreDesMots/assets/mot-jaunes.syllabe.b34eda92-CEAYD8oh.opus",
  "/LaPierreDesMots/assets/mot-joue.normal.de4b90d9-CaoQ8YZs.opus",
  "/LaPierreDesMots/assets/mot-joue.syllabe.de4b90d9-CKJRmFs2.opus",
  "/LaPierreDesMots/assets/mot-jour.normal.b5977b83-C_5z1vr1.opus",
  "/LaPierreDesMots/assets/mot-jour.syllabe.b5977b83-wgGgC7AD.opus",
  "/LaPierreDesMots/assets/mot-lanterne.normal.23df2ca4-C4oPkcUi.opus",
  "/LaPierreDesMots/assets/mot-lanterne.syllabe.23df2ca4-8gPv2DSA.opus",
  "/LaPierreDesMots/assets/mot-lapin.normal.7b2f2147-kTzy0d33.opus",
  "/LaPierreDesMots/assets/mot-lapin.syllabe.7b2f2147-292uRNbO.opus",
  "/LaPierreDesMots/assets/mot-lettre.normal.1a48b8a2-bcH06dRk.opus",
  "/LaPierreDesMots/assets/mot-lettre.syllabe.1a48b8a2-CR06z3yP.opus",
  "/LaPierreDesMots/assets/mot-lis.normal.afc0b0d1-DfvMjRFl.opus",
  "/LaPierreDesMots/assets/mot-lis.syllabe.afc0b0d1-98kjmTNH.opus",
  "/LaPierreDesMots/assets/mot-lu.normal.80c0fcbb-BLCOdJdx.opus",
  "/LaPierreDesMots/assets/mot-lu.syllabe.80c0fcbb-CxUSpdGz.opus",
  "/LaPierreDesMots/assets/mot-luciole.normal.47bf7ff9-qLnwXNpQ.opus",
  "/LaPierreDesMots/assets/mot-luciole.syllabe.47bf7ff9-gjUZZwT_.opus",
  "/LaPierreDesMots/assets/mot-lune.normal.5c7f259c-D5ditOrP.opus",
  "/LaPierreDesMots/assets/mot-lune.syllabe.5c7f259c-C4V--55N.opus",
  "/LaPierreDesMots/assets/mot-main.normal.0d6e4079-B247-uZI.opus",
  "/LaPierreDesMots/assets/mot-main.syllabe.0d6e4079-CI_J3Bjx.opus",
  "/LaPierreDesMots/assets/mot-maitresse.normal.58493a86-BFbKYk6-.opus",
  "/LaPierreDesMots/assets/mot-maitresse.syllabe.58493a86-CdBJzIU_.opus",
  "/LaPierreDesMots/assets/mot-maman.normal.d271a043-C5aA7zH1.opus",
  "/LaPierreDesMots/assets/mot-maman.syllabe.d271a043-B77bTk1A.opus",
  "/LaPierreDesMots/assets/mot-marche.normal.26074bd0-BeesqDFD.opus",
  "/LaPierreDesMots/assets/mot-marche.syllabe.26074bd0-BkUfjK5a.opus",
  "/LaPierreDesMots/assets/mot-marteau.normal.ff60b514-R8xCly5X.opus",
  "/LaPierreDesMots/assets/mot-marteau.syllabe.ff60b514-DrAkYKvS.opus",
  "/LaPierreDesMots/assets/mot-matin.normal.f3cce486-Dg9FPfyc.opus",
  "/LaPierreDesMots/assets/mot-matin.syllabe.f3cce486-CkAD7bv9.opus",
  "/LaPierreDesMots/assets/mot-montagne.normal.16f3b307-lZpW6RGE.opus",
  "/LaPierreDesMots/assets/mot-montagne.syllabe.16f3b307-DzuGZ3DM.opus",
  "/LaPierreDesMots/assets/mot-mot.normal.01459f1a-_RWb2WqK.opus",
  "/LaPierreDesMots/assets/mot-mot.syllabe.01459f1a-CyfXbMwr.opus",
  "/LaPierreDesMots/assets/mot-mots.normal.c8c589d0-DDsAQ_6Y.opus",
  "/LaPierreDesMots/assets/mot-mots.syllabe.c8c589d0-BbdMzu2r.opus",
  "/LaPierreDesMots/assets/mot-nenuphar.normal.ff760d4b-BHUGepcd.opus",
  "/LaPierreDesMots/assets/mot-nenuphar.syllabe.ff760d4b-BZri-kdI.opus",
  "/LaPierreDesMots/assets/mot-nid.normal.fad9ac0e-D81O-d-C.opus",
  "/LaPierreDesMots/assets/mot-nid.syllabe.fad9ac0e-CuCapzOM.opus",
  "/LaPierreDesMots/assets/mot-noir.normal.c203c6bc-BZDrODTO.opus",
  "/LaPierreDesMots/assets/mot-noir.syllabe.c203c6bc-BfntvCys.opus",
  "/LaPierreDesMots/assets/mot-oiseau.normal.1fb96943-B-gjCY89.opus",
  "/LaPierreDesMots/assets/mot-oiseau.syllabe.1fb96943-CftXSRbC.opus",
  "/LaPierreDesMots/assets/mot-ombre.normal.a777e4bc-CAxxL-8V.opus",
  "/LaPierreDesMots/assets/mot-ombre.syllabe.a777e4bc-oM4-ibML.opus",
  "/LaPierreDesMots/assets/mot-ont.normal.f2b39dda-DwOhbkOU.opus",
  "/LaPierreDesMots/assets/mot-ont.syllabe.f2b39dda-BFxiG9YN.opus",
  "/LaPierreDesMots/assets/mot-orange.normal.1b4c9133-Ctp3QIIn.opus",
  "/LaPierreDesMots/assets/mot-orange.syllabe.1b4c9133-Caf1tVsr.opus",
  "/LaPierreDesMots/assets/mot-ordre.normal.84952c95-Dsy_AeKa.opus",
  "/LaPierreDesMots/assets/mot-ordre.syllabe.84952c95-96H6gdTL.opus",
  "/LaPierreDesMots/assets/mot-ou.normal.e4e8fba4-ZXLkYmv4.opus",
  "/LaPierreDesMots/assets/mot-ou.syllabe.e4e8fba4-BBcaVQ1o.opus",
  "/LaPierreDesMots/assets/mot-ours.normal.ae0bec9e-BjHsOJr1.opus",
  "/LaPierreDesMots/assets/mot-ours.syllabe.ae0bec9e-D2jME0s7.opus",
  "/LaPierreDesMots/assets/mot-page.normal.3660315a-5-iLfifw.opus",
  "/LaPierreDesMots/assets/mot-page.syllabe.3660315a-BEMxIaPR.opus",
  "/LaPierreDesMots/assets/mot-pain.normal.5c78c8e7-CFHlck6z.opus",
  "/LaPierreDesMots/assets/mot-pain.syllabe.5c78c8e7-CwvDYtFi.opus",
  "/LaPierreDesMots/assets/mot-panier.normal.edfbc24a-Bcv3NabG.opus",
  "/LaPierreDesMots/assets/mot-panier.syllabe.edfbc24a-Cvhsg7_j.opus",
  "/LaPierreDesMots/assets/mot-pas.normal.7f1f073d-5x41d-Jw.opus",
  "/LaPierreDesMots/assets/mot-pas.syllabe.7f1f073d-CIZkCQUn.opus",
  "/LaPierreDesMots/assets/mot-petit.normal.8e3cefcb-BLHECDnC.opus",
  "/LaPierreDesMots/assets/mot-petit.syllabe.8e3cefcb-DHWBez4f.opus",
  "/LaPierreDesMots/assets/mot-petite.normal.9d11836c-mYMHpCtS.opus",
  "/LaPierreDesMots/assets/mot-petite.syllabe.9d11836c-Cp2xTz2M.opus",
  "/LaPierreDesMots/assets/mot-photo.normal.55c64d0f-Bi7sHsga.opus",
  "/LaPierreDesMots/assets/mot-photo.syllabe.55c64d0f-tFNvitkb.opus",
  "/LaPierreDesMots/assets/mot-phrase.normal.c00062f7-OhBuL9NY.opus",
  "/LaPierreDesMots/assets/mot-phrase.syllabe.c00062f7-CHmaxZ6d.opus",
  "/LaPierreDesMots/assets/mot-pierre.normal.d5a5d66b-B5Q2PoGg.opus",
  "/LaPierreDesMots/assets/mot-pierre.syllabe.d5a5d66b-BJRRGUbE.opus",
  "/LaPierreDesMots/assets/mot-plume.normal.0ef0c490-BPUzuyWv.opus",
  "/LaPierreDesMots/assets/mot-plume.syllabe.0ef0c490-DHw1a-2W.opus",
  "/LaPierreDesMots/assets/mot-poire.normal.e7854e19-Bt7g5Ynx.opus",
  "/LaPierreDesMots/assets/mot-poire.syllabe.e7854e19-xF_WMyRj.opus",
  "/LaPierreDesMots/assets/mot-poisson.normal.c8c3727d-BgzOMjAP.opus",
  "/LaPierreDesMots/assets/mot-poisson.syllabe.c8c3727d-Dmx95Rz3.opus",
  "/LaPierreDesMots/assets/mot-pomme.normal.9169bf3e-BFphfFDS.opus",
  "/LaPierreDesMots/assets/mot-pomme.syllabe.9169bf3e-D0xmyV-A.opus",
  "/LaPierreDesMots/assets/mot-pont.normal.59e5c331-DXf2XJ0j.opus",
  "/LaPierreDesMots/assets/mot-pont.syllabe.59e5c331-BGQb4H78.opus",
  "/LaPierreDesMots/assets/mot-ponton.normal.552cf43b-CFX1wdEZ.opus",
  "/LaPierreDesMots/assets/mot-ponton.syllabe.552cf43b-CIyIiSGy.opus",
  "/LaPierreDesMots/assets/mot-porte.normal.002c16d9-BlJx7dA_.opus",
  "/LaPierreDesMots/assets/mot-porte.syllabe.002c16d9-d_lsSmS8.opus",
  "/LaPierreDesMots/assets/mot-pot.normal.74a51c3c-Ba0NX6u9.opus",
  "/LaPierreDesMots/assets/mot-pot.syllabe.74a51c3c-DZDoomCJ.opus",
  "/LaPierreDesMots/assets/mot-poule.normal.6047c27b-PrckcElR.opus",
  "/LaPierreDesMots/assets/mot-poule.syllabe.6047c27b-BP4zyfiv.opus",
  "/LaPierreDesMots/assets/mot-pull.normal.c5f5571c-BnMgIZDY.opus",
  "/LaPierreDesMots/assets/mot-pull.syllabe.c5f5571c-C416tctV.opus",
  "/LaPierreDesMots/assets/mot-qui.normal.76017619-yXYrJFiK.opus",
  "/LaPierreDesMots/assets/mot-qui.syllabe.76017619-Dqfvxr7P.opus",
  "/LaPierreDesMots/assets/mot-range.normal.2269c0be-Di4Kqe9k.opus",
  "/LaPierreDesMots/assets/mot-range.syllabe.2269c0be-DiEfIjB2.opus",
  "/LaPierreDesMots/assets/mot-rat.normal.9950cec2-CgE11dBX.opus",
  "/LaPierreDesMots/assets/mot-rat.syllabe.9950cec2-C57RHz4_.opus",
  "/LaPierreDesMots/assets/mot-renard.normal.7e9de079-h7G2Ou0-.opus",
  "/LaPierreDesMots/assets/mot-renard.syllabe.7e9de079-yOOz-z4F.opus",
  "/LaPierreDesMots/assets/mot-rideau.normal.b6584c5b-D5Ngm6-j.opus",
  "/LaPierreDesMots/assets/mot-rideau.syllabe.b6584c5b-PQjI3pae.opus",
  "/LaPierreDesMots/assets/mot-rond.normal.65711adc-DYN0J0ud.opus",
  "/LaPierreDesMots/assets/mot-rond.syllabe.65711adc-xAEp7Tr0.opus",
  "/LaPierreDesMots/assets/mot-ronde.normal.9174d5bc-BXxDWzUE.opus",
  "/LaPierreDesMots/assets/mot-ronde.syllabe.9174d5bc-DRttTUo-.opus",
  "/LaPierreDesMots/assets/mot-rose.normal.618d663a-Btq3XY1X.opus",
  "/LaPierreDesMots/assets/mot-rose.syllabe.618d663a-Co52mcNQ.opus",
  "/LaPierreDesMots/assets/mot-roses.normal.0515aa08-Ghy4YL9t.opus",
  "/LaPierreDesMots/assets/mot-roses.syllabe.0515aa08-QLNnhUtG.opus",
  "/LaPierreDesMots/assets/mot-rouge.normal.36d8324d-DrQ3hmU2.opus",
  "/LaPierreDesMots/assets/mot-rouge.syllabe.36d8324d--T4rBt2t.opus",
  "/LaPierreDesMots/assets/mot-route.normal.8a84e406-DenUrPgf.opus",
  "/LaPierreDesMots/assets/mot-route.syllabe.8a84e406-BZsZJMbk.opus",
  "/LaPierreDesMots/assets/mot-sac.normal.162bd1e6-B9KXSvZj.opus",
  "/LaPierreDesMots/assets/mot-sac.syllabe.162bd1e6-C_hSDD_2.opus",
  "/LaPierreDesMots/assets/mot-saule.normal.9ddf37a1-Cz_Okg6D.opus",
  "/LaPierreDesMots/assets/mot-saule.syllabe.9ddf37a1-BEbumiwg.opus",
  "/LaPierreDesMots/assets/mot-seau.normal.0ad57799-BzoVRBmZ.opus",
  "/LaPierreDesMots/assets/mot-seau.syllabe.0ad57799-4_y7rpkR.opus",
  "/LaPierreDesMots/assets/mot-sel.normal.69110cef-Bag5xN_q.opus",
  "/LaPierreDesMots/assets/mot-sel.syllabe.69110cef-Dd8YQpfY.opus",
  "/LaPierreDesMots/assets/mot-soleil.normal.e93e24c1-Czu1dwz3.opus",
  "/LaPierreDesMots/assets/mot-soleil.syllabe.e93e24c1-CEBQkqIV.opus",
  "/LaPierreDesMots/assets/mot-son.normal.98aa6675-m3zSkaxA.opus",
  "/LaPierreDesMots/assets/mot-son.syllabe.98aa6675--yRs8QRE.opus",
  "/LaPierreDesMots/assets/mot-suis.normal.1dad10cd-CTF-IVEw.opus",
  "/LaPierreDesMots/assets/mot-suis.syllabe.1dad10cd-DVyYv1qb.opus",
  "/LaPierreDesMots/assets/mot-syllabe.normal.60461a93-BVXYNXbM.opus",
  "/LaPierreDesMots/assets/mot-syllabe.syllabe.60461a93-CZViOFv9.opus",
  "/LaPierreDesMots/assets/mot-syllabes.normal.d98e3cad-Dl5D6L5E.opus",
  "/LaPierreDesMots/assets/mot-syllabes.syllabe.d98e3cad-p8ct9J3G.opus",
  "/LaPierreDesMots/assets/mot-tableau.normal.5f0974ee-BFrpB8GS.opus",
  "/LaPierreDesMots/assets/mot-tableau.syllabe.5f0974ee-BIkemM1g.opus",
  "/LaPierreDesMots/assets/mot-tapis.normal.3031e08e-InoiVVdC.opus",
  "/LaPierreDesMots/assets/mot-tapis.syllabe.3031e08e-HDKVZAFt.opus",
  "/LaPierreDesMots/assets/mot-tente.normal.906b8abc-CZ5NCq0G.opus",
  "/LaPierreDesMots/assets/mot-tente.syllabe.906b8abc-CPsdY4WN.opus",
  "/LaPierreDesMots/assets/mot-toit.normal.8693a230-BJ4650vC.opus",
  "/LaPierreDesMots/assets/mot-toit.syllabe.8693a230-jwRkwEq4.opus",
  "/LaPierreDesMots/assets/mot-touche.normal.7d54967d-XNJRr1ei.opus",
  "/LaPierreDesMots/assets/mot-touche.syllabe.7d54967d-D5rNmZr7.opus",
  "/LaPierreDesMots/assets/mot-tronc.normal.3065950f-MhmgGAI5.opus",
  "/LaPierreDesMots/assets/mot-tronc.syllabe.3065950f-CWGT2wzp.opus",
  "/LaPierreDesMots/assets/mot-trou.normal.c5041cd3-LN0xD_p0.opus",
  "/LaPierreDesMots/assets/mot-trou.syllabe.c5041cd3-Dh_8Dc0a.opus",
  "/LaPierreDesMots/assets/mot-trouve.normal.d8631f57-B48YkbbE.opus",
  "/LaPierreDesMots/assets/mot-trouve.syllabe.d8631f57-Oi5U9sWw.opus",
  "/LaPierreDesMots/assets/mot-veau.normal.679cf52c-CULDzSdD.opus",
  "/LaPierreDesMots/assets/mot-veau.syllabe.679cf52c-BFQX6OYk.opus",
  "/LaPierreDesMots/assets/mot-vent.normal.aa7ff82f-C5zmXJGi.opus",
  "/LaPierreDesMots/assets/mot-vent.syllabe.aa7ff82f-hLYlp4Nt.opus",
  "/LaPierreDesMots/assets/mot-verre.normal.5a8a59d9-DGH-DWHF.opus",
  "/LaPierreDesMots/assets/mot-verre.syllabe.5a8a59d9-BWmCh9sX.opus",
  "/LaPierreDesMots/assets/mot-vert.normal.6a103aec-B9OKV744.opus",
  "/LaPierreDesMots/assets/mot-vert.syllabe.6a103aec-BwpcaClw.opus",
  "/LaPierreDesMots/assets/mot-viande.normal.6c910eb0-1cy8nwE9.opus",
  "/LaPierreDesMots/assets/mot-viande.syllabe.6c910eb0-BSaC3uKV.opus",
  "/LaPierreDesMots/assets/mot-violet.normal.22d2084f-B3vnixgK.opus",
  "/LaPierreDesMots/assets/mot-violet.syllabe.22d2084f-D7-gx6mn.opus",
  "/LaPierreDesMots/assets/mot-voiture.normal.6ac56698-C3SZ0Zqz.opus",
  "/LaPierreDesMots/assets/mot-voiture.syllabe.6ac56698-57jnrBO3.opus",
  "/LaPierreDesMots/assets/MoteurLibre-DzUmPdBy.js",
  "/LaPierreDesMots/assets/nenuphars-D1XEdgCp.svg",
  "/LaPierreDesMots/assets/noeuds-faits-8PlXPxy-.js",
  "/LaPierreDesMots/assets/nom-region-CXbNQCrP.js",
  "/LaPierreDesMots/assets/oiseau-FBCoe-WG.svg",
  "/LaPierreDesMots/assets/orage-2MJkMS12.svg",
  "/LaPierreDesMots/assets/paniers-Ci1wActs.svg",
  "/LaPierreDesMots/assets/Panneau-CPMbvQ4J.js",
  "/LaPierreDesMots/assets/parapluie-xj_jpAmg.svg",
  "/LaPierreDesMots/assets/ParcoursChemins-DzPrO1JV.js",
  "/LaPierreDesMots/assets/paroi-libre-DBhH1Jh2.svg",
  "/LaPierreDesMots/assets/partage-Bt86hxwe.js",
  "/LaPierreDesMots/assets/partage-vallee-tlgmVaKD.js",
  "/LaPierreDesMots/assets/partie-SITQjxYH.js",
  "/LaPierreDesMots/assets/pas-japonais-tp6CkWy7.svg",
  "/LaPierreDesMots/assets/passage-BBo75E7t.svg",
  "/LaPierreDesMots/assets/pellicule-dV3TP-hu.svg",
  "/LaPierreDesMots/assets/petit-tour-3HbIYQ2B.js",
  "/LaPierreDesMots/assets/pierre-gL_LryVd.svg",
  "/LaPierreDesMots/assets/poisson-T3d7wgfp.svg",
  "/LaPierreDesMots/assets/poissons-B2yEcocG.svg",
  "/LaPierreDesMots/assets/ponton-BAopEDcG.svg",
  "/LaPierreDesMots/assets/ponts-DnMR1Jxq.svg",
  "/LaPierreDesMots/assets/port-local-CQ4iso-x.js",
  "/LaPierreDesMots/assets/rayonnages-BeJ6vWwN.svg",
  "/LaPierreDesMots/assets/referentiels-BtUu4FG2.js",
  "/LaPierreDesMots/assets/regions-DeBlE4Jj.json",
  "/LaPierreDesMots/assets/RegleDuMoment-telx9RCu.js",
  "/LaPierreDesMots/assets/repos-DBQqkFKN.svg",
  "/LaPierreDesMots/assets/roseaux-D1etFX69.svg",
  "/LaPierreDesMots/assets/sable-CvRf_qDg.svg",
  "/LaPierreDesMots/assets/soleil-CVU_LB_i.svg",
  "/LaPierreDesMots/assets/souche-DCHNaS0B.svg",
  "/LaPierreDesMots/assets/SpriteCompagnon-DYzIxeY3.js",
  "/LaPierreDesMots/assets/sqlite-wasm.worker-D3ywKbxc.js",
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
  "/LaPierreDesMots/assets/style-BfqTAEzF.css",
  "/LaPierreDesMots/assets/tapis-Do3rL1TA.svg",
  "/LaPierreDesMots/assets/TexteColore-D6QdQjpP.js",
  "/LaPierreDesMots/assets/textes-C_yzhrQ3.js",
  "/LaPierreDesMots/assets/textes-DbhmHh6m.js",
  "/LaPierreDesMots/assets/textes-DODdR8f6.js",
  "/LaPierreDesMots/assets/theatre-ombres-sezFftCi.svg",
  "/LaPierreDesMots/assets/ToutesLesPages-5XqJSIV5.js",
  "/LaPierreDesMots/assets/train-DUP2gaNd.svg",
  "/LaPierreDesMots/assets/use-gestes-BZtMVYt6.js",
  "/LaPierreDesMots/assets/use-grilles-B0EYTOvH.js",
  "/LaPierreDesMots/assets/use-pouvoirs-CURr1jjB.js",
  "/LaPierreDesMots/assets/veillee-automne-CS7C5A2G.svg",
  "/LaPierreDesMots/assets/veillee-DjFouPXW.svg",
  "/LaPierreDesMots/assets/veine-20F4Jbxj.svg",
  "/LaPierreDesMots/assets/VisiteDesEcrans-CPEcR4ld.js",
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
  "/LaPierreDesMots/audio/manifeste.json",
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
const EMPREINTES_IMAGES = {"/LaPierreDesMots/assets/a-MVv_-Zyt.webp":"550ff60a83e9","/LaPierreDesMots/assets/abeille-BEX4wjcF.webp":"cb0cd1fdfb07","/LaPierreDesMots/assets/abeille-fleur-rouge-Dy44nfTE.webp":"df3061d44199","/LaPierreDesMots/assets/agneau-DZqwtq1v.webp":"6f57a3a44bc1","/LaPierreDesMots/assets/aide-CT8fvZ95.webp":"5d225a521c13","/LaPierreDesMots/assets/ami-ZWpmRz59.avif":"3f2b433700a6","/LaPierreDesMots/assets/an-C265AQdF.webp":"dfbe346733b0","/LaPierreDesMots/assets/apparition-BNQtmq3q.webp":"2f8231f62185","/LaPierreDesMots/assets/appel-C4SYKruv.avif":"80a668a52e8e","/LaPierreDesMots/assets/appui-basalte-CpP-P0t5.webp":"d009d20f6992","/LaPierreDesMots/assets/appui-feuille-Ceh7vBPY.webp":"2305d15acebb","/LaPierreDesMots/assets/appui-nenuphar-CjfNomxE.webp":"4ed60b4ff128","/LaPierreDesMots/assets/appui-pierre-D0Fwb4R1.webp":"8e5318fb2238","/LaPierreDesMots/assets/arbre-abricots-CcUJ_GX0.webp":"b2d65f42f425","/LaPierreDesMots/assets/arbre-Bou_1DGe.webp":"0ada20bc85ec","/LaPierreDesMots/assets/arbre-CxFiCEU3.avif":"c4cd5e4d1d16","/LaPierreDesMots/assets/arbre-vert-BsCleBnm.avif":"b5298ca6b894","/LaPierreDesMots/assets/arbres-automne-D1zoGSU3.webp":"31c2e2c1d50a","/LaPierreDesMots/assets/assiette-eLKDOKph.webp":"11960edf4855","/LaPierreDesMots/assets/b-Bnm6fQNt.webp":"64789e1ee559","/LaPierreDesMots/assets/bac-arrosee-CWV1x8zK.webp":"6a410c2d6d33","/LaPierreDesMots/assets/bac-bechee-Brl7hRJS.webp":"e8e043363dfa","/LaPierreDesMots/assets/bac-herbe-Bb9wRhQe.webp":"366924629f64","/LaPierreDesMots/assets/bac-seche-BPR8kjNg.webp":"30d1ebc167e9","/LaPierreDesMots/assets/bain-n7AvcC2C.webp":"c79919efcd76","/LaPierreDesMots/assets/balance-fleau-BJ-Z_GBG.webp":"5c0a283e1c87","/LaPierreDesMots/assets/balance-pied-CRehmuGo.webp":"6ff2b3f05dab","/LaPierreDesMots/assets/balance-plateau-CQ0XohIW.webp":"149af817c043","/LaPierreDesMots/assets/balle-CVZSVo9V.webp":"2c27b0b5223e","/LaPierreDesMots/assets/ballon-7DNxe1Hp.webp":"1e1897f41ab2","/LaPierreDesMots/assets/banc-DTgoMvRD.webp":"bfd4ca0c6b90","/LaPierreDesMots/assets/barbe-DKUgyAmk.webp":"b6e47f9c5712","/LaPierreDesMots/assets/bateau-BkJ54KDN.webp":"a0273f8724f0","/LaPierreDesMots/assets/bebe-dragon-DFp_UTa0.webp":"06d71e605a04","/LaPierreDesMots/assets/berge-ADc2vTc4.webp":"663b98d39db9","/LaPierreDesMots/assets/bientot-n1LCZaIH.webp":"ab131d28b4e8","/LaPierreDesMots/assets/bille-CU-UH9n0.avif":"8eee73647c76","/LaPierreDesMots/assets/billet-10-BDrC53ih.webp":"c3db2964aeb4","/LaPierreDesMots/assets/billet-20-BGi_F7SN.webp":"bf7213e49ce3","/LaPierreDesMots/assets/billet-5-Dan-Jb70.webp":"9ddb24609515","/LaPierreDesMots/assets/billet-50-Ds3gpKCA.webp":"f6fb688fa079","/LaPierreDesMots/assets/bocal-lanterne-CkRt1N2m.webp":"40760a793e3d","/LaPierreDesMots/assets/boite-duqcLKRD.webp":"a99c78bfa48a","/LaPierreDesMots/assets/boite-OPHZaNgJ.webp":"1c2759184a7a","/LaPierreDesMots/assets/bol-Cy0ymjDt.webp":"30d29490daf2","/LaPierreDesMots/assets/bol-fini-BJwl_S97.webp":"df7f50bf32e6","/LaPierreDesMots/assets/bol-S2v9HOFp.webp":"b0c7635bb04e","/LaPierreDesMots/assets/boule-CxZumoOd.webp":"51d11e6b8baa","/LaPierreDesMots/assets/boule-laine-BnzNetZG.webp":"fb1f3f31f98f","/LaPierreDesMots/assets/bourdon-B9TxyCdf.webp":"7f5a5e111c23","/LaPierreDesMots/assets/bourse-DUtcK-G2.webp":"900d333978ba","/LaPierreDesMots/assets/braise-attend-uzhoHDfz.webp":"62d26246a98c","/LaPierreDesMots/assets/braise-B4Qzu4dy.webp":"eec97e66c320","/LaPierreDesMots/assets/braise-bravo-SjRsPcA0.webp":"54959bf05ea1","/LaPierreDesMots/assets/braise-BThd3qfs.webp":"b7dc41c74b81","/LaPierreDesMots/assets/braise-cherche-C5qkhXDh.webp":"23a3f7be1c86","/LaPierreDesMots/assets/braise-table-thOPa0XV.webp":"be13b8c89637","/LaPierreDesMots/assets/braise-volcan-TkQZZoxZ.webp":"b9f0fb7e3843","/LaPierreDesMots/assets/brume-coloriage-v3-DLaXiTv9.avif":"1816a270c719","/LaPierreDesMots/assets/brume-DuB9hMM3.avif":"ab5d8cadbff5","/LaPierreDesMots/assets/bulle-8-B8FbU5M8.webp":"4cfb58fbb324","/LaPierreDesMots/assets/bulle-attend-HFsL_vDP.webp":"7166159f4a50","/LaPierreDesMots/assets/bulle-BpL1ZfXg.webp":"c2e5e4a4f14e","/LaPierreDesMots/assets/bulle-bravo-C43xChsm.webp":"a77e7462022f","/LaPierreDesMots/assets/bulle-Cgok79EC.webp":"7de05ad72337","/LaPierreDesMots/assets/bulle-cherche-NQzP1582.webp":"0008257223a0","/LaPierreDesMots/assets/bulle-table-6ByO5Wij.webp":"eab03802690b","/LaPierreDesMots/assets/bus-B_Jwk4HV.webp":"a4deb9c3ebd6","/LaPierreDesMots/assets/cabane-Bii2nDOE.webp":"8cbd3db2ab51","/LaPierreDesMots/assets/cadeau-Dl5Oab_I.webp":"fa05635cc415","/LaPierreDesMots/assets/cadran-CtAof2kv.webp":"21e19e693f61","/LaPierreDesMots/assets/cahier-FRE2jHvp.avif":"d4dd573b53d6","/LaPierreDesMots/assets/caisse-basse-Ban--tfv.webp":"77144c51329e","/LaPierreDesMots/assets/caisse-BCwv_Cnm.webp":"97f3f4908bf4","/LaPierreDesMots/assets/caisse-etiquette-X7xLI0Tk.webp":"3797110ca5b3","/LaPierreDesMots/assets/campement-1qNEm2nu.webp":"89181c3c6415","/LaPierreDesMots/assets/campement-couche-mzXV3KjO.webp":"ded647c216c1","/LaPierreDesMots/assets/campement-debout-Cfsmq0tY.webp":"f2ad026b03e7","/LaPierreDesMots/assets/canard-V30mX7n-.webp":"fd7d4941c839","/LaPierreDesMots/assets/carotte-1-B5KGEgVm.webp":"7cf0310d4019","/LaPierreDesMots/assets/carotte-2-DYEPRB0W.webp":"0cefccb5cf5b","/LaPierreDesMots/assets/carotte-3-DRq-jcEO.webp":"2f9bd0a84535","/LaPierreDesMots/assets/carotte-BTsnMoB0.webp":"3adb66c79d64","/LaPierreDesMots/assets/carotte-C4DSRKqq.webp":"083c0d235e87","/LaPierreDesMots/assets/carotte-carotte-DMDEIVVk.webp":"5a0903c29571","/LaPierreDesMots/assets/carotte-citrouille-D9znWNBx.webp":"3cfe5da34218","/LaPierreDesMots/assets/carotte-salade-JBRL2oDG.webp":"a384f0312e68","/LaPierreDesMots/assets/carotte-tomate-Cl9daJzD.webp":"730c75b02d93","/LaPierreDesMots/assets/cartable-BHpZlkY-.avif":"33cf826b1039","/LaPierreDesMots/assets/cartable-CrIbp1kQ.webp":"bab8c704aefe","/LaPierreDesMots/assets/ch-7yoRENMB.webp":"ccf611320605","/LaPierreDesMots/assets/chambre-dragon-1CidcN7H.webp":"3b9fdaf3d32f","/LaPierreDesMots/assets/chantier-DpNwbjKF.webp":"38b61ae6d7fc","/LaPierreDesMots/assets/chapeau-Br59wvUL.webp":"7fa08b6c7d06","/LaPierreDesMots/assets/charrette-QhK4NZdf.webp":"e87f039f17b1","/LaPierreDesMots/assets/chat-BvaWg-aV.webp":"a9de70978c19","/LaPierreDesMots/assets/chat-gris-table-KTCSf3Zg.webp":"e354b6e92506","/LaPierreDesMots/assets/chateau-CDcem6nJ.webp":"968f48f8ce2f","/LaPierreDesMots/assets/chaudron-CRGbVJz5.webp":"92c460627b61","/LaPierreDesMots/assets/chaudron-DjlipdwQ.webp":"e04e7bc7ef97","/LaPierreDesMots/assets/chaudron-fond-BGKodKwu.png":"e8af9b72da72","/LaPierreDesMots/assets/chaudron-masque-Ci9-EJhn.png":"0b1453aef494","/LaPierreDesMots/assets/chaudron-trait-Dq3NC921.png":"d6934e496854","/LaPierreDesMots/assets/chauve-souris-D2JcKSfu.webp":"cabe47d0a8d6","/LaPierreDesMots/assets/chemin-BIvx0kvH.webp":"1542476834bd","/LaPierreDesMots/assets/cheval-8JszUtYk.webp":"508a0b08b468","/LaPierreDesMots/assets/cheval-BBogWFTp.avif":"08e9791c69c4","/LaPierreDesMots/assets/chevalet-BaAIHs7K.webp":"90abb9352eb5","/LaPierreDesMots/assets/cite-banniere-DBEtGIQb.avif":"285d55eeabc5","/LaPierreDesMots/assets/cite-bibliotheque-s4rAf9eh.avif":"ce26a3c79ec3","/LaPierreDesMots/assets/cite-BLuwOwv_.webp":"ee1e0a294120","/LaPierreDesMots/assets/cite-cartes-Dk72xaXM.avif":"90b1518bf5ee","/LaPierreDesMots/assets/cite-des-histoires-CGbXB7T6.webp":"c22599cdf683","/LaPierreDesMots/assets/cite-des-histoires-Dd7UlEW6.webp":"dcfc38af7c2f","/LaPierreDesMots/assets/cite-edn6NmjV.webp":"28c69cb37871","/LaPierreDesMots/assets/cite-enseigne-ImsQ0nff.avif":"49ddbed59b60","/LaPierreDesMots/assets/cite-pellicule-_oEUz1If.avif":"9cd408dbcb8d","/LaPierreDesMots/assets/cite-ponts-utAfVRLm.avif":"2e7f1b6b8fae","/LaPierreDesMots/assets/cite-rayonnages-CaNaCS6Q.avif":"65623271eb5c","/LaPierreDesMots/assets/cite-theatre-ombres-BRJM9n9_.avif":"fcde70aefca2","/LaPierreDesMots/assets/cite-vitrail-u13Evw3M.avif":"34d5ef7e95bd","/LaPierreDesMots/assets/citron-CWFYsFV6.webp":"7307c669abaa","/LaPierreDesMots/assets/citron-DI0YZEw5.webp":"3e820c4a7567","/LaPierreDesMots/assets/citrouille-1-DCkX6L1E.webp":"9f74489c7c9a","/LaPierreDesMots/assets/citrouille-2-OD-EjMj4.webp":"ec7928957c4c","/LaPierreDesMots/assets/citrouille-3-B5Dc0SyV.webp":"5e1068a16e21","/LaPierreDesMots/assets/citrouille-citrouille-roowktm3.webp":"87e2af904063","/LaPierreDesMots/assets/clairiere-BeFbBf7_.webp":"a7ee1ecccb30","/LaPierreDesMots/assets/clairiere-CM69bVyS.webp":"603eb67d99e6","/LaPierreDesMots/assets/clairiere-collier-Dc70C0HQ.avif":"cc0c50efdbde","/LaPierreDesMots/assets/clairiere-DCCV4vdb.webp":"598db5be8e94","/LaPierreDesMots/assets/clairiere-Doan__5a.webp":"dd8859bbfc62","/LaPierreDesMots/assets/clairiere-guirlande-DzAoxgPR.avif":"7431eba15cf7","/LaPierreDesMots/assets/clairiere-lianes-BWmAVtEW.avif":"70866289f96d","/LaPierreDesMots/assets/clairiere-luciole-BfieGSDG.avif":"8228b0ec5ebd","/LaPierreDesMots/assets/clairiere-lucioles-DnTlsZqG.avif":"5ddf32b97fad","/LaPierreDesMots/assets/clairiere-paniers-B4yIVZ0I.avif":"4e6b6ca678c4","/LaPierreDesMots/assets/clairiere-veillee-BlHaOuM8.avif":"d1169edcabc1","/LaPierreDesMots/assets/cle-rouge-BQ8eEKf3.webp":"52d96cc48b44","/LaPierreDesMots/assets/coccinelle-BfCM9ZWp.webp":"0b5907be4239","/LaPierreDesMots/assets/cochon-BhM_54x4.avif":"24681ef39086","/LaPierreDesMots/assets/cochon-CPMhuUr6.webp":"bae55fd47b77","/LaPierreDesMots/assets/coffre-dedans-NOsvSoEQ.webp":"80523dce3496","/LaPierreDesMots/assets/coffre-ouvert-v1-De2taQ7j.webp":"f18e2454b44e","/LaPierreDesMots/assets/coin-couche-D1VS5bPy.webp":"8221262d347a","/LaPierreDesMots/assets/coin-debout-06lXSZk1.webp":"24a6f4f433ba","/LaPierreDesMots/assets/colline-brume-DUdB9Lg5.webp":"c76562263a3c","/LaPierreDesMots/assets/coquillage-B5Gsbdgw.webp":"51d77c67a68f","/LaPierreDesMots/assets/coquillage-ouvert-Lug1sD42.webp":"df3ec5b2350a","/LaPierreDesMots/assets/cour-DSCFZLPS.avif":"3bc941a39007","/LaPierreDesMots/assets/craie-0GNVABFn.webp":"bd15769a0aef","/LaPierreDesMots/assets/cuillere-DAYvr4ec.webp":"2cba2476a8c3","/LaPierreDesMots/assets/d-e-F9zPAm.webp":"6fa6522e4938","/LaPierreDesMots/assets/dalle-Dj8cLEWe.webp":"90fee8cd4de0","/LaPierreDesMots/assets/dame-hiver-CEYrWUw4.webp":"94081589b9f8","/LaPierreDesMots/assets/danse-svNpJhZF.webp":"af365918ee63","/LaPierreDesMots/assets/dauphin-CS1SmxUO.avif":"6c3cefc29c24","/LaPierreDesMots/assets/decor-debout-DO1_egzS.webp":"5f1d4b70c7eb","/LaPierreDesMots/assets/dessin-dragon-DxjB6yaW.webp":"a69361ffc5ba","/LaPierreDesMots/assets/domino-CRULAwH0.webp":"72f3ea0d5bbd","/LaPierreDesMots/assets/dos-Q80tGhgQ.webp":"904621481d22","/LaPierreDesMots/assets/dragon-nage-BqER0JQM.webp":"2caf6aaf1ad9","/LaPierreDesMots/assets/drapeau-DyYZyZg2.webp":"8ec245eedeba","/LaPierreDesMots/assets/e-Ddh_-0OM.webp":"063141828e61","/LaPierreDesMots/assets/eau-B2nvDfZi.webp":"3cf2e9aac97c","/LaPierreDesMots/assets/eau-CD6QXOGA.webp":"b4021834313e","/LaPierreDesMots/assets/echo-uHILz7xx.webp":"ecf96be7404d","/LaPierreDesMots/assets/ecole-BmJ4fIBQ.webp":"0b9194f2678f","/LaPierreDesMots/assets/ecole-CBTkiI_8.avif":"bd94e102257f","/LaPierreDesMots/assets/ecole-CSOx9k8X.avif":"ca6a931f183d","/LaPierreDesMots/assets/enfant-ballon-rouge-CZClaaL7.webp":"d2019ca2cbaa","/LaPierreDesMots/assets/enfants-B6yIK4Tv.avif":"022c442463ad","/LaPierreDesMots/assets/ent-DMEL51gv.webp":"f11c26c83838","/LaPierreDesMots/assets/er-3l50oSbw.webp":"2e7b318115e6","/LaPierreDesMots/assets/escargot-C3Zlf4Rv.webp":"79caffc8e977","/LaPierreDesMots/assets/escargot-lent-BQxEQBUx.webp":"a8771fa9199d","/LaPierreDesMots/assets/etagere-Cdk-j4gN.webp":"4e8088965089","/LaPierreDesMots/assets/etoiles-BuoiSE-6.webp":"ee4deff132a9","/LaPierreDesMots/assets/etoiles-CL7-hNk6.webp":"7bfcd7a50308","/LaPierreDesMots/assets/etoiles-qCSk6RST.avif":"7a276b88be2e","/LaPierreDesMots/assets/ez-zVcExzBz.webp":"c6ec42acd33f","/LaPierreDesMots/assets/famille-DfWQXQ0B.avif":"b98c51a31449","/LaPierreDesMots/assets/fanion-clairiere-BewHo1FH.webp":"b80076293434","/LaPierreDesMots/assets/feu-CZAkyBW4.webp":"d15e268d28a3","/LaPierreDesMots/assets/feu-rouge-xC4ZMoRI.webp":"01a064d74812","/LaPierreDesMots/assets/feu-Zgg2xbn5.webp":"cb75f0ba1f5f","/LaPierreDesMots/assets/feuille-DuhhWBxJ.avif":"20e6c2cced7b","/LaPierreDesMots/assets/feuille-foret-BiYVZazz.webp":"313ed64537bf","/LaPierreDesMots/assets/feuille-N3w39S5U.avif":"715abee370da","/LaPierreDesMots/assets/fille-MnRkkcT1.avif":"37f12dc5f99b","/LaPierreDesMots/assets/filou-8-C34TIxBy.webp":"082829b70ab6","/LaPierreDesMots/assets/filou-attend-BvrmEGWd.webp":"f9e940bccceb","/LaPierreDesMots/assets/filou-BFHZKPPQ.webp":"88f6a940be3d","/LaPierreDesMots/assets/filou-BfWz0YJx.webp":"177b42d90dd9","/LaPierreDesMots/assets/filou-bravo-FjrAIOeD.webp":"fae6a6b5d98c","/LaPierreDesMots/assets/filou-C8i2U0Kx.webp":"56a1f0fd9e13","/LaPierreDesMots/assets/filou-cherche-DGZGNoSE.webp":"7848f60dab8c","/LaPierreDesMots/assets/filou-lunettes-BwhOwbop.webp":"fe415b70375f","/LaPierreDesMots/assets/filou-table-CL0kqk_s.webp":"cf1f96b63e93","/LaPierreDesMots/assets/fiole-Dy4YArK4.webp":"8d3d9375e5fd","/LaPierreDesMots/assets/fleur-DW8BFlVI.avif":"5cd1cc0785f2","/LaPierreDesMots/assets/flocon-D_9hldQH.webp":"c035f9de0318","/LaPierreDesMots/assets/foret-bestiaire-5DNNSg4Y.avif":"1c519dc85d18","/LaPierreDesMots/assets/foret-buee-Bnv0vX5w.avif":"f3cb5292902e","/LaPierreDesMots/assets/foret-Cm3_kHCo.webp":"61e5ca7cf87a","/LaPierreDesMots/assets/foret-D9wGXNM9.webp":"c54c019edbdc","/LaPierreDesMots/assets/foret-feuilles-B8Px_yHv.avif":"005efdb981b4","/LaPierreDesMots/assets/foret-message-z1ouV0I3.avif":"baf2469c9776","/LaPierreDesMots/assets/foret-muette-Dw_QXwdV.webp":"d1cc193d7a68","/LaPierreDesMots/assets/foret-muette-mOrkRsAN.webp":"aae72da091e7","/LaPierreDesMots/assets/foret-pas-japonais-DKUmGWiY.avif":"eb06c6fd84de","/LaPierreDesMots/assets/foret-souche-CNy-1hql.avif":"64079f0ef243","/LaPierreDesMots/assets/foret-veillee-automne-CUNkURXy.avif":"3e14d5e26051","/LaPierreDesMots/assets/forge-BlQJzkVn.avif":"4f4612e45f16","/LaPierreDesMots/assets/forge-coloriage-v3-CXSiLROy.avif":"1b72f60f318a","/LaPierreDesMots/assets/formes-DzcWtPcR.webp":"0ec5bd729877","/LaPierreDesMots/assets/fourmis-tarte-DfqDtyBh.webp":"f544504f5cc1","/LaPierreDesMots/assets/fresque-coloriage-v3-DAZL4yYP.avif":"7c96ee7342b4","/LaPierreDesMots/assets/fresque-murale-DAJFnzCw.avif":"0b58853f79c2","/LaPierreDesMots/assets/frise-1-CEsFmatM.webp":"6621c7e832a7","/LaPierreDesMots/assets/frise-2-BM3dhV9l.webp":"a7c98675162c","/LaPierreDesMots/assets/fruit-orange-BXd9v0fc.webp":"598f2110a23b","/LaPierreDesMots/assets/fruit-poire-BbaGj1qZ.webp":"9ce1107cd5e0","/LaPierreDesMots/assets/fruit-pomme-CIexFXU3.webp":"c816e53fca2b","/LaPierreDesMots/assets/fruit-prune-DUOuX6J4.webp":"bf119ab480fa","/LaPierreDesMots/assets/galeries-BkLr0n8f.webp":"a666505ef481","/LaPierreDesMots/assets/galeries-cristal-C2rk7bqz.avif":"e9cba52d9022","/LaPierreDesMots/assets/galeries-DBQ8p6a6.webp":"15285e96f66b","/LaPierreDesMots/assets/galeries-DZS1bovm.webp":"5d216aa679b3","/LaPierreDesMots/assets/galeries-echo-conte-ClQW-PQU.avif":"4839ab2d7178","/LaPierreDesMots/assets/galeries-echos-Bdf6LJTF.avif":"a85af74f7797","/LaPierreDesMots/assets/galeries-frise-7H2du2aN.avif":"e030d5df6a6f","/LaPierreDesMots/assets/galeries-grottes-CboQB7_c.avif":"f210be8d66e4","/LaPierreDesMots/assets/galeries-passage-BcvUwTIy.avif":"86475a46960d","/LaPierreDesMots/assets/galeries-pierre-UsB7Xt2Z.avif":"232263a4bae7","/LaPierreDesMots/assets/galeries-stalagmites-DPmDDLsN.avif":"8b3b59bfa969","/LaPierreDesMots/assets/galeries-tracer-cristal-CMyEO64J.avif":"75993fc4f37c","/LaPierreDesMots/assets/galeries-tracer-paroi-BifJ7jB7.avif":"ef81bbee1078","/LaPierreDesMots/assets/galeries-veine-BIMRiqof.avif":"b58592830111","/LaPierreDesMots/assets/gants-DvZOzu4n.webp":"de6143a94b4d","/LaPierreDesMots/assets/gare-wMr1xvka.webp":"9e14a869938b","/LaPierreDesMots/assets/gateau-fete-BHTTkvxo.webp":"9037d7482c17","/LaPierreDesMots/assets/geode-Bj0HErsq.webp":"5aaa0c57aa66","/LaPierreDesMots/assets/geode-galeries-DX7Yy6DI.webp":"664e6aa68836","/LaPierreDesMots/assets/geode-ouverte-fz0wc4P1.webp":"a05b09c77ae6","/LaPierreDesMots/assets/glace-vanille-BalDVy0P.webp":"4f1e3e4c0f81","/LaPierreDesMots/assets/gn-RSRZ_uor.webp":"f8bd286aeba5","/LaPierreDesMots/assets/gobi-BzmdApyj.webp":"37e7249117e7","/LaPierreDesMots/assets/gobi-coq-DdVM2__C.webp":"35409df7c170","/LaPierreDesMots/assets/gobi-joie-B_Wkzcx2.webp":"b93c26357e54","/LaPierreDesMots/assets/goutte-B6J1e4oY.webp":"be54daac3b12","/LaPierreDesMots/assets/goutte-DWSi-mZy.webp":"fa44697b6733","/LaPierreDesMots/assets/graine-BgpNq6v2.webp":"90382241db52","/LaPierreDesMots/assets/grand-dragon-Dv07Ss6i.webp":"aa5bf8e00ac0","/LaPierreDesMots/assets/grande-surprise-psr9sBjZ.webp":"6048ec729eee","/LaPierreDesMots/assets/grenouille-Cr8jmEV0.avif":"542ce84eea36","/LaPierreDesMots/assets/grenouille-DoocMKdb.webp":"0a689b9052f3","/LaPierreDesMots/assets/grisaille-DqK2qfGj.avif":"c7b6a22120ca","/LaPierreDesMots/assets/gros-gant-DoLfE-iu.webp":"4825d7da880f","/LaPierreDesMots/assets/habitants-lc5JSFiX.avif":"cfd9757c0ae5","/LaPierreDesMots/assets/haie-hNbARp32.webp":"0b00b8d7175c","/LaPierreDesMots/assets/herbe-B2jrlJZ0.webp":"0aabe88df719","/LaPierreDesMots/assets/hesitation-DurgfMjU.webp":"90f5ccd7bfc4","/LaPierreDesMots/assets/hibou-B6szR9ME.avif":"968645c1a26e","/LaPierreDesMots/assets/hibou-gris-_zJ15_KH.webp":"3f11f481e0ca","/LaPierreDesMots/assets/hibou-gris-BZq1hIRn.avif":"5724f6131947","/LaPierreDesMots/assets/hibou-XM-9wSYP.webp":"70d309adfbb2","/LaPierreDesMots/assets/histoire-BZ-838In.webp":"d25012b547b5","/LaPierreDesMots/assets/histoires-DEhkjznj.webp":"869bb1a08f7d","/LaPierreDesMots/assets/horloge-BGyHniYm.webp":"18467f85446d","/LaPierreDesMots/assets/i-C8L-UiCO.webp":"b5736593dc60","/LaPierreDesMots/assets/ile-tortue-1-BKL4a0Gs.webp":"2b413012581e","/LaPierreDesMots/assets/ile-tortue-2-BLVx48xf.webp":"210dae23263a","/LaPierreDesMots/assets/ill-BCAGQxX1.webp":"a0d64c5ba02c","/LaPierreDesMots/assets/in-Bz4EIOzZ.webp":"7e85855f1f94","/LaPierreDesMots/assets/jardin-ahjHIp95.webp":"cb8b663519af","/LaPierreDesMots/assets/jardin-C9dLPm1w.avif":"02b163e95148","/LaPierreDesMots/assets/jardin-campement-BtmGOUYK.webp":"b75af25dc3ee","/LaPierreDesMots/assets/joie-B4XLsCIs.webp":"479f757d268f","/LaPierreDesMots/assets/joueurs-B-jS8KoH.webp":"cbacaaf6ec36","/LaPierreDesMots/assets/jupe-C6Vg9bdI.webp":"68cf7f4f2eaa","/LaPierreDesMots/assets/lac-noir-H83EpZNf.webp":"8b94bd8e0090","/LaPierreDesMots/assets/lait-carotte-DICHqAn1.webp":"4a9c723a501b","/LaPierreDesMots/assets/lait-citrouille-CW-W5bfG.webp":"34990985bff0","/LaPierreDesMots/assets/lait-GBLKcVPK.webp":"00461d32d00d","/LaPierreDesMots/assets/lait-lait-BhyN4JIq.webp":"343bc303f5e8","/LaPierreDesMots/assets/lait-radis-DK8CtakB.webp":"c0a0e0a7accc","/LaPierreDesMots/assets/lait-salade-CZIoWzDm.webp":"4870190ef35d","/LaPierreDesMots/assets/lait-tomate-Dl4NSkHQ.webp":"8a23fefa39c7","/LaPierreDesMots/assets/lampe-bateau-DfPgGe7o.webp":"3394ea282e70","/LaPierreDesMots/assets/lapin-8GGqp80C.avif":"883fb65fd033","/LaPierreDesMots/assets/lapin-BIdNN2FO.webp":"c06d2d2b1be3","/LaPierreDesMots/assets/lapin-fanions-wOcErR6y.webp":"f66e572e6e3d","/LaPierreDesMots/assets/lapin-YhQIHMpl.webp":"bf444fa9fea4","/LaPierreDesMots/assets/lavabo-CQze59bS.webp":"ec939a3eed6e","/LaPierreDesMots/assets/livre-bleu-BuJFoMcP.webp":"a8c6c5d7dbac","/LaPierreDesMots/assets/livre-cite-Cs_bBvx0.webp":"fbcee3f8d8ce","/LaPierreDesMots/assets/livre-DxWG-Ds4.avif":"98805ea247f8","/LaPierreDesMots/assets/livre-jaune-DPdKUuHr.webp":"46f202544131","/LaPierreDesMots/assets/livre-mYo4ryKb.webp":"758ed14b38b9","/LaPierreDesMots/assets/livre-recettes-DEjEwsAi.webp":"4c2732ef72d6","/LaPierreDesMots/assets/livre-rouge-DzhE2NkY.webp":"ed5ab9807a0b","/LaPierreDesMots/assets/livre-vert-Dl5BO62M.webp":"a9d4dd55e2ed","/LaPierreDesMots/assets/locomotive-YIs5JCY3.webp":"03e2ce74ce95","/LaPierreDesMots/assets/loup-chapeau-C0-Y_e_E.webp":"d5bc6dcbae9f","/LaPierreDesMots/assets/loup-peur-DtVsS6Gq.webp":"8b0857873b60","/LaPierreDesMots/assets/loup-souffle-BTeBNRjZ.webp":"2deae1f13286","/LaPierreDesMots/assets/loupe-hu1MXEWF.webp":"a639a781a421","/LaPierreDesMots/assets/luciole-jaune-BAXcXYSb.webp":"f95d6762ed61","/LaPierreDesMots/assets/lune-CCnh69ci.webp":"6440c0ec1fd3","/LaPierreDesMots/assets/main-D-t1ZWeK.avif":"caf443c02060","/LaPierreDesMots/assets/maison-bleue-DTj4NtSe.webp":"7ec8f973c06d","/LaPierreDesMots/assets/maison-filou-BYeVjQgf.webp":"4ae82aff615f","/LaPierreDesMots/assets/maison-grise-CsTi3BAE.webp":"4d3d043e5a60","/LaPierreDesMots/assets/maison-jaune-BcEa94LQ.webp":"c7faf6e70541","/LaPierreDesMots/assets/maison-orange-Ce7b0UrR.webp":"fd83d2898301","/LaPierreDesMots/assets/maison-rose-vHcYqEwN.webp":"8ebaa15fe40e","/LaPierreDesMots/assets/maison-rouge-DZWMANug.webp":"3783b7b569f7","/LaPierreDesMots/assets/maison-verte-84UN3AZY.webp":"e33d9edbb1e0","/LaPierreDesMots/assets/maison-violette-CNpaGP1I.webp":"5028f1a2886f","/LaPierreDesMots/assets/maitresse-CO7m_HUa.avif":"e65c9ce02cd7","/LaPierreDesMots/assets/marais-CFwBJzgy.webp":"24c25239f552","/LaPierreDesMots/assets/marais-coquillages-8rmftg8i.avif":"c3f22f01c0dd","/LaPierreDesMots/assets/marais-DBuoFNDn.webp":"fbddca2ce0d6","/LaPierreDesMots/assets/marais-grenouilles-DE9MIAJU.avif":"50c57500b624","/LaPierreDesMots/assets/marais-jumeau-BFiF0VrZ.webp":"40f03f02802e","/LaPierreDesMots/assets/marais-jumeau-DlKf_TQy.webp":"4401de3025a0","/LaPierreDesMots/assets/marais-nenuphars-bcioQwUd.avif":"6c99e06b7da0","/LaPierreDesMots/assets/marais-orage-DSRg5KQU.avif":"773ffb70c175","/LaPierreDesMots/assets/marais-poissons-2QDJuzIT.avif":"b4c5f878bfd5","/LaPierreDesMots/assets/marais-ponton-B0a-XLjY.avif":"ddd56e9fab63","/LaPierreDesMots/assets/marais-roseaux-rZhKsWDQ.avif":"51ccbfcf869d","/LaPierreDesMots/assets/marche-C4rCXckY.webp":"90199631e7fe","/LaPierreDesMots/assets/marguerite-1-C3OLXPy1.webp":"68e25d847f18","/LaPierreDesMots/assets/marguerite-2-ugNYax0R.webp":"e114fbd9feac","/LaPierreDesMots/assets/marguerite-3-Bo0n105D.webp":"a345616a0918","/LaPierreDesMots/assets/marmite-couche-pVk1td3S.webp":"a320226de2a1","/LaPierreDesMots/assets/marmite-debout-B0sv97CO.webp":"a3928de446da","/LaPierreDesMots/assets/marteau-bois-B12SZ1rR.webp":"10108c44b2f6","/LaPierreDesMots/assets/matin-C2MVy_1-.avif":"45758d5cc808","/LaPierreDesMots/assets/matin-gris-yjdIWu9M.avif":"c2609c151213","/LaPierreDesMots/assets/mer-matin-s50EtKdu.webp":"b075f2bfd783","/LaPierreDesMots/assets/miel-B1U96rjM.webp":"d6e1e9240032","/LaPierreDesMots/assets/miel-carotte-lU4e71WJ.webp":"e5a83789c6db","/LaPierreDesMots/assets/miel-citrouille-CSz6M6NQ.webp":"30683ab300fc","/LaPierreDesMots/assets/miel-lait-BmfmFbh4.webp":"c8b07d9d7645","/LaPierreDesMots/assets/miel-miel-2av64sAG.webp":"788a67f5cf5a","/LaPierreDesMots/assets/miel-radis-Cem7mxpO.webp":"3743abc622a7","/LaPierreDesMots/assets/miel-salade-CjbD0Luw.webp":"7a7883bb00cb","/LaPierreDesMots/assets/miel-tomate-BXZn-Qs5.webp":"a1688b68a6de","/LaPierreDesMots/assets/monde-couleurs-DfbiVOAA.webp":"c6eb35136d94","/LaPierreDesMots/assets/montgolfiere-OKHkVZ8Y.webp":"f270a95a1ef7","/LaPierreDesMots/assets/mot-arbre-CufrZahK.webp":"f3702b10e641","/LaPierreDesMots/assets/mot-cahier-Ch4ubphZ.webp":"66577a4193d9","/LaPierreDesMots/assets/mot-dauphin-CQmrnJN7.webp":"c919539b64d9","/LaPierreDesMots/assets/mot-feuille-BN-soXXJ.webp":"684a181299da","/LaPierreDesMots/assets/mot-fleur-BahyMJbK.webp":"23804fcd8fc7","/LaPierreDesMots/assets/mot-main-5YCa3cwb.webp":"1d354e7cb729","/LaPierreDesMots/assets/mot-olive-B98L1WhO.webp":"c96f04f59c53","/LaPierreDesMots/assets/mot-phare-XGiGWulh.webp":"e6acfdaa1e3f","/LaPierreDesMots/assets/mot-pot-PPWALqaX.webp":"123cb72c953d","/LaPierreDesMots/assets/mot-quille-yVLGaZ69.webp":"41d4c47169e9","/LaPierreDesMots/assets/mot-raisin-DvHMQqbJ.webp":"d7982a603a7c","/LaPierreDesMots/assets/moto-C5ijzU-R.webp":"f1f7bd256696","/LaPierreDesMots/assets/moulin-CYGTb2ia.webp":"0dd64e167d91","/LaPierreDesMots/assets/moulin-DsjPxG6H.webp":"102cd2e1f184","/LaPierreDesMots/assets/moustique-DnWjrs-b.webp":"10f032a0f2ce","/LaPierreDesMots/assets/mouton-CY_DGpUM.webp":"0817ae589b1c","/LaPierreDesMots/assets/mur-BMVfK6UT.webp":"d511891efb69","/LaPierreDesMots/assets/mur-ouvert-obGUxoJ9.webp":"f6f71ba3691a","/LaPierreDesMots/assets/musique-CIqH_dGP.avif":"af2836608abd","/LaPierreDesMots/assets/nenu-attend-DMqC_6en.webp":"a1d276a5202e","/LaPierreDesMots/assets/nenu-BH_g3IIM.webp":"a8bfbd3fe7f4","/LaPierreDesMots/assets/nenu-bravo-XlJk4QFd.webp":"30da48daed04","/LaPierreDesMots/assets/nenu-BV0igP42.webp":"7cb841b24a2b","/LaPierreDesMots/assets/nenu-cherche-DonZL9Pm.webp":"4a915a8a0e43","/LaPierreDesMots/assets/nenu-table-2H4zKyzI.webp":"ec8f09ffa305","/LaPierreDesMots/assets/nenuphar-marais-BgkbVIQh.webp":"1f6983f67189","/LaPierreDesMots/assets/nid-feuilles-B4M1JlwQ.webp":"64b7b2a6eb52","/LaPierreDesMots/assets/noix-champignons-Db07LkY4.webp":"e19c7ddc04d8","/LaPierreDesMots/assets/noix-D2tDyXcS.webp":"d294f13a8cd3","/LaPierreDesMots/assets/noms-P6NmectV.avif":"aee7596839dd","/LaPierreDesMots/assets/nuage-CXRVeNeD.webp":"8f66452f8f1b","/LaPierreDesMots/assets/o-CzR1e5-5.webp":"e3ebe6f39925","/LaPierreDesMots/assets/objet-bille-CjKITk-J.webp":"b0bfe8637f13","/LaPierreDesMots/assets/objet-carotte-C_MzS2dx.webp":"e2817377914d","/LaPierreDesMots/assets/objet-carotte-wuenKTBy.webp":"fbd9c7637557","/LaPierreDesMots/assets/objet-cartable-CJU2mxWO.webp":"69662900af13","/LaPierreDesMots/assets/objet-citron-DmIIcE95.webp":"bac91776a20c","/LaPierreDesMots/assets/objet-citrouille-CHJsqcyA.webp":"4ee422b36f70","/LaPierreDesMots/assets/objet-marguerite-1Xy7FHKZ.webp":"7c64164eab60","/LaPierreDesMots/assets/objet-pain-IWyj4Rks.webp":"99dd3c62dea5","/LaPierreDesMots/assets/objet-pomme-panier-Jl8a45vW.webp":"1181891f8dc7","/LaPierreDesMots/assets/objet-quille-Ba8foD7O.webp":"3ec936f5fe3b","/LaPierreDesMots/assets/objet-radis-BtOumu1m.webp":"00d9d1602a23","/LaPierreDesMots/assets/objet-raisin-CucPOk_9.webp":"12699327014a","/LaPierreDesMots/assets/objet-salade-BTifCPjI.webp":"f03f4ad1d00a","/LaPierreDesMots/assets/objet-salade-CStVP7hG.webp":"98857c37a72c","/LaPierreDesMots/assets/objet-tomate-BZcSYryw.webp":"e7ab8bcc9413","/LaPierreDesMots/assets/objet-tomate-C9VxRxAA.webp":"cd7cb6a3bef6","/LaPierreDesMots/assets/objet-tournesol-Bly7XFSB.webp":"21034440a919","/LaPierreDesMots/assets/objet-tulipe-DDlSI1j8.webp":"47c0ed14984f","/LaPierreDesMots/assets/oeuf-Biz7s1ow.webp":"da213cb43c18","/LaPierreDesMots/assets/oeuf-carotte-D9vX6oCt.webp":"a1350e4f7fe8","/LaPierreDesMots/assets/oeuf-citrouille-QwG3v0aQ.webp":"2798dd63c0c7","/LaPierreDesMots/assets/oeuf-lait-EKWd0DNh.webp":"5f68fb792a38","/LaPierreDesMots/assets/oeuf-lumiere-DXS_o-b_.webp":"9107b0e3bca1","/LaPierreDesMots/assets/oeuf-miel-BYHSjpwt.webp":"a36524346490","/LaPierreDesMots/assets/oeuf-oeuf-D9vJ6hIK.webp":"2813467629a9","/LaPierreDesMots/assets/oeuf-radis-DcRvGefd.webp":"336dbebbb3a9","/LaPierreDesMots/assets/oeuf-salade-DbmW_C_E.webp":"5a7ef1d8ce4f","/LaPierreDesMots/assets/oeuf-tomate-BBQIXLgj.webp":"64e671b6b172","/LaPierreDesMots/assets/oi-kER6EpFH.webp":"db47199c694b","/LaPierreDesMots/assets/oiseau-Bz88OEBs.webp":"65418db8c13d","/LaPierreDesMots/assets/oiseau-Dx9v0-no.avif":"49ba0fdfa8c4","/LaPierreDesMots/assets/oiseaux-HW5Msl-t.avif":"9f6b79c85568","/LaPierreDesMots/assets/olive-8F891d7z.webp":"7772fbdc9f97","/LaPierreDesMots/assets/on-pZwE1syq.webp":"923695bdc0da","/LaPierreDesMots/assets/oncle-manteau-B8Zq_RLQ.webp":"d69537e29759","/LaPierreDesMots/assets/orage-NjGRROsj.webp":"398d93f7c53c","/LaPierreDesMots/assets/ou-VZyRu2ot.webp":"e59e3b135499","/LaPierreDesMots/assets/ours-AHDJFSlc.webp":"54f06fc0e08c","/LaPierreDesMots/assets/ours-arbre-CCpIYJFq.webp":"f7edc9922b05","/LaPierreDesMots/assets/ours-BVQPpcz-.webp":"a4420943b977","/LaPierreDesMots/assets/ours-DMfvapIl.avif":"06314d8cfc86","/LaPierreDesMots/assets/ours-hiver-D4YOqm9o.webp":"d4a14f05e5d1","/LaPierreDesMots/assets/outil-arroser-S1M3OWtF.webp":"e74f1d8197dc","/LaPierreDesMots/assets/outil-becher-B_RVJjNj.webp":"659445f12978","/LaPierreDesMots/assets/outil-planter-CwQFWQ5A.webp":"a69e3221b204","/LaPierreDesMots/assets/outil-recolter-BsIlSj1i.webp":"df02246dc64d","/LaPierreDesMots/assets/p-QUrfxtGx.webp":"6cd5c0798313","/LaPierreDesMots/assets/paille-D4N14CKs.webp":"e351ada9c287","/LaPierreDesMots/assets/pain-5TwL1t7F.webp":"027b44701198","/LaPierreDesMots/assets/pain-DKF1M5vk.avif":"5acfe2810c97","/LaPierreDesMots/assets/pancarte-DpcCoNvK.webp":"02d63dddadd2","/LaPierreDesMots/assets/papier-msbUojhM.webp":"68ed082959f2","/LaPierreDesMots/assets/papillon-Beonzb4K.webp":"f60f206b6d90","/LaPierreDesMots/assets/papillon-BLHA6Yg_.webp":"faf82d2d0608","/LaPierreDesMots/assets/papillon-BmXSQ_tR.webp":"9fd51bfaa163","/LaPierreDesMots/assets/parapluie-CS3BMGbO.webp":"38b030976a5f","/LaPierreDesMots/assets/peche-bleu-DZBkKhim.webp":"7297db98eaba","/LaPierreDesMots/assets/peche-orange-BDogdm4p.webp":"c6df77ce9f3a","/LaPierreDesMots/assets/peche-rose-Dg_nuo5e.webp":"1a80888c8aa9","/LaPierreDesMots/assets/peche-vert-Bw82D8-K.webp":"0ea2fe4e225b","/LaPierreDesMots/assets/pelote-BBY5fSPC.webp":"48331f4b7204","/LaPierreDesMots/assets/petit-caillou--EcP1XTl.webp":"3a1f26acbc13","/LaPierreDesMots/assets/ph-PBCJIcEO.webp":"1e673ede399e","/LaPierreDesMots/assets/phare-p6um3Oif.avif":"8e257f199552","/LaPierreDesMots/assets/pic-C0STnt6b.webp":"3ca1a00a2cf5","/LaPierreDesMots/assets/piece-centimes-DnmV6vsv.webp":"5a0e9c88758a","/LaPierreDesMots/assets/piece-deux--xv1IiH-.webp":"248a59ab43dd","/LaPierreDesMots/assets/piece-un-DBbZSzF6.webp":"353a7e4bdc76","/LaPierreDesMots/assets/pied-D1S3olvL.webp":"7012c419d568","/LaPierreDesMots/assets/pierre-brisee-DCYIk9B6.webp":"e408e2acbb53","/LaPierreDesMots/assets/pierre-CjonYxw2.avif":"0816f9cce416","/LaPierreDesMots/assets/pierre-claire-D8tlonVx.webp":"83c1b35a6423","/LaPierreDesMots/assets/pierre-deux-trous-QOT6fzpC.webp":"bbde59706156","/LaPierreDesMots/assets/pierre-grise-DoRG_GzO.webp":"72dce6bda9bc","/LaPierreDesMots/assets/planche-0-DdlEor.webp":"db345b02ca76","/LaPierreDesMots/assets/planche-clous-BRRXTarG.webp":"3220d43c3d22","/LaPierreDesMots/assets/plouf-DQqXuog4.webp":"b74aaf6da305","/LaPierreDesMots/assets/plume-8-v2-C4Hz39jJ.webp":"2a3f062db0aa","/LaPierreDesMots/assets/plume-attend-DrLuapM6.webp":"62de02e6948f","/LaPierreDesMots/assets/plume-bravo-B7f1f50e.webp":"8908d5d748c9","/LaPierreDesMots/assets/plume-cherche-CEpPeiuA.webp":"9e71287a4ecf","/LaPierreDesMots/assets/plume-IAQJL75E.webp":"7e0721e128c6","/LaPierreDesMots/assets/plume-STKGVujz.webp":"b3cdaac9f5f6","/LaPierreDesMots/assets/plume-table-BKUHVAuB.webp":"9ed2979a49b0","/LaPierreDesMots/assets/poids-DXZOTTE3.webp":"3c412b833399","/LaPierreDesMots/assets/poisson-orange-DVp2pP49.webp":"4942a6f1b13c","/LaPierreDesMots/assets/pomme-panier-Duq_50L-.webp":"5dab2e60a20a","/LaPierreDesMots/assets/pont-CbMz27Tw.webp":"7f7ecc9be879","/LaPierreDesMots/assets/ponts-des-rives-v1-CKOekF0J.avif":"5173ce59ee0c","/LaPierreDesMots/assets/porte-fermee-DRaD4Rmj.webp":"379b249e0e88","/LaPierreDesMots/assets/porte-ours-neige-B1Tk2w9v.webp":"f3eb0b283484","/LaPierreDesMots/assets/porte-ours-wbNo2Ujr.webp":"f05983bae67f","/LaPierreDesMots/assets/porte-ouverte-Dq_4gis9.webp":"1dfa3e172c1f","/LaPierreDesMots/assets/porte-zwlxFp_Q.webp":"48588e7ddced","/LaPierreDesMots/assets/pot-BWY_0-9U.webp":"b6a515de38d3","/LaPierreDesMots/assets/pot-fzYvTp6j.webp":"027b2a190a6f","/LaPierreDesMots/assets/pot-miel-CyqgRxET.webp":"6c03011c0210","/LaPierreDesMots/assets/pot-poivre-DayY0aNV.webp":"27697cdaeb51","/LaPierreDesMots/assets/poulailler-DY3AB1h6.webp":"ffed4cf4c5ed","/LaPierreDesMots/assets/poule-ballon-BJKHRATq.webp":"16625bea7e86","/LaPierreDesMots/assets/poule-CAV6WtoZ.webp":"8fb0abefbfbf","/LaPierreDesMots/assets/poule-couve-W1ItY1EC.webp":"2926e9cc97da","/LaPierreDesMots/assets/poule-m7MqsqNm.webp":"ab268116b91e","/LaPierreDesMots/assets/poussin-1-BeZj-HEO.webp":"4ef5b7b75462","/LaPierreDesMots/assets/poussin-2-BXRNmeoz.webp":"0e47e8767765","/LaPierreDesMots/assets/poussin-3-DoWG3D-s.webp":"eb68cc685aec","/LaPierreDesMots/assets/poussin-4-DlOMWkud.webp":"48f793d2a9a6","/LaPierreDesMots/assets/poussin-5-BbwxUGfs.webp":"205029dc2b91","/LaPierreDesMots/assets/poussin-6-DulU5un9.webp":"ee8b63e6e980","/LaPierreDesMots/assets/prise-etoile-HdtmStXO.webp":"624ee673a5be","/LaPierreDesMots/assets/prise-luciole-CdfQZLIu.webp":"3cfc6dcbf2ff","/LaPierreDesMots/assets/prune-bol-Cdg8VIyS.webp":"de12f858def1","/LaPierreDesMots/assets/q-DyPfpcYu.webp":"fb91d4cb6020","/LaPierreDesMots/assets/queue-vC42Cbtv.avif":"282709118c20","/LaPierreDesMots/assets/quille-BDflINXY.avif":"a6b266a032fd","/LaPierreDesMots/assets/radis-1-DEP8o8_k.webp":"296c39497dc5","/LaPierreDesMots/assets/radis-2-D9f-BaBB.webp":"f41f2ca25f9c","/LaPierreDesMots/assets/radis-3-DGK9eGz8.webp":"c3bce8cbfc22","/LaPierreDesMots/assets/radis-carotte-DedkfR2u.webp":"2469d75741e0","/LaPierreDesMots/assets/radis-citrouille-BP-II-Bg.webp":"7eaa98b05675","/LaPierreDesMots/assets/radis-radis-Bpjvfn2l.webp":"3e81feb9b9f0","/LaPierreDesMots/assets/radis-salade-BU7a5bJz.webp":"8d4fa83443b4","/LaPierreDesMots/assets/radis-tomate-BPxgEYFb.webp":"477b78a33038","/LaPierreDesMots/assets/raisin-CzguQ49o.webp":"107fa4945a4f","/LaPierreDesMots/assets/rat-C3ZF_Khs.webp":"356eef32dc6c","/LaPierreDesMots/assets/renard-Bn5LifQ6.webp":"7c07df658d31","/LaPierreDesMots/assets/renard-DDlB9Cmg.avif":"1738d6c1c6cb","/LaPierreDesMots/assets/repos-GCz9uAPH.webp":"e1cd4082b13b","/LaPierreDesMots/assets/rideau-CUYIe8r4.webp":"4a6d147b7e9c","/LaPierreDesMots/assets/riviere-DX45jvwD.webp":"38b679d0e3f0","/LaPierreDesMots/assets/robe-DG51grQJ.webp":"df61f91c8e35","/LaPierreDesMots/assets/roc-4DvoLANS.webp":"276337010d8d","/LaPierreDesMots/assets/roc-8-ZxXTrrfi.webp":"8ab0f01265f6","/LaPierreDesMots/assets/roc-attend-DMia7IG0.webp":"d21144ec54d0","/LaPierreDesMots/assets/roc-bravo-jD5hhMCi.webp":"1bc3b514a83a","/LaPierreDesMots/assets/roc-cherche-DN6gu_hF.webp":"d743d357c026","/LaPierreDesMots/assets/roc-Dq9kgLSf.webp":"add848d35565","/LaPierreDesMots/assets/roc-table-Cqzconw_.webp":"c7969d2676b4","/LaPierreDesMots/assets/ruche-DEL2yBtx.webp":"f3a13b31ac82","/LaPierreDesMots/assets/s-DnjDIIIc.webp":"44d1826339ca","/LaPierreDesMots/assets/sac-bleu-C2vKL8sR.webp":"ec3b6e57523f","/LaPierreDesMots/assets/sac-etiquette-DHVZgwK6.webp":"bf59c654417f","/LaPierreDesMots/assets/sac-VawlL2bH.webp":"0c963879ec48","/LaPierreDesMots/assets/salade-1-BQ3hl7d3.webp":"2a7d87a256a5","/LaPierreDesMots/assets/salade-2-JgJHGY98.webp":"062b664b7b1a","/LaPierreDesMots/assets/salade-3-CocqQrzu.webp":"b09443799db5","/LaPierreDesMots/assets/salade-CBE8xs4U.webp":"39ee1fdcea46","/LaPierreDesMots/assets/salade-citrouille-DFNnVOaa.webp":"b4f3d1478109","/LaPierreDesMots/assets/salade-salade-D_YSGlFR.webp":"93473fb76283","/LaPierreDesMots/assets/salade-tomate-Cyt5PdSe.webp":"cf687b0bd6a7","/LaPierreDesMots/assets/sapin-D8wwfAAA.avif":"3186f0c3b1a4","/LaPierreDesMots/assets/sapin-Dafi29fZ.webp":"f07efa0a9cd3","/LaPierreDesMots/assets/sardine-BzSJCyU0.webp":"89952e6d1ac5","/LaPierreDesMots/assets/savon-yX8ESpzb.webp":"252bbeab5dbb","/LaPierreDesMots/assets/seau-RIMBqCEy.webp":"b41d32e4a852","/LaPierreDesMots/assets/seau-verre-C6mUS8lt.webp":"29c60383f020","/LaPierreDesMots/assets/semis-Brd3zabS.webp":"a64ef7f26503","/LaPierreDesMots/assets/serpent-HUDQ6IaR.webp":"7a3c73593fec","/LaPierreDesMots/assets/sirene-CWgvUmKE.webp":"6942906b43c6","/LaPierreDesMots/assets/soleil-BzxkjL3-.webp":"b4a8ef9a63cc","/LaPierreDesMots/assets/sommet-volcan-AxdYqjqa.webp":"7ecd7e20d6b3","/LaPierreDesMots/assets/sous-la-table-BEJ830Xz.webp":"7da945684a4c","/LaPierreDesMots/assets/stade-1-DZ_QSAf8.webp":"f8751acedb4c","/LaPierreDesMots/assets/stade-10-Cemxq9ot.webp":"388ade41bc63","/LaPierreDesMots/assets/stade-2-BNmNZIco.webp":"d388d40a993d","/LaPierreDesMots/assets/stade-3-Cg9W9155.webp":"038231d04d34","/LaPierreDesMots/assets/stade-4-CkMp1B7B.webp":"cfb4571c1301","/LaPierreDesMots/assets/stade-5-DAQkq5Dj.webp":"231a2bb4ca52","/LaPierreDesMots/assets/stade-6-DJE3Q16c.webp":"7486df801ab3","/LaPierreDesMots/assets/stade-7-yJMP5qOX.webp":"75000123689a","/LaPierreDesMots/assets/stade-8-C2Y_JhdN.webp":"b7d1288c196f","/LaPierreDesMots/assets/stade-9-BFxA8hgP.webp":"b0a88d347227","/LaPierreDesMots/assets/t-B5Ak1k15.webp":"2d45649d71f8","/LaPierreDesMots/assets/tapis-7-MZ4tmB.avif":"da80cb90e8e3","/LaPierreDesMots/assets/tapis-fjFmBoDG.webp":"abd31adabdb2","/LaPierreDesMots/assets/tapis-objets-v2-CCJxXpZ8.avif":"a3ced49cc690","/LaPierreDesMots/assets/tarte-GX7dsRdf.webp":"b938f35c6acd","/LaPierreDesMots/assets/taupe-ChczaJ7D.webp":"a5832cea8483","/LaPierreDesMots/assets/tele-CN6q2kzx.webp":"bffc6a94f3a1","/LaPierreDesMots/assets/terre-p4CAl70n.webp":"7bc94fbd4d9c","/LaPierreDesMots/assets/toit-BySN-asm.webp":"3999b1eb5f2a","/LaPierreDesMots/assets/tomate-1-Cp3baf8n.webp":"a035234098ce","/LaPierreDesMots/assets/tomate-2-Bc7nPec_.webp":"9962332ae0bf","/LaPierreDesMots/assets/tomate-3-DoEhu3V_.webp":"e68bb3468bfe","/LaPierreDesMots/assets/tomate-citrouille-DOxgdM5j.webp":"fcab3f8df75b","/LaPierreDesMots/assets/tomate-DasGPkBv.webp":"b549efc2929c","/LaPierreDesMots/assets/tomate-DdCciGgR.webp":"dd6b277b8746","/LaPierreDesMots/assets/tomate-tomate-BQqnOYeH.webp":"109888a79659","/LaPierreDesMots/assets/tortue-Ca-riGh0.webp":"4f5a00df9229","/LaPierreDesMots/assets/tournesol-1-Dr4AtJau.webp":"982d2fe74de6","/LaPierreDesMots/assets/tournesol-2-DpAj7Fum.webp":"e21315080713","/LaPierreDesMots/assets/tournesol-3-BQBEltR3.webp":"05aff58c7eb7","/LaPierreDesMots/assets/traces-sable-C4LgFb9M.webp":"36109fc20618","/LaPierreDesMots/assets/tresor-aiguille-8XD4yIHU.webp":"6a81ec3a77e8","/LaPierreDesMots/assets/tresor-arrosoir-OyIUCBSa.webp":"4bbc0b4d3a91","/LaPierreDesMots/assets/tresor-brique-C79Bgrke.webp":"c150c6efcdff","/LaPierreDesMots/assets/tresor-caillou-6NPnN1HJ.webp":"4b5e62f5f8ec","/LaPierreDesMots/assets/tresor-galet-BsRArZ8y.webp":"e03ba330fd04","/LaPierreDesMots/assets/tresor-graine-D_QyNOAh.webp":"4da528258477","/LaPierreDesMots/assets/tresor-lanterne-BaLx_dab.webp":"9e8df499fda8","/LaPierreDesMots/assets/tresor-panier-CoIuNIAM.webp":"a77a597e02e8","/LaPierreDesMots/assets/tresor-perle-C__IZFDi.webp":"a439bf6dce64","/LaPierreDesMots/assets/tresor-planchette-C9HHQrN_.webp":"86fffad0cd01","/LaPierreDesMots/assets/tresor-plume-CepNwJyd.webp":"df20a4460c01","/LaPierreDesMots/assets/tresor-roue-Cz19sMBt.webp":"07cb425b4d80","/LaPierreDesMots/assets/tresor-ruban-B9cgZ02L.webp":"8993b2176af8","/LaPierreDesMots/assets/trois-mots-Dg5Itqfz.webp":"1e69c421c0af","/LaPierreDesMots/assets/trou-lapin-CM1meo1q.webp":"2db5030b178b","/LaPierreDesMots/assets/tulipe-1-D7fwCV3N.webp":"a5826286e8ae","/LaPierreDesMots/assets/tulipe-2-D3hgWq95.webp":"0a7e270bc3ec","/LaPierreDesMots/assets/tulipe-3-BShAD1Z8.webp":"25dcc11b8c41","/LaPierreDesMots/assets/u-BX2u9DP3.webp":"0f8a1483d98a","/LaPierreDesMots/assets/vache-9mt5XckJ.webp":"a3b882550c6f","/LaPierreDesMots/assets/vache-DdmOlBoA.avif":"ad78bec2424a","/LaPierreDesMots/assets/vallee-rHT9fUU1.webp":"2dd4ad86ad66","/LaPierreDesMots/assets/vapeur-RhSGl3gO.webp":"72ed91fbd370","/LaPierreDesMots/assets/velo-C1ocR2xR.webp":"d8e7318864f6","/LaPierreDesMots/assets/vignette-abeille-nez-BnAt1hkV.avif":"373183f81db7","/LaPierreDesMots/assets/vignette-arc-en-ciel-Cx5lubwy.avif":"d96a12d2c337","/LaPierreDesMots/assets/vignette-balle-lancee-DSznW7CH.avif":"3d2da97b3817","/LaPierreDesMots/assets/vignette-balle-lancee-KBXlrY5u.avif":"8a20f342a9d6","/LaPierreDesMots/assets/vignette-balle-rapportee-DqHQoOmi.avif":"e69ce51339cf","/LaPierreDesMots/assets/vignette-balle-tenue-BQmTNiq_.avif":"a7505005b864","/LaPierreDesMots/assets/vignette-bol-range-B8OoZ3PS.avif":"c32a86f90402","/LaPierreDesMots/assets/vignette-cahier-ouvert-WutEW9vS.avif":"aba9666fd50c","/LaPierreDesMots/assets/vignette-cahier-range-CBoLu0VC.avif":"104b2c459de4","/LaPierreDesMots/assets/vignette-cahier-termine-CIQOir1e.avif":"44c6cf26d1af","/LaPierreDesMots/assets/vignette-caillou-BJcaGMrp.avif":"55fa5d784212","/LaPierreDesMots/assets/vignette-champignon-BRKpsWRB.avif":"827e390babbe","/LaPierreDesMots/assets/vignette-cochon-court-Cy9ZnVCr.avif":"d8f10f065801","/LaPierreDesMots/assets/vignette-cochon-ruche-CjypZl5w.avif":"e2ac3c39eb83","/LaPierreDesMots/assets/vignette-danse-BwuOy0pP.avif":"7be0f803022b","/LaPierreDesMots/assets/vignette-deux-cubes-DKI1eR1B.avif":"79b607107e0b","/LaPierreDesMots/assets/vignette-fleur-arrosee-BaOLsny7.avif":"8b0e9867e800","/LaPierreDesMots/assets/vignette-fleur-ouverte-CTCoeiJC.avif":"fb4901350f75","/LaPierreDesMots/assets/vignette-fleur-seche-qpSyq2WO.avif":"a94e7796bfc7","/LaPierreDesMots/assets/vignette-grand-DKWxHiw0.avif":"62bb3be868b9","/LaPierreDesMots/assets/vignette-lit-DUYKp5dL.avif":"15f29b559b31","/LaPierreDesMots/assets/vignette-montre-c5BIFUVZ.avif":"dab249acaeaf","/LaPierreDesMots/assets/vignette-nuage-gris-GNaEwvOJ.avif":"57455d37e573","/LaPierreDesMots/assets/vignette-panier-porte-BxZ3NQ88.avif":"ae09ea1bfe95","/LaPierreDesMots/assets/vignette-panier-vide-CCguprsk.avif":"d795a5607a2c","/LaPierreDesMots/assets/vignette-papa-aide-D2H9GT2s.avif":"123848c46777","/LaPierreDesMots/assets/vignette-petit-CloWOb0p.avif":"590dd20c8a3c","/LaPierreDesMots/assets/vignette-pierre-CWKyRphu.avif":"66a660d579b4","/LaPierreDesMots/assets/vignette-pierre-soulevee-BcccERTK.avif":"775f5692bad9","/LaPierreDesMots/assets/vignette-plage-DxZTN4pm.avif":"358cb42000cb","/LaPierreDesMots/assets/vignette-pluie-forte-Batanzv3.avif":"6c8cbe8f1361","/LaPierreDesMots/assets/vignette-plume-C3-Cdj9e.avif":"36a4c6f8908e","/LaPierreDesMots/assets/vignette-pot-bout-DWblaS79.avif":"0a53c412ee89","/LaPierreDesMots/assets/vignette-pot-feu-D7JWUv7J.avif":"21c881bd81b9","/LaPierreDesMots/assets/vignette-pot-rempli-CnEdnnN1.avif":"0122b567e3ce","/LaPierreDesMots/assets/vignette-quilles-placees-Dmuaw3uU.avif":"65a97882c615","/LaPierreDesMots/assets/vignette-quilles-tombees-BBUa1GMQ.avif":"1b293f8bd779","/LaPierreDesMots/assets/vignette-sable-BPACcjEZ.avif":"65e92ebb689c","/LaPierreDesMots/assets/vignette-sac-CUxszlE7.avif":"f881fa0ec47c","/LaPierreDesMots/assets/vignette-sac-ferme-COYLDLLZ.avif":"c458683534eb","/LaPierreDesMots/assets/vignette-seau-Bo16GIMe.avif":"185a0f4d25aa","/LaPierreDesMots/assets/vignette-tonneau-plein-BddlUXI7.avif":"08516bb7c5c6","/LaPierreDesMots/assets/vignette-tonneau-rempli-CtE4EW5l.avif":"7ff5f8e58ac8","/LaPierreDesMots/assets/vignette-tonneau-vide-BMRhYbVI.avif":"dc2322168778","/LaPierreDesMots/assets/vignette-trois-cubes-Cq9alnk_.avif":"2f0675a620ed","/LaPierreDesMots/assets/vignette-troisieme-cube-BP6Uy570.avif":"5fa289fbd614","/LaPierreDesMots/assets/village-DK2LavmJ.webp":"2ce6259dc2f2","/LaPierreDesMots/assets/ville-BK2zY7_I.webp":"364e045ff022","/LaPierreDesMots/assets/voiture-jaune-gare-C6dkSwia.webp":"e13d4a6bf7c9","/LaPierreDesMots/assets/volcan-B9fuMrMo.webp":"db0d19a27b14","/LaPierreDesMots/assets/volcan-bulles-D1pLaMWG.webp":"cdad737010a3","/LaPierreDesMots/assets/volcan-coulee-BI5qYSjF.avif":"46ac1e82e434","/LaPierreDesMots/assets/volcan-DjXhS8DU.webp":"2c292811615e","/LaPierreDesMots/assets/volcan-etoiles-filantes-D35yHbGM.avif":"d8d80635bcac","/LaPierreDesMots/assets/volcan-fresque-C8APKHbC.avif":"0df0e8dcca42","/LaPierreDesMots/assets/volcan-geodes-BFs7uq5B.avif":"5bef765edb37","/LaPierreDesMots/assets/volcan-IkarJtBt.webp":"689fc1d1f662","/LaPierreDesMots/assets/volcan-IQiZAWXC.webp":"e92f3bff63ec","/LaPierreDesMots/assets/volcan-sable-DLE4FP0j.avif":"b1eaeed8ce7f","/LaPierreDesMots/assets/volcan-train-DC5ogulN.avif":"a76c5269a3cb","/LaPierreDesMots/assets/volcan-wagons-Dl67Duap.avif":"deb78542fc0d","/LaPierreDesMots/assets/wagon-CYjCtZGp.webp":"679631170412","/LaPierreDesMots/assets/x-c0IGhbPq.webp":"211784a51d9d","/LaPierreDesMots/icones/gobi-gardien-192.png":"0aa5542d3d37","/LaPierreDesMots/icones/gobi-gardien-512.png":"159a85128c47"} ?? {};
/** Chemin public de chaque fichier du noyau → empreinte de son contenu. */
const EMPREINTES_NOYAU = {"/LaPierreDesMots/assets/adaptateur-sqlite-wasm-DTrDYlR-.js":"4e257dd59504","/LaPierreDesMots/assets/aide-gobi-montre-cible.normal.16d5cf94-D9FLCR52.opus":"cadbcab65a4c","/LaPierreDesMots/assets/aide-gobi-montre-couleur.normal.293474c6-DY6POJC6.opus":"8d2887498775","/LaPierreDesMots/assets/aide-gobi-relire-consigne.normal.6e817c2f-CRw15hbc.opus":"8b0e86079b9e","/LaPierreDesMots/assets/aide-gobi-souffle-syllabe.normal.1bbba033-Bap0nSfv.opus":"b541bafa7299","/LaPierreDesMots/assets/aide-gobi-surligne-graphene.normal.8134f11b-C-mY8epe.opus":"06d573d59218","/LaPierreDesMots/assets/aide-p02K0_sd.svg":"227b147cafae","/LaPierreDesMots/assets/aller-kb0Id8Sm.js":"e7a7ef020ec0","/LaPierreDesMots/assets/apparition-B3Oqm2Q5.svg":"fe294559c6a9","/LaPierreDesMots/assets/banniere-IwedCa9j.svg":"0a6bcb6aa8c3","/LaPierreDesMots/assets/bestiaire-BNo_WDm2.svg":"a861eb1ebe96","/LaPierreDesMots/assets/bibliotheque-C3N8Fr2e.svg":"643a4ca3cef4","/LaPierreDesMots/assets/brume-CrjCvpBi.svg":"c9398753606e","/LaPierreDesMots/assets/buee-BFmoDiUk.svg":"5951b7ba1f15","/LaPierreDesMots/assets/Butin-4jyQ3sgP.js":"3f8a389469a5","/LaPierreDesMots/assets/CadreSceneActivite-BSz8SPsy.js":"b60d7b578418","/LaPierreDesMots/assets/campement-B66OET3w.svg":"2f18c5509c14","/LaPierreDesMots/assets/campement-carte.normal.4505365f-BUb7bkc8.opus":"e0e5cfeade35","/LaPierreDesMots/assets/campement-chaudron.normal.7896797f-ixkUeisi.opus":"defe1749881b","/LaPierreDesMots/assets/campement-coffre.normal.6d09ac0f-Cmg1djv5.opus":"eb7f9b48ca2a","/LaPierreDesMots/assets/campement-feu.normal.329b0a90-Bt1g7ytO.opus":"fd7715d72c19","/LaPierreDesMots/assets/campement-grenouille.normal.c6ef9774-QCaM2MbU.opus":"65201756d993","/LaPierreDesMots/assets/campement-IFS5-5Al.json":"ca8425a6f838","/LaPierreDesMots/assets/campement-livre-ouvert.normal.fb223587-BnMwWXmr.opus":"4263264355f2","/LaPierreDesMots/assets/campement-lunette.normal.1d0d17a6-DPeJ1zV9.opus":"ed061377cca9","/LaPierreDesMots/assets/campement-panier-de-pommes.normal.32355f1c-DjSGSggF.opus":"773beb675d49","/LaPierreDesMots/assets/campement-pierre-gravee.normal.549e535c-3CH3F7rk.opus":"14b4927c31fb","/LaPierreDesMots/assets/campement-tente.normal.fa31ff09-DbgFngx7.opus":"c9e95ec5d415","/LaPierreDesMots/assets/carte-monde-v3-3LKIB-1N.svg":"dbdb5fd868ed","/LaPierreDesMots/assets/cartes-CZU4QRk9.svg":"9bdc129e1b12","/LaPierreDesMots/assets/CascadeRecompense-DDsxV632.js":"acd911435cf7","/LaPierreDesMots/assets/CestQuoi-D6uab5cw.js":"485246d8d97e","/LaPierreDesMots/assets/chemins-Bz_qUGow.js":"b5fde32cafb8","/LaPierreDesMots/assets/cite-des-histoires-bibliotheque-histoire-02-c2.normal.a5661597-Csuudp03.opus":"043489cd6244","/LaPierreDesMots/assets/cite-des-histoires-bibliotheque-histoire-02-c3.normal.c2e31c0d-B1emWyP9.opus":"8034b9b54fa8","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c1.normal.91794913-CvDgWCRz.opus":"e883b5b6f13c","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c2.normal.1b40af02-DXtcmEkz.opus":"85350730b757","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c3.normal.3822c60c-fWLOIuSR.opus":"26308f113e04","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c4.normal.1ad2d227-XDgYABEt.opus":"0d1d3a2568d1","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c5.normal.e2fce046-B0_zJsGe.opus":"e8312668cb64","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c6.normal.c2e9bd78-CvEh4jBh.opus":"599963a247a3","/LaPierreDesMots/assets/cite-des-histoires-fresque-murale-colorie-01-c7.normal.f7cc6a0f-C5gfVxtH.opus":"937ae23be957","/LaPierreDesMots/assets/cite-des-histoires-rayonnages-tri-01-rayon-droite.normal.9542befc-xhgNSn0D.opus":"d58de9a40854","/LaPierreDesMots/assets/cite-des-histoires-rayonnages-tri-01-rayon-gauche.normal.d2a7a22b-DhIyUe9F.opus":"32d91fc315c9","/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c1.normal.f120a39a-CsbYrOr-.opus":"bee4194a7edd","/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c2.normal.c22fab4f-BiXLDBoP.opus":"a9c46d0563f7","/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c4.normal.bb152992-B03oWk_b.opus":"686a154fd923","/LaPierreDesMots/assets/cite-des-histoires-theatre-ombres-histoire-01-c5.normal.c0696cc7-CqT1YW1W.opus":"098e60d6cddf","/LaPierreDesMots/assets/clairiere-ecole-01-c2.normal.4692bc08-Afib39sM.opus":"634f7e1b5d53","/LaPierreDesMots/assets/clairiere-ecole-01-c3.normal.0f689e5c-Bsvl2hta.opus":"d3d107daaa1e","/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c1.normal.7ff47ea1-DFJnldfz.opus":"9691efcefa63","/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c2.normal.9e674565-DPAxaOLq.opus":"270de481a74f","/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c3.normal.7a290a6a-6YGy7F5X.opus":"bb796cea22a0","/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c4.normal.26b9dacb-CNwKWLTH.opus":"6a11476b74b8","/LaPierreDesMots/assets/clairiere-ecole-03-mots-outils-c5.normal.2a8830e9-D3D67uG9.opus":"0095360e2515","/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c1.normal.093e8fb3-DVWIA6ik.opus":"c0ccf797d60d","/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c2.normal.50059312-B6kfn4TA.opus":"0f83de10960c","/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c3.normal.01b0857d-DP3m4TVg.opus":"f1256b4386c8","/LaPierreDesMots/assets/clairiere-lucioles-attrape-01-c4.normal.fd0871fa-BH2NeNP6.opus":"7cd6af1878a2","/LaPierreDesMots/assets/clairiere-paniers-couleurs-01-panier-des-autres.normal.569f82fd-BaPlITsN.opus":"28c6a09e874d","/LaPierreDesMots/assets/clairiere-paniers-couleurs-01-panier-des-couleurs.normal.04ed83a9-DvNyYD0k.opus":"c93375f5c683","/LaPierreDesMots/assets/clairiere-paniers-voyelles-01-panier-du-a.normal.fbad21c6-BEro3FyG.opus":"8d79909a0d3b","/LaPierreDesMots/assets/clairiere-paniers-voyelles-01-panier-du-i.normal.1f5c7d60-CSUa01gs.opus":"4553d7250a0e","/LaPierreDesMots/assets/clairiere-veillee-histoire-01-c1.normal.e9c10bb8-74zQsdid.opus":"a28e2048fd59","/LaPierreDesMots/assets/clairiere-veillee-histoire-01-c2.normal.771de859-qvZQArOY.opus":"ae2a01a93f58","/LaPierreDesMots/assets/collier-Ab_KlpVI.svg":"eeece4c02e90","/LaPierreDesMots/assets/commun-BGaluCk_.js":"af81d33d22d6","/LaPierreDesMots/assets/compagnon-memorise-C9mOfRMT.js":"ecf006ab5bc1","/LaPierreDesMots/assets/competences-OMAh9bxl.json":"0af40b25f8a8","/LaPierreDesMots/assets/contenu-embarque-CFGS1nsr.js":"f3965ab4383f","/LaPierreDesMots/assets/coquillages-BM65uvex.svg":"50e30af519d2","/LaPierreDesMots/assets/coulee-DYHvFA3G.svg":"cba8a0c4e6cd","/LaPierreDesMots/assets/cristal-L00bfdnI.svg":"6d38d226a9a2","/LaPierreDesMots/assets/decor-KEEOWJU-.js":"3846f55a8627","/LaPierreDesMots/assets/DispositionMoteur-D2gYq6t3.js":"aed78e025d47","/LaPierreDesMots/assets/ductus-minuscules-B8XBqC8V.json":"92acda904cbc","/LaPierreDesMots/assets/echo-conte-DTHgHUJQ.svg":"8fad47b02dac","/LaPierreDesMots/assets/echos-BVVjzekT.svg":"c2b956d8986a","/LaPierreDesMots/assets/eclats-Drj-2MCy.js":"415e8511567e","/LaPierreDesMots/assets/ecole-BK-Txehm.svg":"7deb10d1c6db","/LaPierreDesMots/assets/ecole-place-jNX_q4hV.svg":"0e607d3d6c70","/LaPierreDesMots/assets/ecole-v2-DGBEfK6b.svg":"d6278109115b","/LaPierreDesMots/assets/EcranCabane-DSVo0dyi.js":"5685b7827a4b","/LaPierreDesMots/assets/EcranCampement-8e_LtXK9.js":"ef1720b95480","/LaPierreDesMots/assets/EcranCarte-D_Zvb9Tk.js":"219e3b2208f8","/LaPierreDesMots/assets/EcranChevalet-D6zcSkWT.js":"3b009cc98120","/LaPierreDesMots/assets/EcranCodeParent-CsUBRYVQ.js":"aac4c8d34674","/LaPierreDesMots/assets/EcranCoffre-KFrQeEDL.js":"d21797d57dcc","/LaPierreDesMots/assets/EcranCuisine-B67YVg5u.js":"0731a05a6af7","/LaPierreDesMots/assets/EcranDashboard-CjxTu1Wh.js":"08ade4d83193","/LaPierreDesMots/assets/EcranDebugRecompenses-BTR2yZh-.js":"bae55fbb9ad6","/LaPierreDesMots/assets/EcranFerme-cpFeB8Xe.js":"c6aa59bba8b9","/LaPierreDesMots/assets/EcranGalerieParent-CxVI9SGM.js":"904fd9e72f3c","/LaPierreDesMots/assets/EcranJardin-DM2riahP.js":"7a6959b6456a","/LaPierreDesMots/assets/EcranLivre-55ekd_5L.js":"640ec7cd4505","/LaPierreDesMots/assets/EcranMontgolfiere-CDS8JgpI.js":"759c9803cafd","/LaPierreDesMots/assets/EcranOuverture-Ci9AAbj1.js":"1789fca57cf2","/LaPierreDesMots/assets/enseigne-BH2kTI7w.svg":"b3e0c2cc9477","/LaPierreDesMots/assets/EnteteActivite-Bk1vSSax.js":"33d03834e900","/LaPierreDesMots/assets/etoiles-filantes-BB5-xaYc.svg":"930d336fd2be","/LaPierreDesMots/assets/ferme-PuKnkIgs.js":"a1e8851a87e1","/LaPierreDesMots/assets/feuilles-DB99FsvZ.svg":"10a1e5b6e1f7","/LaPierreDesMots/assets/foret-muette-feuilles-attrape-02-c1.normal.bffb6236-B34RzhT0.opus":"9c48f9b913a2","/LaPierreDesMots/assets/foret-muette-souche-tri-01-souche-droite.normal.5892d126-CzK44Mdd.opus":"35ad498e3495","/LaPierreDesMots/assets/foret-muette-souche-tri-01-souche-gauche.normal.8460a67f-DvCuA_OU.opus":"459e581ee312","/LaPierreDesMots/assets/foret-muette-souche-tri-02-souche-droite.normal.e18654e2-xkasB5N0.opus":"63b9b737490c","/LaPierreDesMots/assets/foret-muette-souche-tri-02-souche-gauche.normal.61553fd6-BvC7d5Dj.opus":"929de4f2aefd","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c1.normal.57f167af-vyWowasW.opus":"d34fde56dc85","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c2.normal.03d114af-XGuAHjvA.opus":"20f5a431df30","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c3.normal.54263032-DFbJ_2wM.opus":"f69be0483906","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c4.normal.70294e5c-BV1APFQQ.opus":"b02fbfb9b6b5","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c5.normal.fb46d489-BoNv4ZHU.opus":"81becfcc7370","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c6.normal.3e411036-DOMiUc9U.opus":"502c42326ef6","/LaPierreDesMots/assets/foret-muette-tapis-colorie-01-c7.normal.8a52411a-CVBUT9NL.opus":"1dc48d8388c3","/LaPierreDesMots/assets/forge-vsYd3Oef.svg":"6d70c2e22103","/LaPierreDesMots/assets/fresque-murale-75yQBRgW.svg":"79c0027f97c8","/LaPierreDesMots/assets/fresque-yWpnM1i8.svg":"4840b1d880f6","/LaPierreDesMots/assets/frise-EQvAs4qp.svg":"b4d7670e3fa4","/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c1.normal.4ed6432b-700Q7yJX.opus":"f894a9683c40","/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c2.normal.69d1de9d-VQ88aFoe.opus":"cdeda7077b8f","/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c3.normal.3b7f8ef3-DUAfdBiw.opus":"7a8aefdb8d11","/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c6.normal.dfc5892d-DCTb78ez.opus":"9bbd0f89bcc6","/LaPierreDesMots/assets/galeries-echo-conte-histoire-01-c8.normal.bfc183c8-DUGqGUoX.opus":"15b4e745bf60","/LaPierreDesMots/assets/galeries-grottes-bd-01-grotte-deux.normal.608f15aa-Cp0Z8Hfc.opus":"fa87b42efca1","/LaPierreDesMots/assets/galeries-grottes-bd-01-grotte-un.normal.79457dc6-ezYPfDH3.opus":"9caf6374255a","/LaPierreDesMots/assets/galeries-grottes-fv-01-grotte-deux.normal.935949c5-DRdjNxmM.opus":"693004b09396","/LaPierreDesMots/assets/galeries-grottes-fv-01-grotte-un.normal.99a4a2fb-Uq_Ki0oO.opus":"52e7ee893594","/LaPierreDesMots/assets/galeries-miroir-bd-01-c1.normal.23c3cfef-C7WHIbCE.opus":"adb16a48112a","/LaPierreDesMots/assets/galeries-miroir-bp-01-c1.normal.386ccc9d-D5mndOG9.opus":"d9cec793302e","/LaPierreDesMots/assets/galeries-paroi-libre-01-c1.normal.40aef061-Dh0fOY40.opus":"ff1e3c5095b0","/LaPierreDesMots/assets/geodes-D3RddT-c.svg":"5286eb7c082b","/LaPierreDesMots/assets/Gestes-BkZkfD1k.js":"b2fb2135dfb3","/LaPierreDesMots/assets/Gobi-BkWi2GhR.js":"c59ec688fce0","/LaPierreDesMots/assets/gobi-stades-Bocc4r_k.json":"f026275b2334","/LaPierreDesMots/assets/grenouilles-BuCMD2GP.svg":"76d0a55d8a2b","/LaPierreDesMots/assets/guirlande-BoZr2VSf.svg":"cdbfc970f642","/LaPierreDesMots/assets/hesitation-BBCjGqUA.svg":"54b09b54c9c7","/LaPierreDesMots/assets/images-CHKS667I.js":"17e16a0bf4b7","/LaPierreDesMots/assets/images-cK3LMTNJ.js":"7b55679a09f0","/LaPierreDesMots/assets/images-monde-B3NkpULx.js":"d9d2068ff7e5","/LaPierreDesMots/assets/index-BbSgApVI.js":"5c5a9a9ada11","/LaPierreDesMots/assets/index-DRefDHMM.js":"88bda5f2adcc","/LaPierreDesMots/assets/joie-C4xsL_9o.svg":"45b0b2b231e9","/LaPierreDesMots/assets/lianes-Llw4yK2T.svg":"9eedbff9971a","/LaPierreDesMots/assets/lieux-annonces-Blacre8J.js":"9c5cdde71ab2","/LaPierreDesMots/assets/locuteur-bulle.normal.8dad8c39-B5CjukoM.opus":"6711a68b6a05","/LaPierreDesMots/assets/locuteur-filou.normal.8dad8c39-DqLszMNw.opus":"9a904af281fe","/LaPierreDesMots/assets/locuteur-gobi.normal.8dad8c39-D4XEviZc.opus":"1ec9d8a667b7","/LaPierreDesMots/assets/locuteur-maitresse.normal.8dad8c39-C1gnM7FI.opus":"8dc971f1abb6","/LaPierreDesMots/assets/locuteur-narrateur.normal.8dad8c39-_HfqqwHL.opus":"ae48dbfb9316","/LaPierreDesMots/assets/locuteur-plume.normal.8dad8c39-dG2QiKxu.opus":"6386ca6f1cf4","/LaPierreDesMots/assets/locuteur-roc.normal.8dad8c39-C8KoiqSE.opus":"abf62e560ae7","/LaPierreDesMots/assets/luciole-DH4Solvz.svg":"91d07c35db59","/LaPierreDesMots/assets/lucioles-Cs67ijOd.svg":"09bfb64a07dc","/LaPierreDesMots/assets/manifeste-yn_RQ29t.json":"a8c64663ab14","/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c1.normal.6aae9a1b-hutb5MN0.opus":"788821e7293b","/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c2.normal.85a122e1-BUciX3Qw.opus":"fb112cb09410","/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c3.normal.db964e3a-BmME0QKp.opus":"d5c72509ea0b","/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c4.normal.b28fed15-YEGWn63X.opus":"5b9a1cb12afa","/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c5.normal.5d8a0093-BzHDHzIC.opus":"8ef90de60e28","/LaPierreDesMots/assets/marais-jumeau-brume-colorie-01-c6.normal.776038f3-DczfMRnB.opus":"a25b4d029339","/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-01-feuille-droite.normal.aabd919a-YMXrdvV6.opus":"3c5365ac7616","/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-01-feuille-gauche.normal.d2f13c41-Byy5xulL.opus":"75257a4cd290","/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-02-feuille-droite.normal.f354bac2-Bl47nJpw.opus":"174d924c7dc8","/LaPierreDesMots/assets/marais-jumeau-grenouilles-tri-02-feuille-gauche.normal.0df336cd-BMzNS8Sy.opus":"2dbc6c17437d","/LaPierreDesMots/assets/message-B-MGyrbk.svg":"6a6643c6818f","/LaPierreDesMots/assets/minuscules-BZoXV0wx.json":"709b9e907462","/LaPierreDesMots/assets/modele-Dxr2ptFg.js":"a649d1dde087","/LaPierreDesMots/assets/mot-ami.normal.5152cc21-BPXkuPDj.opus":"baf57bf755c9","/LaPierreDesMots/assets/mot-ami.syllabe.5152cc21-BO-0LHsN.opus":"21fdc4829132","/LaPierreDesMots/assets/mot-arbre.normal.5b81c7c3-BHDv_U81.opus":"a5d2c897d44f","/LaPierreDesMots/assets/mot-arbre.syllabe.5b81c7c3-0GVlYzKr.opus":"97050de58995","/LaPierreDesMots/assets/mot-arbres.normal.b08004b5-pmsArniC.opus":"56e43036a6a0","/LaPierreDesMots/assets/mot-arbres.syllabe.b08004b5-oHmgZMC2.opus":"5a4c65162757","/LaPierreDesMots/assets/mot-assemble.normal.63ebfab6-Dx4xrGwc.opus":"27b20ee85bd3","/LaPierreDesMots/assets/mot-assemble.syllabe.63ebfab6-D0ltv2FQ.opus":"d5bd340906b9","/LaPierreDesMots/assets/mot-attrape.normal.ddaa6f07-DwVpXHjD.opus":"764624bdc27b","/LaPierreDesMots/assets/mot-attrape.syllabe.ddaa6f07-CfmRrV4g.opus":"dadc8ef61ddf","/LaPierreDesMots/assets/mot-autres.normal.3f927a48-BdYHY3D8.opus":"259dec3883b6","/LaPierreDesMots/assets/mot-autres.syllabe.3f927a48-Bm2rCFR1.opus":"b96a66321fe9","/LaPierreDesMots/assets/mot-bain.normal.e39456c1-DWroKNk6.opus":"18482b828998","/LaPierreDesMots/assets/mot-bain.syllabe.e39456c1-BaVSdOYF.opus":"a0c103fe884a","/LaPierreDesMots/assets/mot-balle.normal.a89481fe-DCYXx3zZ.opus":"74b4912b9cd7","/LaPierreDesMots/assets/mot-balle.syllabe.a89481fe-Dh4mTOh7.opus":"7ecc29ac02ee","/LaPierreDesMots/assets/mot-ballon.normal.371be576-zmRe_9Jr.opus":"04b79215aa06","/LaPierreDesMots/assets/mot-ballon.syllabe.371be576-DnLfRbNI.opus":"73672359e91c","/LaPierreDesMots/assets/mot-banc.normal.d9ad4a57-CDjLffQI.opus":"51843c94c140","/LaPierreDesMots/assets/mot-banc.syllabe.d9ad4a57-z3_dnWex.opus":"e995672d1e19","/LaPierreDesMots/assets/mot-barque.normal.c6e0f975-eD50ZuCh.opus":"6c3c2b327de1","/LaPierreDesMots/assets/mot-barque.syllabe.c6e0f975-DtVxY_PV.opus":"6e7ff9254036","/LaPierreDesMots/assets/mot-bas.normal.cc9fa8a9-CQSgtFGk.opus":"2544e6aeb9aa","/LaPierreDesMots/assets/mot-bas.syllabe.cc9fa8a9-4DqOtGop.opus":"b7ea03099d9d","/LaPierreDesMots/assets/mot-bateau.normal.25c9ec1e-CkDjPwNx.opus":"90da6836d4c6","/LaPierreDesMots/assets/mot-bateau.syllabe.25c9ec1e-B8hYMmCd.opus":"f2c04e41485f","/LaPierreDesMots/assets/mot-billot.normal.5b5a1d62-WIZRafjU.opus":"a12b526e227a","/LaPierreDesMots/assets/mot-billot.syllabe.5b5a1d62-B-dJFxNy.opus":"e676488ec60e","/LaPierreDesMots/assets/mot-bleu.normal.50ab0299-BT6MWW60.opus":"e77a01c50fba","/LaPierreDesMots/assets/mot-bleu.syllabe.50ab0299-CMK_RKfj.opus":"2b9e1fc9d4a1","/LaPierreDesMots/assets/mot-bol.normal.cd8b78cd-BctaaPdA.opus":"048b24c52c24","/LaPierreDesMots/assets/mot-bol.syllabe.cd8b78cd-Tb-CXKza.opus":"b644e5ab6b69","/LaPierreDesMots/assets/mot-bon.normal.72b90a0d-G08G8XX3.opus":"e3302686a51b","/LaPierreDesMots/assets/mot-bon.syllabe.72b90a0d-C8VaU2oz.opus":"6113943525a4","/LaPierreDesMots/assets/mot-boule.normal.c75e7e2c-CMhFBUEb.opus":"0cb4ee5078a8","/LaPierreDesMots/assets/mot-boule.syllabe.c75e7e2c-zwnqJBDs.opus":"d318eefcfd34","/LaPierreDesMots/assets/mot-brun.normal.3fa8a7bb-BxOIOzTn.opus":"070193c8d59f","/LaPierreDesMots/assets/mot-brun.syllabe.3fa8a7bb-C_y45zvZ.opus":"3097772c3ec4","/LaPierreDesMots/assets/mot-cadeau.normal.620db8af-D81r8Kpk.opus":"388ca06263b4","/LaPierreDesMots/assets/mot-cadeau.syllabe.620db8af-BRY7Bkfk.opus":"0cd42ad9a97e","/LaPierreDesMots/assets/mot-cahier.normal.c567233f-DLVsQRBM.opus":"51cf1f2b49b9","/LaPierreDesMots/assets/mot-cahier.syllabe.c567233f-D3L6bgZ5.opus":"94d8a9f6e953","/LaPierreDesMots/assets/mot-caillou.normal.2e266839-CZaNAhLk.opus":"075fd009d2db","/LaPierreDesMots/assets/mot-caillou.syllabe.2e266839-LmUtiPmN.opus":"e67c7c90afb8","/LaPierreDesMots/assets/mot-chapeau.normal.b54ae0fe-BCem-C2-.opus":"f3422a05c1a0","/LaPierreDesMots/assets/mot-chapeau.syllabe.b54ae0fe-DsM4Ea1x.opus":"a461bf7e6b24","/LaPierreDesMots/assets/mot-chat.normal.31e06f7d-DWZ6uIzR.opus":"7fb6eeae9074","/LaPierreDesMots/assets/mot-chat.syllabe.31e06f7d-C4EZ1SpF.opus":"4b8219a7c333","/LaPierreDesMots/assets/mot-chaud.normal.9b53eea6-B1cKKe9T.opus":"234c48ec4325","/LaPierreDesMots/assets/mot-chaud.syllabe.9b53eea6-8YHZLHHb.opus":"517e530851b8","/LaPierreDesMots/assets/mot-ciel.normal.9d4f829a-DVpMszuW.opus":"c5f37fccb117","/LaPierreDesMots/assets/mot-ciel.syllabe.9d4f829a-sm1mGpmH.opus":"947dd7ad70ae","/LaPierreDesMots/assets/mot-citron.normal.191f148d-CmreCx8f.opus":"922d1b67200c","/LaPierreDesMots/assets/mot-citron.syllabe.191f148d-CZ3y8ziZ.opus":"cd9f024452ee","/LaPierreDesMots/assets/mot-colorie.normal.9de926e8-CcRr-H7G.opus":"cf6436d22321","/LaPierreDesMots/assets/mot-colorie.syllabe.9de926e8-7AuPXBIF.opus":"111e571ec9fa","/LaPierreDesMots/assets/mot-coq.normal.9a3071b8-Bg0-S06K.opus":"9df3381188c0","/LaPierreDesMots/assets/mot-coq.syllabe.9a3071b8-aqypVTv1.opus":"4a9a7e3f30f6","/LaPierreDesMots/assets/mot-couleur.normal.cb1d1dbb-Bhn-_qp_.opus":"f73d8a1150f3","/LaPierreDesMots/assets/mot-couleur.syllabe.cb1d1dbb-CU_tT-7M.opus":"19ea88bc49ac","/LaPierreDesMots/assets/mot-cour.normal.4917b6fb-C9B2Q2bF.opus":"c4f1a1419da0","/LaPierreDesMots/assets/mot-cour.syllabe.4917b6fb-eeOxuxrG.opus":"250c75f66385","/LaPierreDesMots/assets/mot-cristal.normal.b3f465e9-PXm-HfCT.opus":"110bd6182bb6","/LaPierreDesMots/assets/mot-cristal.syllabe.b3f465e9-Cg4fuUj-.opus":"d4144154cec3","/LaPierreDesMots/assets/mot-dernier.normal.fe23d0ab-CU7OdtvI.opus":"aa7fda32b9a7","/LaPierreDesMots/assets/mot-dernier.syllabe.fe23d0ab-BnfTen8U.opus":"26ac22ee0366","/LaPierreDesMots/assets/mot-derniers.normal.4f67ef59-Dyd_4Tjj.opus":"0b49a82b636c","/LaPierreDesMots/assets/mot-derniers.syllabe.4f67ef59-B06OGWcS.opus":"bc04a222fa14","/LaPierreDesMots/assets/mot-dessin.normal.4098b292-DPHZBeLC.opus":"d0d590581a1d","/LaPierreDesMots/assets/mot-dessin.syllabe.4098b292-Cf-h1KA9.opus":"dfc6101d4352","/LaPierreDesMots/assets/mot-drapeau.normal.27b86c4e-CzlnzYi4.opus":"38d9f4cf7a7b","/LaPierreDesMots/assets/mot-drapeau.syllabe.27b86c4e-RbJ-pFGo.opus":"b5777c93d8c0","/LaPierreDesMots/assets/mot-droite.normal.612fd4b4-OhGeb_Cr.opus":"e3d072479a2b","/LaPierreDesMots/assets/mot-droite.syllabe.612fd4b4-DLexqCJf.opus":"884f8967b11f","/LaPierreDesMots/assets/mot-eau.normal.c9b12f5e-lkRCwXAD.opus":"35c943d853e2","/LaPierreDesMots/assets/mot-eau.syllabe.c9b12f5e-C5HPCRSJ.opus":"9fe504d89c0a","/LaPierreDesMots/assets/mot-ecole.normal.f0f772e1-GF3yyer4.opus":"3cb27cf3f26d","/LaPierreDesMots/assets/mot-ecole.syllabe.f0f772e1-OoJNh3ur.opus":"6ff9e8c3af23","/LaPierreDesMots/assets/mot-enclume.normal.aeecec7a-iPBRQ4Zh.opus":"da656eef7079","/LaPierreDesMots/assets/mot-enclume.syllabe.aeecec7a-BCXtPyfq.opus":"850135eb09e0","/LaPierreDesMots/assets/mot-enfant.normal.d244f9e1-DDNsvCXK.opus":"bd6fe076d465","/LaPierreDesMots/assets/mot-enfant.syllabe.d244f9e1-BcRjZSai.opus":"e8a423dff07b","/LaPierreDesMots/assets/mot-entends.normal.ebece743-DTIf3RQy.opus":"bf4295803f54","/LaPierreDesMots/assets/mot-entends.syllabe.ebece743-BUIwSDgP.opus":"49380a1934dd","/LaPierreDesMots/assets/mot-escargot.normal.3b144795-CPMw0_ys.opus":"af821ed105b2","/LaPierreDesMots/assets/mot-escargot.syllabe.3b144795-Cx0xRRiy.opus":"ffb4328c47f3","/LaPierreDesMots/assets/mot-farine.normal.192503e6-D-G7-eSs.opus":"782838dba8e4","/LaPierreDesMots/assets/mot-farine.syllabe.192503e6-DP00IzKp.opus":"ecf8f65c7584","/LaPierreDesMots/assets/mot-fenetres.normal.28662666-Dc6l2ZBB.opus":"8787af7b1378","/LaPierreDesMots/assets/mot-fenetres.syllabe.28662666-DXhey6vN.opus":"488ac4438f51","/LaPierreDesMots/assets/mot-feu.normal.d23e0043-DXWX5lDb.opus":"e433c07509ba","/LaPierreDesMots/assets/mot-feu.syllabe.d23e0043-Dh0B5v2D.opus":"bde6bd79fcbc","/LaPierreDesMots/assets/mot-feuille.normal.b901fe4b-B2lFl-wU.opus":"6675be6bd673","/LaPierreDesMots/assets/mot-feuille.syllabe.b901fe4b-0jhffG3c.opus":"11d16e4b4482","/LaPierreDesMots/assets/mot-feuilles.normal.62a43c6b-BSW9VN4y.opus":"d3fc14c9f54b","/LaPierreDesMots/assets/mot-feuilles.syllabe.62a43c6b-9dtZkB1s.opus":"0f289a53d6ec","/LaPierreDesMots/assets/mot-fille.normal.23588f83-D795WG1G.opus":"ebf92a6db160","/LaPierreDesMots/assets/mot-fille.syllabe.23588f83-BswwBysI.opus":"0db4e3ca5d7d","/LaPierreDesMots/assets/mot-fleurs.normal.a23faa7d-BST3GPRJ.opus":"5fd2243dd4fd","/LaPierreDesMots/assets/mot-fleurs.syllabe.a23faa7d-DhU1u_iQ.opus":"db4c74e9b5e8","/LaPierreDesMots/assets/mot-four.normal.04efaf08-WoVszpcG.opus":"dad966186965","/LaPierreDesMots/assets/mot-four.syllabe.04efaf08-DN97JDnJ.opus":"6507ec5302a6","/LaPierreDesMots/assets/mot-froid.normal.1cf63f8c-DV5uKuSp.opus":"830d52d7248c","/LaPierreDesMots/assets/mot-froid.syllabe.1cf63f8c-BGY6rrMY.opus":"5ce1efd01c8a","/LaPierreDesMots/assets/mot-gant.normal.9b795bba-DrzKGdAp.opus":"30c52cc488f8","/LaPierreDesMots/assets/mot-gant.syllabe.9b795bba-LSwcp4BJ.opus":"fe238610cf67","/LaPierreDesMots/assets/mot-gateau.normal.fc330c3b-3obbO_AC.opus":"e49290e11d01","/LaPierreDesMots/assets/mot-gateau.syllabe.fc330c3b-Bfc_b-qG.opus":"ab0bd4409d81","/LaPierreDesMots/assets/mot-gauche.normal.96cbc489-P55oRXjG.opus":"52c46d81f5f7","/LaPierreDesMots/assets/mot-gauche.syllabe.96cbc489-rfpKE0hi.opus":"717342c3ab5b","/LaPierreDesMots/assets/mot-gobi.normal.ed7206a0-DK3JA9OU.opus":"8280fc5a8a65","/LaPierreDesMots/assets/mot-gobi.syllabe.ed7206a0-BSBP4UrO.opus":"6b43182784d9","/LaPierreDesMots/assets/mot-grand.normal.4361cc01-DUBcBUfc.opus":"630a6ce86edf","/LaPierreDesMots/assets/mot-grand.syllabe.4361cc01-Bm_iv2It.opus":"232475f2e33c","/LaPierreDesMots/assets/mot-grave.normal.ebefe184-Ba3r2rJ-.opus":"88478a0ce9aa","/LaPierreDesMots/assets/mot-grave.syllabe.ebefe184-BozUyLGM.opus":"35557bf87679","/LaPierreDesMots/assets/mot-grotte.normal.d3521485-DYfaQ-CS.opus":"7f0f66488017","/LaPierreDesMots/assets/mot-grotte.syllabe.d3521485-JuB-z-Ry.opus":"63902e0c6bff","/LaPierreDesMots/assets/mot-haut.normal.8a627e1a-1A3NDxk3.opus":"2f0e5a20d4b5","/LaPierreDesMots/assets/mot-haut.syllabe.8a627e1a-RGiumZMG.opus":"6cdd978e65e8","/LaPierreDesMots/assets/mot-hibou.normal.45e24a00-BnJLEXN3.opus":"38f7f105b66a","/LaPierreDesMots/assets/mot-hibou.syllabe.45e24a00-D6ShDIkv.opus":"953e7f64e94c","/LaPierreDesMots/assets/mot-histoire.normal.d15eec53-DHYk5_2k.opus":"f374968f4d94","/LaPierreDesMots/assets/mot-histoire.syllabe.d15eec53-CP4ViJh4.opus":"5da2ce8dd6d1","/LaPierreDesMots/assets/mot-image.normal.6105d6cc-CZmP_rgL.opus":"100be42c527c","/LaPierreDesMots/assets/mot-image.syllabe.6105d6cc-Bhf5rSx8.opus":"490169560899","/LaPierreDesMots/assets/mot-images.normal.21b2eed1-BGqrJ0BD.opus":"618dab05f18f","/LaPierreDesMots/assets/mot-images.syllabe.21b2eed1-CeYYXK_u.opus":"950b3c05ab7b","/LaPierreDesMots/assets/mot-jardin.normal.44a8bb1d-CcjUAtsG.opus":"7d9508c13228","/LaPierreDesMots/assets/mot-jardin.syllabe.44a8bb1d-Bq4-c9SD.opus":"2ff8f0ca738c","/LaPierreDesMots/assets/mot-jaune.normal.d0a127e3-CRGF2WQU.opus":"0fa8b53d9c24","/LaPierreDesMots/assets/mot-jaune.syllabe.d0a127e3-Bww-io_H.opus":"d034c464e821","/LaPierreDesMots/assets/mot-jaunes.normal.b34eda92-t0eOTRdT.opus":"0b1bd1804518","/LaPierreDesMots/assets/mot-jaunes.syllabe.b34eda92-CEAYD8oh.opus":"8092a7af75a1","/LaPierreDesMots/assets/mot-joue.normal.de4b90d9-CaoQ8YZs.opus":"0cdb5fd8fe38","/LaPierreDesMots/assets/mot-joue.syllabe.de4b90d9-CKJRmFs2.opus":"494f9ce36107","/LaPierreDesMots/assets/mot-jour.normal.b5977b83-C_5z1vr1.opus":"5512d3e95970","/LaPierreDesMots/assets/mot-jour.syllabe.b5977b83-wgGgC7AD.opus":"17663f12674d","/LaPierreDesMots/assets/mot-lanterne.normal.23df2ca4-C4oPkcUi.opus":"92a0365ae349","/LaPierreDesMots/assets/mot-lanterne.syllabe.23df2ca4-8gPv2DSA.opus":"8e673da05839","/LaPierreDesMots/assets/mot-lapin.normal.7b2f2147-kTzy0d33.opus":"559041361227","/LaPierreDesMots/assets/mot-lapin.syllabe.7b2f2147-292uRNbO.opus":"1abb0b0141d6","/LaPierreDesMots/assets/mot-lettre.normal.1a48b8a2-bcH06dRk.opus":"19329268a149","/LaPierreDesMots/assets/mot-lettre.syllabe.1a48b8a2-CR06z3yP.opus":"b27f434e2a3b","/LaPierreDesMots/assets/mot-lis.normal.afc0b0d1-DfvMjRFl.opus":"40e1e77fb8ba","/LaPierreDesMots/assets/mot-lis.syllabe.afc0b0d1-98kjmTNH.opus":"c0ac5eb96bf0","/LaPierreDesMots/assets/mot-lu.normal.80c0fcbb-BLCOdJdx.opus":"b94b91fe43c1","/LaPierreDesMots/assets/mot-lu.syllabe.80c0fcbb-CxUSpdGz.opus":"d9d6ed2f6bc8","/LaPierreDesMots/assets/mot-luciole.normal.47bf7ff9-qLnwXNpQ.opus":"4ec7005723e7","/LaPierreDesMots/assets/mot-luciole.syllabe.47bf7ff9-gjUZZwT_.opus":"be6e6a77a2ba","/LaPierreDesMots/assets/mot-lune.normal.5c7f259c-D5ditOrP.opus":"99409758a471","/LaPierreDesMots/assets/mot-lune.syllabe.5c7f259c-C4V--55N.opus":"49ff7e06798f","/LaPierreDesMots/assets/mot-main.normal.0d6e4079-B247-uZI.opus":"9e3513c30bbc","/LaPierreDesMots/assets/mot-main.syllabe.0d6e4079-CI_J3Bjx.opus":"9228c528944b","/LaPierreDesMots/assets/mot-maitresse.normal.58493a86-BFbKYk6-.opus":"ebddc32635e7","/LaPierreDesMots/assets/mot-maitresse.syllabe.58493a86-CdBJzIU_.opus":"2b5a9f44972a","/LaPierreDesMots/assets/mot-maman.normal.d271a043-C5aA7zH1.opus":"f08a567db778","/LaPierreDesMots/assets/mot-maman.syllabe.d271a043-B77bTk1A.opus":"ab6d43b7fce9","/LaPierreDesMots/assets/mot-marche.normal.26074bd0-BeesqDFD.opus":"9c439482f568","/LaPierreDesMots/assets/mot-marche.syllabe.26074bd0-BkUfjK5a.opus":"553dd47accaf","/LaPierreDesMots/assets/mot-marteau.normal.ff60b514-R8xCly5X.opus":"09774c1e2375","/LaPierreDesMots/assets/mot-marteau.syllabe.ff60b514-DrAkYKvS.opus":"f54800c53e88","/LaPierreDesMots/assets/mot-matin.normal.f3cce486-Dg9FPfyc.opus":"0192675fad46","/LaPierreDesMots/assets/mot-matin.syllabe.f3cce486-CkAD7bv9.opus":"944e9d41dadb","/LaPierreDesMots/assets/mot-montagne.normal.16f3b307-lZpW6RGE.opus":"280e63e6157d","/LaPierreDesMots/assets/mot-montagne.syllabe.16f3b307-DzuGZ3DM.opus":"9fd41febe7a6","/LaPierreDesMots/assets/mot-mot.normal.01459f1a-_RWb2WqK.opus":"11995e21fde4","/LaPierreDesMots/assets/mot-mot.syllabe.01459f1a-CyfXbMwr.opus":"0da862eef35a","/LaPierreDesMots/assets/mot-mots.normal.c8c589d0-DDsAQ_6Y.opus":"1f125da8c10e","/LaPierreDesMots/assets/mot-mots.syllabe.c8c589d0-BbdMzu2r.opus":"a6b0720999b0","/LaPierreDesMots/assets/mot-nenuphar.normal.ff760d4b-BHUGepcd.opus":"88d2e7264b88","/LaPierreDesMots/assets/mot-nenuphar.syllabe.ff760d4b-BZri-kdI.opus":"79c701a1ff9c","/LaPierreDesMots/assets/mot-nid.normal.fad9ac0e-D81O-d-C.opus":"e9ef474aceb6","/LaPierreDesMots/assets/mot-nid.syllabe.fad9ac0e-CuCapzOM.opus":"e5e8d5b302eb","/LaPierreDesMots/assets/mot-noir.normal.c203c6bc-BZDrODTO.opus":"95e094b79540","/LaPierreDesMots/assets/mot-noir.syllabe.c203c6bc-BfntvCys.opus":"f89c398a5b82","/LaPierreDesMots/assets/mot-oiseau.normal.1fb96943-B-gjCY89.opus":"e4e2e31ce20f","/LaPierreDesMots/assets/mot-oiseau.syllabe.1fb96943-CftXSRbC.opus":"8c00b9b32dc3","/LaPierreDesMots/assets/mot-ombre.normal.a777e4bc-CAxxL-8V.opus":"c6863777b635","/LaPierreDesMots/assets/mot-ombre.syllabe.a777e4bc-oM4-ibML.opus":"ab37affe05a0","/LaPierreDesMots/assets/mot-ont.normal.f2b39dda-DwOhbkOU.opus":"ea7605e02d33","/LaPierreDesMots/assets/mot-ont.syllabe.f2b39dda-BFxiG9YN.opus":"d5a0cabfb6f4","/LaPierreDesMots/assets/mot-orange.normal.1b4c9133-Ctp3QIIn.opus":"99cd03526697","/LaPierreDesMots/assets/mot-orange.syllabe.1b4c9133-Caf1tVsr.opus":"7911f71215dc","/LaPierreDesMots/assets/mot-ordre.normal.84952c95-Dsy_AeKa.opus":"bc23c43eed94","/LaPierreDesMots/assets/mot-ordre.syllabe.84952c95-96H6gdTL.opus":"2df7ccca3296","/LaPierreDesMots/assets/mot-ou.normal.e4e8fba4-ZXLkYmv4.opus":"f3067af82c35","/LaPierreDesMots/assets/mot-ou.syllabe.e4e8fba4-BBcaVQ1o.opus":"b9098f598bb2","/LaPierreDesMots/assets/mot-ours.normal.ae0bec9e-BjHsOJr1.opus":"50a77561844f","/LaPierreDesMots/assets/mot-ours.syllabe.ae0bec9e-D2jME0s7.opus":"3f0bd761b931","/LaPierreDesMots/assets/mot-page.normal.3660315a-5-iLfifw.opus":"2cf4e8a4eacf","/LaPierreDesMots/assets/mot-page.syllabe.3660315a-BEMxIaPR.opus":"c7316035f4ae","/LaPierreDesMots/assets/mot-pain.normal.5c78c8e7-CFHlck6z.opus":"93715ba46f02","/LaPierreDesMots/assets/mot-pain.syllabe.5c78c8e7-CwvDYtFi.opus":"cc509543eb9c","/LaPierreDesMots/assets/mot-panier.normal.edfbc24a-Bcv3NabG.opus":"ccb1688ca0cb","/LaPierreDesMots/assets/mot-panier.syllabe.edfbc24a-Cvhsg7_j.opus":"6a1c5da9aae2","/LaPierreDesMots/assets/mot-pas.normal.7f1f073d-5x41d-Jw.opus":"f970779d3dc2","/LaPierreDesMots/assets/mot-pas.syllabe.7f1f073d-CIZkCQUn.opus":"8b5b58c16d0b","/LaPierreDesMots/assets/mot-petit.normal.8e3cefcb-BLHECDnC.opus":"43c2e496ac4b","/LaPierreDesMots/assets/mot-petit.syllabe.8e3cefcb-DHWBez4f.opus":"7aedfea57a31","/LaPierreDesMots/assets/mot-petite.normal.9d11836c-mYMHpCtS.opus":"490b704fd1af","/LaPierreDesMots/assets/mot-petite.syllabe.9d11836c-Cp2xTz2M.opus":"8ef01ea31254","/LaPierreDesMots/assets/mot-photo.normal.55c64d0f-Bi7sHsga.opus":"58e2a6acd047","/LaPierreDesMots/assets/mot-photo.syllabe.55c64d0f-tFNvitkb.opus":"1bade48c6087","/LaPierreDesMots/assets/mot-phrase.normal.c00062f7-OhBuL9NY.opus":"da7d92cc8e63","/LaPierreDesMots/assets/mot-phrase.syllabe.c00062f7-CHmaxZ6d.opus":"8c2738504819","/LaPierreDesMots/assets/mot-pierre.normal.d5a5d66b-B5Q2PoGg.opus":"e4951aa165ef","/LaPierreDesMots/assets/mot-pierre.syllabe.d5a5d66b-BJRRGUbE.opus":"4d82018ab1ef","/LaPierreDesMots/assets/mot-plume.normal.0ef0c490-BPUzuyWv.opus":"6464d3676dd9","/LaPierreDesMots/assets/mot-plume.syllabe.0ef0c490-DHw1a-2W.opus":"ede42a847e54","/LaPierreDesMots/assets/mot-poire.normal.e7854e19-Bt7g5Ynx.opus":"31bc929b3f99","/LaPierreDesMots/assets/mot-poire.syllabe.e7854e19-xF_WMyRj.opus":"224f94b7fe29","/LaPierreDesMots/assets/mot-poisson.normal.c8c3727d-BgzOMjAP.opus":"d2cf0c87e5af","/LaPierreDesMots/assets/mot-poisson.syllabe.c8c3727d-Dmx95Rz3.opus":"2aa2f99bcdf1","/LaPierreDesMots/assets/mot-pomme.normal.9169bf3e-BFphfFDS.opus":"31ac2d245b52","/LaPierreDesMots/assets/mot-pomme.syllabe.9169bf3e-D0xmyV-A.opus":"f86a3a308066","/LaPierreDesMots/assets/mot-pont.normal.59e5c331-DXf2XJ0j.opus":"c2d971930859","/LaPierreDesMots/assets/mot-pont.syllabe.59e5c331-BGQb4H78.opus":"66959fb94712","/LaPierreDesMots/assets/mot-ponton.normal.552cf43b-CFX1wdEZ.opus":"d38b59319fa0","/LaPierreDesMots/assets/mot-ponton.syllabe.552cf43b-CIyIiSGy.opus":"f4d3e3c55a22","/LaPierreDesMots/assets/mot-porte.normal.002c16d9-BlJx7dA_.opus":"04ea397529f7","/LaPierreDesMots/assets/mot-porte.syllabe.002c16d9-d_lsSmS8.opus":"00d65e9b01b7","/LaPierreDesMots/assets/mot-pot.normal.74a51c3c-Ba0NX6u9.opus":"045252e944a0","/LaPierreDesMots/assets/mot-pot.syllabe.74a51c3c-DZDoomCJ.opus":"3fc78cb63bf1","/LaPierreDesMots/assets/mot-poule.normal.6047c27b-PrckcElR.opus":"45255dc8e8fe","/LaPierreDesMots/assets/mot-poule.syllabe.6047c27b-BP4zyfiv.opus":"43f7f9704eea","/LaPierreDesMots/assets/mot-pull.normal.c5f5571c-BnMgIZDY.opus":"a398cf8683e1","/LaPierreDesMots/assets/mot-pull.syllabe.c5f5571c-C416tctV.opus":"822033f07186","/LaPierreDesMots/assets/mot-qui.normal.76017619-yXYrJFiK.opus":"7845f96a1af2","/LaPierreDesMots/assets/mot-qui.syllabe.76017619-Dqfvxr7P.opus":"eabe1d3c5142","/LaPierreDesMots/assets/mot-range.normal.2269c0be-Di4Kqe9k.opus":"7268abb83c53","/LaPierreDesMots/assets/mot-range.syllabe.2269c0be-DiEfIjB2.opus":"7ce663cbe0e4","/LaPierreDesMots/assets/mot-rat.normal.9950cec2-CgE11dBX.opus":"1ef794f5403d","/LaPierreDesMots/assets/mot-rat.syllabe.9950cec2-C57RHz4_.opus":"eb1ba2d0262a","/LaPierreDesMots/assets/mot-renard.normal.7e9de079-h7G2Ou0-.opus":"cdb5a5758feb","/LaPierreDesMots/assets/mot-renard.syllabe.7e9de079-yOOz-z4F.opus":"b8bb39657fab","/LaPierreDesMots/assets/mot-rideau.normal.b6584c5b-D5Ngm6-j.opus":"365e729fd98f","/LaPierreDesMots/assets/mot-rideau.syllabe.b6584c5b-PQjI3pae.opus":"1e7bcc8f057e","/LaPierreDesMots/assets/mot-rond.normal.65711adc-DYN0J0ud.opus":"144f6d1c5843","/LaPierreDesMots/assets/mot-rond.syllabe.65711adc-xAEp7Tr0.opus":"1c2c8d95e0be","/LaPierreDesMots/assets/mot-ronde.normal.9174d5bc-BXxDWzUE.opus":"bd8834b0ae77","/LaPierreDesMots/assets/mot-ronde.syllabe.9174d5bc-DRttTUo-.opus":"4c7b980e261e","/LaPierreDesMots/assets/mot-rose.normal.618d663a-Btq3XY1X.opus":"5f08bc4cbb9d","/LaPierreDesMots/assets/mot-rose.syllabe.618d663a-Co52mcNQ.opus":"1a877644e876","/LaPierreDesMots/assets/mot-roses.normal.0515aa08-Ghy4YL9t.opus":"1934f0a2af1e","/LaPierreDesMots/assets/mot-roses.syllabe.0515aa08-QLNnhUtG.opus":"4ee6b24f1811","/LaPierreDesMots/assets/mot-rouge.normal.36d8324d-DrQ3hmU2.opus":"740256789c8b","/LaPierreDesMots/assets/mot-rouge.syllabe.36d8324d--T4rBt2t.opus":"c3d6b431431c","/LaPierreDesMots/assets/mot-route.normal.8a84e406-DenUrPgf.opus":"60ea78b3fad3","/LaPierreDesMots/assets/mot-route.syllabe.8a84e406-BZsZJMbk.opus":"83b3803a49ab","/LaPierreDesMots/assets/mot-sac.normal.162bd1e6-B9KXSvZj.opus":"e168a8fb1e7b","/LaPierreDesMots/assets/mot-sac.syllabe.162bd1e6-C_hSDD_2.opus":"d1387cc4a032","/LaPierreDesMots/assets/mot-saule.normal.9ddf37a1-Cz_Okg6D.opus":"8f4414b21f29","/LaPierreDesMots/assets/mot-saule.syllabe.9ddf37a1-BEbumiwg.opus":"4db9c5a9d751","/LaPierreDesMots/assets/mot-seau.normal.0ad57799-BzoVRBmZ.opus":"ee97f4f9ad6b","/LaPierreDesMots/assets/mot-seau.syllabe.0ad57799-4_y7rpkR.opus":"36aea4ab96f6","/LaPierreDesMots/assets/mot-sel.normal.69110cef-Bag5xN_q.opus":"9bbef87029f6","/LaPierreDesMots/assets/mot-sel.syllabe.69110cef-Dd8YQpfY.opus":"f34918c40ef4","/LaPierreDesMots/assets/mot-soleil.normal.e93e24c1-Czu1dwz3.opus":"9a9db469d140","/LaPierreDesMots/assets/mot-soleil.syllabe.e93e24c1-CEBQkqIV.opus":"6ad50e94f206","/LaPierreDesMots/assets/mot-son.normal.98aa6675-m3zSkaxA.opus":"8ea564c2c326","/LaPierreDesMots/assets/mot-son.syllabe.98aa6675--yRs8QRE.opus":"c2cf2df50cc1","/LaPierreDesMots/assets/mot-suis.normal.1dad10cd-CTF-IVEw.opus":"fd349ccddfc6","/LaPierreDesMots/assets/mot-suis.syllabe.1dad10cd-DVyYv1qb.opus":"a27c5b974df7","/LaPierreDesMots/assets/mot-syllabe.normal.60461a93-BVXYNXbM.opus":"ea6f18da320b","/LaPierreDesMots/assets/mot-syllabe.syllabe.60461a93-CZViOFv9.opus":"8d23f19de8cb","/LaPierreDesMots/assets/mot-syllabes.normal.d98e3cad-Dl5D6L5E.opus":"fe144e58b216","/LaPierreDesMots/assets/mot-syllabes.syllabe.d98e3cad-p8ct9J3G.opus":"bcd6c9e3319a","/LaPierreDesMots/assets/mot-tableau.normal.5f0974ee-BFrpB8GS.opus":"c8914c321d27","/LaPierreDesMots/assets/mot-tableau.syllabe.5f0974ee-BIkemM1g.opus":"750679bc7e8d","/LaPierreDesMots/assets/mot-tapis.normal.3031e08e-InoiVVdC.opus":"18e29091d01e","/LaPierreDesMots/assets/mot-tapis.syllabe.3031e08e-HDKVZAFt.opus":"68b91e9bf102","/LaPierreDesMots/assets/mot-tente.normal.906b8abc-CZ5NCq0G.opus":"fddc063fbe95","/LaPierreDesMots/assets/mot-tente.syllabe.906b8abc-CPsdY4WN.opus":"7c0b52c810ef","/LaPierreDesMots/assets/mot-toit.normal.8693a230-BJ4650vC.opus":"0dc5f625647f","/LaPierreDesMots/assets/mot-toit.syllabe.8693a230-jwRkwEq4.opus":"a7de5a94e1c6","/LaPierreDesMots/assets/mot-touche.normal.7d54967d-XNJRr1ei.opus":"cbf76feb68eb","/LaPierreDesMots/assets/mot-touche.syllabe.7d54967d-D5rNmZr7.opus":"cf5ce98de21a","/LaPierreDesMots/assets/mot-tronc.normal.3065950f-MhmgGAI5.opus":"137f91eb0681","/LaPierreDesMots/assets/mot-tronc.syllabe.3065950f-CWGT2wzp.opus":"3522f2193ca5","/LaPierreDesMots/assets/mot-trou.normal.c5041cd3-LN0xD_p0.opus":"e07981ec7ef2","/LaPierreDesMots/assets/mot-trou.syllabe.c5041cd3-Dh_8Dc0a.opus":"0d1bbec5bded","/LaPierreDesMots/assets/mot-trouve.normal.d8631f57-B48YkbbE.opus":"02a0c05fdc60","/LaPierreDesMots/assets/mot-trouve.syllabe.d8631f57-Oi5U9sWw.opus":"1335b4ae5800","/LaPierreDesMots/assets/mot-veau.normal.679cf52c-CULDzSdD.opus":"e3835890271e","/LaPierreDesMots/assets/mot-veau.syllabe.679cf52c-BFQX6OYk.opus":"d956250c7295","/LaPierreDesMots/assets/mot-vent.normal.aa7ff82f-C5zmXJGi.opus":"a467208cdab6","/LaPierreDesMots/assets/mot-vent.syllabe.aa7ff82f-hLYlp4Nt.opus":"28318acdc1e5","/LaPierreDesMots/assets/mot-verre.normal.5a8a59d9-DGH-DWHF.opus":"5761c52a73e4","/LaPierreDesMots/assets/mot-verre.syllabe.5a8a59d9-BWmCh9sX.opus":"c91996e3b536","/LaPierreDesMots/assets/mot-vert.normal.6a103aec-B9OKV744.opus":"f3c04840ec5f","/LaPierreDesMots/assets/mot-vert.syllabe.6a103aec-BwpcaClw.opus":"5f76508209d8","/LaPierreDesMots/assets/mot-viande.normal.6c910eb0-1cy8nwE9.opus":"87e784e5f3af","/LaPierreDesMots/assets/mot-viande.syllabe.6c910eb0-BSaC3uKV.opus":"d17178c30647","/LaPierreDesMots/assets/mot-violet.normal.22d2084f-B3vnixgK.opus":"9f6056aaf23b","/LaPierreDesMots/assets/mot-violet.syllabe.22d2084f-D7-gx6mn.opus":"e9d9770a8b52","/LaPierreDesMots/assets/mot-voiture.normal.6ac56698-C3SZ0Zqz.opus":"7db9092a0717","/LaPierreDesMots/assets/mot-voiture.syllabe.6ac56698-57jnrBO3.opus":"1216c856fcb5","/LaPierreDesMots/assets/MoteurLibre-DzUmPdBy.js":"53fec4fb9d63","/LaPierreDesMots/assets/nenuphars-D1XEdgCp.svg":"3d76ab1acf09","/LaPierreDesMots/assets/noeuds-faits-8PlXPxy-.js":"e4fe11477224","/LaPierreDesMots/assets/nom-region-CXbNQCrP.js":"ec8eeaf6f4a9","/LaPierreDesMots/assets/oiseau-FBCoe-WG.svg":"6ee471340905","/LaPierreDesMots/assets/orage-2MJkMS12.svg":"60da52f56da7","/LaPierreDesMots/assets/paniers-Ci1wActs.svg":"d02099e55952","/LaPierreDesMots/assets/Panneau-CPMbvQ4J.js":"56a82f028e60","/LaPierreDesMots/assets/parapluie-xj_jpAmg.svg":"af6c6b18d7b7","/LaPierreDesMots/assets/ParcoursChemins-DzPrO1JV.js":"a85a5b1d0c50","/LaPierreDesMots/assets/paroi-libre-DBhH1Jh2.svg":"0ec051ea0620","/LaPierreDesMots/assets/partage-Bt86hxwe.js":"c742c00d7738","/LaPierreDesMots/assets/partage-vallee-tlgmVaKD.js":"5c7b2d7a497b","/LaPierreDesMots/assets/partie-SITQjxYH.js":"184e9e1c1469","/LaPierreDesMots/assets/pas-japonais-tp6CkWy7.svg":"9fe0a5696046","/LaPierreDesMots/assets/passage-BBo75E7t.svg":"bf14fcbf99c3","/LaPierreDesMots/assets/pellicule-dV3TP-hu.svg":"6025970dd72d","/LaPierreDesMots/assets/petit-tour-3HbIYQ2B.js":"ec46760e0938","/LaPierreDesMots/assets/pierre-gL_LryVd.svg":"c539398ac1bf","/LaPierreDesMots/assets/poisson-T3d7wgfp.svg":"4268460f1bc9","/LaPierreDesMots/assets/poissons-B2yEcocG.svg":"1710c7e806b8","/LaPierreDesMots/assets/ponton-BAopEDcG.svg":"68b3f9a3d0c2","/LaPierreDesMots/assets/ponts-DnMR1Jxq.svg":"8edd252e64be","/LaPierreDesMots/assets/port-local-CQ4iso-x.js":"73abda7c4504","/LaPierreDesMots/assets/rayonnages-BeJ6vWwN.svg":"1c0743a1b303","/LaPierreDesMots/assets/referentiels-BtUu4FG2.js":"b29f82676d56","/LaPierreDesMots/assets/regions-DeBlE4Jj.json":"2fd37a1faaae","/LaPierreDesMots/assets/RegleDuMoment-telx9RCu.js":"36ef65f9b959","/LaPierreDesMots/assets/repos-DBQqkFKN.svg":"99c6d355f2d8","/LaPierreDesMots/assets/roseaux-D1etFX69.svg":"853303eea5cb","/LaPierreDesMots/assets/sable-CvRf_qDg.svg":"337bb1d984bc","/LaPierreDesMots/assets/soleil-CVU_LB_i.svg":"f4cd80014c74","/LaPierreDesMots/assets/souche-DCHNaS0B.svg":"3734ea754bb3","/LaPierreDesMots/assets/SpriteCompagnon-DYzIxeY3.js":"2b5f8ebfaf8f","/LaPierreDesMots/assets/sqlite-wasm.worker-D3ywKbxc.js":"9c6ff1977997","/LaPierreDesMots/assets/sqlite3-BVKGSWc-.wasm":"02d7e4816439","/LaPierreDesMots/assets/sqlite3-opfs-async-proxy-D_xnb1D8.js":"502762db7bd2","/LaPierreDesMots/assets/sqlite3-worker1-B532Kw8W.js":"ff8f660c5029","/LaPierreDesMots/assets/stade-1-CthjjCEp.svg":"95b7af200fcb","/LaPierreDesMots/assets/stade-10-CZ7_Z-rx.svg":"9fb12c50fa90","/LaPierreDesMots/assets/stade-2-Cqn-wJEu.svg":"bedf26f8c059","/LaPierreDesMots/assets/stade-3-BX1TgdiU.svg":"06f226c941de","/LaPierreDesMots/assets/stade-4-BDV0NFIT.svg":"6d21222a97fa","/LaPierreDesMots/assets/stade-5-DGn9Kokz.svg":"678cba8e92a3","/LaPierreDesMots/assets/stade-6-Kp2v33JV.svg":"44fb9e2bc296","/LaPierreDesMots/assets/stade-7-CG1WPJN5.svg":"d4f8256d0b71","/LaPierreDesMots/assets/stade-8-CB2Ros1z.svg":"085af643b7f3","/LaPierreDesMots/assets/stade-9-BPM2raNh.svg":"813b1d6029cf","/LaPierreDesMots/assets/stalagmites-D7RvGHa5.svg":"21fb7cf2f493","/LaPierreDesMots/assets/style-BfqTAEzF.css":"57f5930e169f","/LaPierreDesMots/assets/tapis-Do3rL1TA.svg":"8b56f8718c0e","/LaPierreDesMots/assets/TexteColore-D6QdQjpP.js":"319254be0c3c","/LaPierreDesMots/assets/textes-C_yzhrQ3.js":"68991af1a98c","/LaPierreDesMots/assets/textes-DbhmHh6m.js":"4532d6c5b464","/LaPierreDesMots/assets/textes-DODdR8f6.js":"4237db18af7c","/LaPierreDesMots/assets/theatre-ombres-sezFftCi.svg":"7ec8cafd9858","/LaPierreDesMots/assets/ToutesLesPages-5XqJSIV5.js":"cd72f038a41a","/LaPierreDesMots/assets/train-DUP2gaNd.svg":"1f6b9d9767b0","/LaPierreDesMots/assets/use-gestes-BZtMVYt6.js":"a12254fc0dec","/LaPierreDesMots/assets/use-grilles-B0EYTOvH.js":"8596a9dd2314","/LaPierreDesMots/assets/use-pouvoirs-CURr1jjB.js":"2f73aedfe73c","/LaPierreDesMots/assets/veillee-automne-CS7C5A2G.svg":"1df5ab6c1c3c","/LaPierreDesMots/assets/veillee-DjFouPXW.svg":"0645cd024b2d","/LaPierreDesMots/assets/veine-20F4Jbxj.svg":"f7e203b80567","/LaPierreDesMots/assets/VisiteDesEcrans-CPEcR4ld.js":"28b4675479a8","/LaPierreDesMots/assets/vitrail-D5w1Z3Hp.svg":"b83fddafdfa4","/LaPierreDesMots/assets/volcan-forge-colorie-01-c1.normal.3fc70897-CpDo00A4.opus":"f47881db039e","/LaPierreDesMots/assets/volcan-forge-colorie-01-c2.normal.8dcf50d9-6no27JNG.opus":"984a4af9e47c","/LaPierreDesMots/assets/volcan-forge-colorie-01-c3.normal.d854bb3f-p9RMjLaj.opus":"f86383baae7b","/LaPierreDesMots/assets/volcan-forge-colorie-01-c4.normal.dd0030a4-HcKC6k_w.opus":"c94609ae986c","/LaPierreDesMots/assets/volcan-forge-colorie-01-c6.normal.0570fb33-C7T7b42O.opus":"5133d988a41c","/LaPierreDesMots/assets/volcan-forge-colorie-01-c7.normal.d2600f70-DCaNI22d.opus":"02968a852b27","/LaPierreDesMots/assets/volcan-forge-colorie-01-c8.normal.cd6253a4-C8bfV-3r.opus":"46a53a88ebf7","/LaPierreDesMots/assets/volcan-wagons-tri-01-wagon-droite.normal.d3ab3b07-C6EDm3WC.opus":"502257afbf36","/LaPierreDesMots/assets/volcan-wagons-tri-01-wagon-gauche.normal.cd9bdddb-1NomKvfP.opus":"7894df962e6f","/LaPierreDesMots/assets/volcan-wagons-tri-01-wagon-milieu.normal.93fc5f2c-lGe_2WCY.opus":"d9071fd73648","/LaPierreDesMots/assets/volcan-wagons-tri-02-wagon-gauche.normal.b1ff73c7-DzorLug9.opus":"6d1af5724d9d","/LaPierreDesMots/assets/volcan-wagons-tri-02-wagon-milieu.normal.1576ca5f-vSg04-dQ.opus":"cf6451276045","/LaPierreDesMots/assets/wagons-DKqS6zvD.svg":"b5904b711dc6"} ?? {};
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
