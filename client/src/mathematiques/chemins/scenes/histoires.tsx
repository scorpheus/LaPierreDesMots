/** Les petits problèmes : l'histoire se lit en haut, son dessin en barres se complète en dessous. */
import type { ReactElement } from 'react';
import { PREMIER_SCHEMA, calculHistoire, chiffresDe, lignesHistoire, motsClesHistoire, resultatHistoire, schemaChoisi, type ExerciceDe, type Schema } from '@pierre/partage/mathematiques';
import { BLEU, Dessin, Etiquette, GobiSurgit, JAUNE, OR, PARCHEMIN, TRAIT, Txt, imageChemin, serie, type ProprietesScene } from '../dessins.js';

type Bloc = readonly [part: number, texte: string, sorte: 'connu' | 'autre' | 'cherche' | 'suite'];
const FONDS = { connu: '#ffd76e', autre: '#9ed8f5', cherche: JAUNE, suite: '#fff' } as const;
function Rangee({ y, h, l, blocs, t }: { readonly y: number; readonly h: number; readonly l: number; readonly blocs: readonly Bloc[]; readonly t: number }): ReactElement {
  const total = blocs.reduce((s, [p]) => s + p, 0);
  let x = 0;
  return <>{blocs.map(([part, texte, sorte], i) => { const X = x, L = part / total * l; x += L; return <g key={i}><rect x={X} y={y} width={L} height={h} fill={FONDS[sorte]} stroke={sorte === 'cherche' ? OR : TRAIT} strokeWidth="5" {...(sorte === 'cherche' ? { strokeDasharray: '14 9' } : {})} /><Txt x={X + L / 2} y={y + h / 2 + 2} t={t}>{texte}</Txt></g>; })}</>;
}
/**
 * Le dessin en barres de l'école, 640 de large, 176 de haut. Les parts gardent toujours la même
 * largeur : le dessin raconte l'histoire, il ne donne pas la réponse.
 */
export function Barres({ e, schema, trouve = '?', l = 640 }: { readonly e: ExerciceDe<'histoire'>; readonly schema: Schema; readonly trouve?: string; readonly l?: number }): ReactElement {
  const a = String(e.a), b = String(e.b), c = String(e.c ?? ''), t = 54;
  const tout = (texte: string, cherche: boolean, blocs: readonly Bloc[], taille = t): ReactElement => <g>
    <path d={`M0 66V52H${String(l)}V66`} fill="none" stroke={TRAIT} strokeWidth="5" /><Etiquette x={l / 2} y={36} l={150} h={66} t={48} fond={cherche ? JAUNE : '#fff'}>{texte}</Etiquette><Rangee y={74} h={96} l={l} blocs={blocs} t={taille} /></g>;
  switch (schema) {
    case 'ajoute': return tout(trouve, true, [[3, a, 'connu'], [2, b, 'autre']]);
    case 'enleve': return tout(a, false, [[3, trouve, 'cherche'], [2, b, 'autre']]);
    case 'ajoute-deux': return tout(trouve, true, [[3, a, 'connu'], [2, b, 'autre'], [2, c, 'autre']]);
    case 'enleve-deux': return tout(a, false, [[3, trouve, 'cherche'], [2, b, 'autre'], [2, c, 'autre']]);
    case 'paquets': return tout(trouve, true, serie(Math.min(8, e.a), (i): Bloc => [1, b, i % 2 === 0 ? 'connu' : 'autre']), e.a > 6 ? 42 : t);
    case 'partage': return tout(a, false, [[1, b, 'connu'], [1, b, 'autre'], [1, b, 'connu'], [2, '…', 'suite'], [1.4, `${trouve} fois`, 'cherche']], 42);
    // Deux barres l'une sous l'autre : on compare, on n'enlève rien.
    case 'ecart': return <g><Rangee y={6} h={78} l={l} blocs={[[1, a, 'connu']]} t={t} /><Rangee y={92} h={78} l={l} blocs={[[3, b, 'autre'], [2, trouve, 'cherche']]} t={t} /></g>;
    case 'plus': return <g><Rangee y={6} h={78} l={l * 0.45} blocs={[[1, a, 'connu']]} t={t} /><g transform={`translate(${String(l * 0.45 + 24)} 0)`}><Etiquette x={(l * 0.55 - 24) / 2} y={44} l={150} h={66} t={48} fond={JAUNE}>{trouve}</Etiquette></g><Rangee y={92} h={78} l={l} blocs={[[9, a, 'connu'], [11, `+ ${b}`, 'autre']]} t={t} /></g>;
  }
}
/** La vignette d'un schéma dans la réserve. */
export function VignetteSchema({ e, geste }: { readonly e: ExerciceDe<'histoire'>; readonly geste: number }): ReactElement {
  return <svg viewBox="-6 -2 652 180" aria-hidden="true"><Barres e={e} schema={schemaChoisi(geste)!} /></svg>;
}

