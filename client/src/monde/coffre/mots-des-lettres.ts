/**
 * Trois mots à lire pour chaque lettre du coffre (T70, maquette « Le coffre » validée le 23 déc.
 * 2026) : une lettre gagnée sert à lire. Entre crochets, la lettre qui se voit dans le mot.
 *
 * Les mots viennent du socle phonologique relu (`scripts/generer-phonologie.mjs`) ou des exercices
 * livrés ; `tests/unitaires/coffre-mots-des-lettres.test.ts` le vérifie et nomme les exceptions.
 */
export const MOTS_DES_LETTRES: Readonly<Record<string, readonly [string, string, string]>> = {
  a: ['ch[a]t', 's[a]c', 'l[a]v[a]bo'],
  e: ['p[e]tit', 'ch[e]val', 'r[e]nard'],
  i: ['l[i]t', 'n[i]d', 'am[i]'],
  o: ['m[o]t[o]', 'vél[o]', 'd[o]min[o]'],
  u: ['l[u]ne', 'j[u]pe', 'tort[u]e'],
  b: ['ro[b]e', '[b]é[b]é', '[b]alle'],
  d: ['[d]os', 'sala[d]e', '[d]ent'],
  p: ['[p]oule', 'la[p]in', 'ta[p]is'],
  q: ['[q]uatre', 'co[q]', 'musi[q]ue'],
  t: ['[t]apis', 'mo[t]o', '[t]or[t]ue'],
  on: ['p[on]t', 'mout[on]', 'ball[on]'],
  an: ['m[an]teau', 'or[an]ge', 'g[an]t'],
  in: ['lap[in]', 'sap[in]', 'jard[in]'],
  ou: ['l[ou]p', 'p[ou]le', 'r[ou]ge'],
  oi: ['r[oi]', '[oi]seau', 'ét[oi]le'],
  s: ['[s]oleil', '[s]ac', '[s]ouri[s]'],
  x: ['deu[x]', 'di[x]', 'noi[x]'],
  er: ['jou[er]', 'mang[er]', 'pani[er]'],
  ent: ['ils jou[ent]', 'ils mang[ent]', 'ils parl[ent]'],
  ez: ['n[ez]', 'ch[ez]', 'vous jou[ez]'],
  eau: ['[eau]', 'bat[eau]', 'gât[eau]'],
  ill: ['f[ill]e', 'b[ill]e', 'fam[ill]e'],
  gn: ['monta[gn]e', 'li[gn]e', 'a[gn]eau'],
  ph: ['[ph]oto', '[ph]are', 'élé[ph]ant'],
  ch: ['[ch]at', 'va[ch]e', 'mou[ch]e']
};

export interface MorceauDeMot {
  readonly texte: string;
  /** Vrai pour la lettre que la case fait lire. */
  readonly lettre: boolean;
}

/** « ch[a]t » : le mot en morceaux, la lettre marquée. */
export function morceauxDuMot(mot: string): readonly MorceauDeMot[] {
  return mot
    .split(/[[\]]/u)
    .map((texte, rang) => ({ texte, lettre: rang % 2 === 1 }))
    .filter((morceau) => morceau.texte !== '');
}
