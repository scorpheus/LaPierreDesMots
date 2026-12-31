/**
 * Les petites choses dessinées du tri (T88) : peintes, posées en fond. Décor pur : rien ici ne se lit ni ne se touche.
 */
import type { ReactElement } from 'react';

import { urlAsset } from '../../api/client.js';

const FRUITS = ['fruit-pomme', 'fruit-poire', 'fruit-prune', 'fruit-orange'] as const;
const LIVRES = ['livre-rouge', 'livre-bleu', 'livre-jaune', 'livre-vert'] as const;
const fond = (nom: string): { readonly backgroundImage: string } => ({ backgroundImage: `url("${urlAsset(`assets/decoupes/${nom}.webp`)}")` });

export function Fruit({ rang }: { readonly rang: number }): ReactElement {
  return <span className="tri-peint tri-peint--fruit" style={fond(FRUITS[rang % FRUITS.length] ?? FRUITS[0])} />;
}

/** Un livre debout sur sa planche, vu par le dos. */
export function LivreRange({ rang }: { readonly rang: number }): ReactElement {
  return <span className="tri-peint tri-peint--livre" style={fond(LIVRES[rang % LIVRES.length] ?? LIVRES[0])} />;
}

/** La caisse et le wagon sont peints. Ce sont des fonds, pas des `<img>` : du décor, rien à y reconnaître (contrat du socle, S4). Une caisse sur trois est plus claire ou plus foncée : le tas se compte. */
export function Caisse({ rang }: { readonly rang: number }): ReactElement {
  return <span className="tri-peint tri-peint--caisse" style={fond('caisse')} data-teinte={String(rang % 3)} />;
}

export function Wagon(): ReactElement {
  return <span className="tri-peint tri-peint--wagon" style={fond('wagon')} />;
}