/** Les mots qui comptent passent en bleu avec l'aide ; la phrase, elle, ne bouge pas. */
function Ligne({ y, texte, t, cles }: { readonly y: number; readonly texte: string; readonly t: number; readonly cles: readonly string[] }): ReactElement {
  const cle = cles.find((mot) => texte.includes(mot)), [avant, ...suite] = cle === undefined ? [texte] : texte.split(cle);
  return <Txt x={350} y={y} t={t}>{avant}{cle === undefined ? null : <><tspan fill={BLEU} textDecoration="underline">{cle}</tspan>{suite.join(cle)}</>}</Txt>;
}
export function SceneHistoire({ e, poses, aide, reussi, gobi }: ProprietesScene<'histoire'>): ReactElement {
  const lignes = lignesHistoire(e), t = Math.min(40, Math.floor(1240 / Math.max(...lignes.map((l) => l.length)))), schema = poses.length === 0 ? null : schemaChoisi(poses[0]!);
  const chiffres = poses.slice(1), taille = chiffresDe(resultatHistoire(e)).length, trouve = chiffres.length === taille ? chiffres.join('') : '?';
  return (
    <Dessin l={700} h={520} nom="Une histoire">
      <rect x="4" y="4" width="692" height="232" rx="26" fill={PARCHEMIN} stroke={TRAIT} strokeWidth="6" />
      {lignes.map((texte, i) => <Ligne key={texte} y={54 + i * 66} texte={texte} t={t} cles={aide > 0 ? motsClesHistoire(e) : []} />)}
      <rect x="4" y="248" width="692" height="268" rx="26" fill="#fff" stroke={TRAIT} strokeWidth="6" />
      {schema === null ? <><image href={gobi} x="150" y="292" width="180" height="180" /><image href={imageChemin('filou')} x="380" y="278" width="156" height="200" /></>
        : <><g transform="translate(30 262)" className="chemin-schema"><Barres e={e} schema={schema} trouve={trouve} /></g>
          {serie(taille, (i) => { const etat = i < chiffres.length ? 'ok' : i === chiffres.length ? 'ici' : 'vide';
            return <Etiquette key={i} x={350 + (i - (taille - 1) / 2) * 76 + (aide > 0 ? 150 : 0)} y={476} l={66} h={62} t={48} fond={etat === 'ok' ? '#d5f7e7' : etat === 'ici' ? JAUNE : '#fff'}>{chiffres[i] ?? ''}</Etiquette>; })}
          {aide === 0 ? null : <Txt x={220} y={478} t={44} fond={BLEU}>{calculHistoire(e)}</Txt>}</>}
      {reussi ? <GobiSurgit x={626} y={476} t={84} /> : null}
    </Dessin>
  );
}
export const estUnSchema = (geste: number | null): boolean => geste !== null && geste >= PREMIER_SCHEMA;
