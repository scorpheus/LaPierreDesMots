/**
 * LES MOTS QUI DORMENT DANS LE NOIR — T88.
 *
 * La question de l'exercice propose deux ou trois réponses : trop peu à fouiller. Le noir se remplit donc
 * avec des mots d'autres questions du MÊME exercice. Le contenu ne change pas, et une réponse ajoutée est
 * toujours fausse : le moteur la refuse comme une autre.
 *
 * Fonction pure de l'état (l'ordre tiré par `Alea` et l'instant du départ) : une partie reprise retrouve ses mots
 * à leur place, une nouvelle partie les change.
 */
import { motifsDeRangs, tirerSansMotif } from '@pierre/partage';
import type { ContenuEclair, EtatEclair } from '@pierre/partage';

/** En dessous, il n'y a plus grand-chose à chercher : on reprend alors un mot déjà trouvé. */
const MOTS_AU_MOINS = 5;

function brouiller(texte: string): number {
  let h = 2_166_136_261;
  for (let i = 0; i < texte.length; i += 1) h = Math.imul(h ^ texte.charCodeAt(i), 16_777_619);
  h = Math.imul(h ^ (h >>> 15), 2_246_822_507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Combien de lettres deux mots partagent, au début et à la fin : un mot voisin oblige à lire en entier. */
function ressemblance(a: string, b: string): number {
  const court = Math.min(a.length, b.length);
  let debut = 0;
  while (debut < court && a[debut] === b[debut]) debut += 1;
  let fin = 0;
  while (fin < court - debut && a[a.length - 1 - fin] === b[b.length - 1 - fin]) fin += 1;
  return debut + fin;
}

/** Pour chaque étape, les identifiants d'options dans l'ordre des places, `places` au plus. */
export function motsDansLeNoir(
  contenu: ContenuEclair,
  { etapes, demarreMs }: Pick<EtatEclair, 'etapes' | 'demarreMs'>,
  places: number,
): readonly (readonly string[])[] {
  const libelle = new Map(contenu.options.map((o) => [o.id, o.libelle] as const));
  const graine = `${String(demarreMs)}#` + etapes.map((e) => e.ordreOptions.join(',')).join('|');

  const groupes = contenu.consignes.map((consigne, rang) => {
    const siennes = etapes[rang]?.ordreOptions ?? consigne.options;
    const chercheUnSon = libelle.get(consigne.reponse) !== consigne.mot;
    const dejaTrouves = new Set(contenu.consignes.slice(0, rang).map((c) => c.reponse));
    const ecrits = new Set(siennes.map((id) => libelle.get(id)));
    const cle = (id: string): number => brouiller(`${graine}#${String(rang)}#${id}`);

    const ajouts = contenu.options
      .filter((o) => {
        if (siennes.includes(o.id) || ecrits.has(o.libelle)) return false;
        // Jamais une deuxième bonne réponse : ni le mot demandé, ni un son que ce mot porte.
        return chercheUnSon ? !consigne.mot.includes(o.libelle) : o.libelle !== consigne.mot;
      })
      .sort((a, b) =>
        Number(dejaTrouves.has(a.id)) - Number(dejaTrouves.has(b.id)) ||
        ressemblance(b.libelle, consigne.mot) - ressemblance(a.libelle, consigne.mot) ||
        cle(a.id) - cle(b.id))
      .filter((o, i) => siennes.length + i < (dejaTrouves.has(o.id) ? Math.min(places, MOTS_AU_MOINS) : places))
      .map((o) => o.id);

    return [...siennes, ...ajouts];
  });

  // T77 — la règle commune du mélange, sur les places que l'enfant voit. Chaque essai rebrasse tout avec
  // sa propre clé : la partie reprise refait les mêmes essais, et retombe sur les mêmes places.
  let essai = 0;
  return tirerSansMotif(
    () => {
      essai += 1;
      return groupes.map((ids, rang) => {
        const cle = (id: string): number => brouiller(`${graine}#${String(rang)}#${String(essai)}#${id}`);
        return [...ids].sort((a, b) => cle(a) - cle(b));
      });
    },
    (ordres) => motifsDeRangs(ordres.map((ordre, rang) => ordre.indexOf(contenu.consignes[rang]?.reponse ?? ''))),
  );
}
