/** Quatrième onglet : tout le jeu ouvert, en mémoire. Rien ne s'écrit dans la partie de l'enfant. */
import { useState } from 'react';
import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import type { Profil } from '@pierre/partage';
import { lireMonde, urlAsset } from '../../api/client.js';
import { EcranCabane, EcranCuisine, EcranJardin, EcranLivre, EcranMontgolfiere, ParcoursChemins } from '../../ecrans/ecrans-differes.js';
import { useServices } from '../../etat/services.js';
import { IMAGE_CABANE, IMAGE_LIVRE, IMAGE_MONTGOLFIERE } from '../../monde/images-monde.js';
import { cheminsDEssai, cuisineDEssai, grillesDEssai, jardinDEssai, livreDEssai } from '../essais.js';
import { Carte, imageChemin, imageLieu } from './commun.js';

export type CodeEssai = 'maths' | 'jardin' | 'cuisine' | 'livre' | 'cabane' | 'montgolfiere';

export function Essayer({ prenom, surEssai, surExercices, surMoments }: {
  readonly prenom: string; readonly surEssai: ((essai: CodeEssai) => void) | undefined;
  readonly surExercices: (() => void) | undefined; readonly surMoments: (() => void) | undefined;
}): ReactElement {
  return (
    <>
      <section><h2>Tout est ouvert ici, et rien n’est noté dans la partie de {prenom}.</h2><p>Tu peux tout lire et tout jouer en avance.</p></section>
      <div className="pp-deux">
        {surExercices === undefined ? null : <Carte image={imageLieu('clairiere')} titre="Les exercices de français" texte="Tous, rangés par lieu, par son ou par type de jeu.">
          <button type="button" className="cible" data-vers="galerie-parent" onClick={surExercices}>Choisir un exercice</button></Carte>}
        {surEssai === undefined ? null : <>
        <Carte image={urlAsset(IMAGE_LIVRE)} titre="Le livre des histoires" texte="Toutes les histoires ouvertes, avec chaque page et chaque fin à relire.">
          <button type="button" className="cible" data-essayer="livre" onClick={() => { surEssai('livre'); }}>Ouvrir le livre</button></Carte>
        <Carte image={urlAsset(IMAGE_CABANE)} titre="Les mots croisés" texte="La Cabane des mots : trois tailles, vingt grilles chacune.">
          <button type="button" className="cible" data-essayer="cabane" onClick={() => { surEssai('cabane'); }}>Entrer dans la cabane</button></Carte>
        <Carte image={urlAsset(IMAGE_MONTGOLFIERE)} titre="L’anglais" texte="La Montgolfière : neuf petites leçons. Lisez les mots anglais avec l’enfant.">
          <button type="button" className="cible" data-essayer="montgolfiere" onClick={() => { surEssai('montgolfiere'); }}>Monter à bord</button></Carte>
        <Carte image={imageChemin('moulin')} titre="Les maths" texte="Tous les chemins et leurs suites, à n’importe quelle étape.">
          <button type="button" className="cible" data-essayer="maths" onClick={() => { surEssai('maths'); }}>Choisir une étape</button></Carte>
        <Carte image={imageChemin('jardin')} titre="Le jardin" texte="Toutes les graines sont ouvertes, et six plantes sont déjà mûres.">
          <button type="button" className="cible" data-essayer="jardin" onClick={() => { surEssai('jardin'); }}>Entrer dans le jardin</button></Carte>
        <Carte image={urlAsset('assets/mathematiques/chemins/livre-recettes.webp')} titre="La cuisine" texte="Avec tous les légumes, toutes les fleurs et tous les amis.">
          <button type="button" className="cible" data-essayer="cuisine" onClick={() => { surEssai('cuisine'); }}>Entrer dans la cuisine</button></Carte></>}
        {surMoments === undefined ? null : <Carte image={imageLieu('volcan')} titre="Les moments du jeu" texte="L’histoire du début, la carte, le campement, les récompenses.">
          <button type="button" className="cible" data-vers="visite-parent" onClick={surMoments}>Revoir un moment</button></Carte>}
      </div>
    </>
  );
}

function Cuisine({ profil, surJardin, surRetour, api }: { readonly profil: Profil; readonly surJardin: () => void; readonly surRetour: () => void; readonly api: ReturnType<typeof cuisineDEssai> }): ReactElement {
  const monde = useQuery({ queryKey: ['monde', String(profil.id)], queryFn: () => lireMonde(profil.id) }).data;
  const tousLesAmis = monde === undefined ? null : { ...monde, compagnons: monde.compagnons.map((ami) => ({ ...ami, rallieLe: ami.rallieLe ?? profil.creeLe })) };
  return <EcranCuisine profil={profil} api={api} monde={tousLesAmis} surRetour={surRetour} surJardin={surJardin} />;
}

/** Le jardin et la cuisine communiquent, chacun garde son essai tant que le parent n'en sort pas. */
export function EssaiDuJeu({ depart, profil, surRetour }: { readonly depart: CodeEssai; readonly profil: Profil; readonly surRetour: () => void }): ReactElement {
  const { horloge } = useServices();
  const [essai, fixerEssai] = useState(depart);
  const [ports] = useState(() => ({ maths: cheminsDEssai(), jardin: jardinDEssai(horloge), cuisine: cuisineDEssai(horloge), livre: livreDEssai(), grilles: grillesDEssai(),
    // Un cache à part : l'essai ne doit jamais se montrer dans la vraie partie.
    cache: new QueryClient({ defaultOptions: { queries: { retry: false } } }) }));
  return (
    <QueryClientProvider client={ports.cache}>
      {/* L'attente est celle de la route des parents : un écran entier, jamais une page vide. */}
      {essai === 'maths' ? <ParcoursChemins profil={profil} apiMaths={ports.maths} surRetour={surRetour} />
          : essai === 'livre' ? <EcranLivre profil={profil} api={ports.livre} pourParent libelleRetour="La page des parents" surRetour={surRetour} />
          : essai === 'cabane' ? <EcranCabane profil={profil} api={ports.grilles} libelleRetour="La page des parents" surRetour={surRetour} />
          : essai === 'montgolfiere' ? <EcranMontgolfiere profil={profil} api={ports.grilles} libelleRetour="La page des parents" surRetour={surRetour} />
          : essai === 'jardin' ? <EcranJardin profil={profil} api={ports.jardin} surRetour={surRetour} surJouer={surRetour} surCuisiner={() => { fixerEssai('cuisine'); }} />
            : <Cuisine profil={profil} api={ports.cuisine} surRetour={surRetour} surJardin={() => { fixerEssai('jardin'); }} />}
    </QueryClientProvider>
  );
}
