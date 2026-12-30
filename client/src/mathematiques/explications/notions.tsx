/**
 * « C'EST QUOI ? » — les techniques des maths, expliquées à part des exercices (demande du parent, 30 déc. 2026).
 *
 * Pas un cours : deux ou trois dessins, une phrase chacun, pour l'enfant. `grands` s'adresse à l'adulte à côté :
 * comment le dire à voix haute, et ce qui change avec la façon dont il l'a appris lui-même.
 */
import type { ReactElement, ReactNode } from 'react';
import type { ExerciceChemin } from '@pierre/partage/mathematiques';
import { Aiguille, Aiguilles, BLEU, BLEU_CLAIR, Boite, Cadran, CadresDeDix, Fraction, JAUNE, PECHE, Piece, TRAIT, Tarte, Txt, VERT, serie } from '../chemins/dessins.js';

export type CodeNotion = 'pairs' | 'dix' | 'retenue' | 'soustraction' | 'casser' | 'centaine' | 'comparer' | 'fois' | 'partage' | 'fraction'
  | 'monnaie' | 'heure' | 'metre' | 'tour' | 'angle' | 'miroir' | 'faces' | 'histoire';
export interface Etape { readonly dessin: ReactElement; readonly texte: string }
export interface Notion { readonly code: CodeNotion; readonly nom: string; readonly titre: string; readonly signe: string; readonly etapes: readonly Etape[]; readonly grands: string }

const ORANGE = '#b34700';
const Vue = ({ children }: { readonly children: ReactNode }): ReactElement => <svg viewBox="0 -10 360 240" aria-hidden="true" focusable="false">{children}</svg>;
const G = ({ x, y, t = 1, children }: { readonly x: number; readonly y: number; readonly t?: number; readonly children: ReactNode }): ReactElement => <g transform={`translate(${String(x)} ${String(y)}) scale(${String(t)})`}>{children}</g>;

/** Un cube vaut 1, une barre 10, une plaque 100 : les mêmes que dans la soustraction du jeu. */
function Cube({ x, y, fond = '#ffc93c', ote = false }: { readonly x: number; readonly y: number; readonly fond?: string; readonly ote?: boolean }): ReactElement {
  return <g><rect x={x} y={y} width="22" height="22" rx="4" fill={ote ? '#fff' : fond} stroke={ote ? '#8e97a8' : TRAIT} strokeWidth="3" {...(ote ? { strokeDasharray: '5 4' } : {})} />
    {ote ? <path d={`M${String(x - 2)} ${String(y + 24)}L${String(x + 24)} ${String(y - 2)}`} stroke="#d1382c" strokeWidth="4" strokeLinecap="round" /> : null}</g>;
}
const Barre = ({ x, y, fond = '#ffc93c' }: { readonly x: number; readonly y: number; readonly fond?: string }): ReactElement => <g><rect x={x} y={y} width="17" height="130" rx="4" fill={fond} stroke={TRAIT} strokeWidth="3" />{serie(9, (i) => <path key={i} d={`M${String(x)} ${String(y + 13 * (i + 1))}h17`} stroke={TRAIT} strokeWidth="1.500" />)}</g>;
const Cubes = ({ n, x, y, par = 4, otes = 0, neufs = 0 }: { readonly n: number; readonly x: number; readonly y: number; readonly par?: number; readonly otes?: number; readonly neufs?: number }): ReactElement =>
  <>{serie(n, (i) => <Cube key={i} x={x + i % par * 28} y={y + Math.floor(i / par) * 28} ote={i >= n - otes} {...(i >= n - neufs ? { fond: '#ff9f45' } : {})} />)}</>;
const Pomme = ({ x, y, ote = false }: { readonly x: number; readonly y: number; readonly ote?: boolean }): ReactElement => <G x={x} y={y}><g opacity={ote ? 0.35 : 1}><path d="M0-12C-12-22-26-10-22 6C-19 20-7 24 0 19C7 24 19 20 22 6C26-10 12-22 0-12Z" fill="#e5493a" stroke={TRAIT} strokeWidth="3" /><path d="M0-12Q0-22 6-26" fill="none" stroke="#6b4423" strokeWidth="4" strokeLinecap="round" /><path d="M4-20Q14-28 20-20Q12-13 4-20Z" fill="#6db544" stroke={TRAIT} strokeWidth="2" /></g>
  {ote ? <path d="M-22 22L22-20" stroke="#d1382c" strokeWidth="5" strokeLinecap="round" /> : null}</G>;
const Sac = ({ x, y, pommes }: { readonly x: number; readonly y: number; readonly pommes: number }): ReactElement => <g><rect x={x} y={y} width="96" height="104" rx="22" fill="#f1dfb9" stroke={TRAIT} strokeWidth="4" />{serie(pommes, (i) => <G key={i} x={x + 27 + i % 2 * 42} y={y + 32 + Math.floor(i / 2) * 44} t={.72}><Pomme x={0} y={0} /></G>)}</g>;
const Fleche = ({ de, a, y = 0 }: { readonly de: readonly [number, number]; readonly a: readonly [number, number]; readonly y?: number }): ReactElement => <path d={`M${String(de[0])} ${String(de[1])}Q${String((de[0] + a[0]) / 2)} ${String(Math.min(de[1], a[1]) - 34 - y)} ${String(a[0])} ${String(a[1])}m-13-6l13 6l3-14`} fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />;
const Fini = ({ children, y = 196 }: { readonly children: ReactNode; readonly y?: number }): ReactElement => <Txt x={180} y={y} t={String(children).length > 17 ? 26 : 34}>{children}</Txt>;
/** Une opération écrite en colonnes ; `haut` : ce qu'on écrit au-dessus de chaque colonne. */
function Pose({ x, a, signe, b, r, haut, barres = false }: { readonly x: number; readonly a: string; readonly signe: '+' | '−'; readonly b: string; readonly r?: string; readonly haut?: readonly [string, string]; readonly barres?: boolean }): ReactElement {
  const X = [x + 46, x + 90] as const;
  return <g>{haut === undefined ? null : X.map((cx, i) => <Txt key={cx} x={cx} y={24} t={28} fond={ORANGE}>{haut[i]}</Txt>)}
    {X.map((cx, i) => <g key={cx}><Txt x={cx} y={64} t={44}>{a[i]}</Txt><Txt x={cx} y={114} t={44}>{b[i]}</Txt>{barres ? <path d={`M${String(cx - 16)} 78L${String(cx + 16)} 48`} stroke="#e8740c" strokeWidth="5" strokeLinecap="round" /> : null}{r === undefined ? null : <Txt x={cx} y={176} t={44} fond="#0f6b46">{r[i]}</Txt>}</g>)}
    <Txt x={x - 2} y={114} t={38}>{signe}</Txt><path d={`M${String(x - 14)} 144H${String(x + 114)}`} stroke={TRAIT} strokeWidth="5" strokeLinecap="round" /></g>;
}
const COPAINS = ['#ffc93c', '#2fa8e0', '#ff9f45', '#8be3bb'] as const;
const Ronds = ({ n }: { readonly n: number }): ReactElement => <>{serie(Math.ceil(n / 2), (i) => { const x = 60 + i * 80, seul = i * 2 + 1 === n; return <g key={i}><rect x={x - 27} y="22" width="54" height="118" rx="27" fill={seul ? '#fff' : BLEU_CLAIR} stroke={seul ? '#e79a00' : BLEU} strokeWidth="4" {...(seul ? { strokeDasharray: '9 7' } : {})} />
  <circle cx={x} cy="52" r="19" fill={COPAINS[i]} stroke={TRAIT} strokeWidth="3.500" />{seul ? null : <circle cx={x} cy="110" r="19" fill={COPAINS[i]} stroke={TRAIT} strokeWidth="3.500" />}</g>; })}</>;
const Chemin10 = ({ pas }: { readonly pas: readonly (readonly [number, number, string])[] }): ReactElement => { const x = (n: number): number => 30 + (n - 7) * 43; return <g><path d="M14 130H346" stroke={TRAIT} strokeWidth="5" strokeLinecap="round" />
  {serie(8, (i) => <g key={i}><path d={`M${String(x(i + 7))} 120v20`} stroke={TRAIT} strokeWidth="4" /><Txt x={x(i + 7)} y={162} t={i + 7 === 10 ? 34 : 26} fond={i + 7 === 10 ? ORANGE : TRAIT}>{i + 7}</Txt></g>)}
  {pas.map(([de, a, nom]) => <g key={de}><Fleche de={[x(de), 114]} a={[x(a), 114]} y={18} /><Txt x={(x(de) + x(a)) / 2} y={42} t={32} fond={ORANGE}>{nom}</Txt></g>)}</g>; };
const Coin = ({ x, y, ouverture, couleur = BLEU }: { readonly x: number; readonly y: number; readonly ouverture: number; readonly couleur?: string }): ReactElement => { const a = -ouverture * Math.PI / 180; return <path d={`M${String(x + 105 * Math.cos(a))} ${String(y + 105 * Math.sin(a))}L${String(x)} ${String(y)}H${String(x + 110)}`} fill="none" stroke={couleur} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />; };
const Billes = ({ n, x, y, par }: { readonly n: number; readonly x: number; readonly y: number; readonly par: number }): ReactElement => <>{serie(n, (i) => <circle key={i} cx={x + i % par * 25} cy={y + Math.floor(i / par) * 25} r="10" fill="#2fa8e0" stroke={TRAIT} strokeWidth="3" />)}</>;

export const NOTIONS: readonly Notion[] = [
  { code: 'pairs', nom: 'Pair et impair', titre: 'C’est quoi, pair et impair ?', signe: '2·4·6', etapes: [
    { dessin: <Vue><Ronds n={8} /><Fini y={180}>8 : pair</Fini></Vue>, texte: 'Mets-les deux par deux. Il ne reste personne : 8 est pair.' },
    { dessin: <Vue><Ronds n={7} /><Fini y={180}>7 : impair</Fini></Vue>, texte: 'Ici, il en reste un tout seul : 7 est impair.' },
    { dessin: <Vue><rect x="190" y="14" width="56" height="78" rx="14" fill={JAUNE} stroke={ORANGE} strokeWidth="5" /><Txt x={164} y={54} t={70}>3</Txt><Txt x={218} y={54} t={70}>6</Txt><Txt x={180} y={130} t={30} fond="#0f6b46">0 2 4 6 8 : pair</Txt><Txt x={180} y={180} t={30} fond={ORANGE}>1 3 5 7 9 : impair</Txt></Vue>, texte: 'Pour un grand nombre, regarde seulement la fin.' }],
    grands: 'Fais-le avec des chaussettes ou des billes : on les met par deux, et s’il en reste une seule, le nombre est impair. Pour 36, seul le 6 compte, parce que les dizaines vont toujours deux par deux.' },
  { code: 'soustraction', nom: 'La soustraction', titre: 'C’est quoi, une soustraction ?', signe: '−', etapes: [
    { dessin: <Vue>{serie(8, (i) => <Pomme key={i} x={54 + i % 4 * 84} y={44 + Math.floor(i / 4) * 70} ote={i > 4} />)}<Fini>8 − 3 = 5</Fini></Vue>, texte: 'J’ai 8 pommes. J’en mange 3. Il en reste 5.' },
    { dessin: <Vue><rect x="24" y="22" width="312" height="44" rx="8" fill="#ffc93c" stroke={TRAIT} strokeWidth="4" /><Txt x={180} y={46} t={30}>8</Txt><rect x="24" y="84" width="117" height="44" rx="8" fill="#2fa8e0" stroke={TRAIT} strokeWidth="4" /><Txt x={82} y={108} t={30}>3</Txt><rect x="146" y="84" width="190" height="44" rx="8" fill="#fff" stroke={ORANGE} strokeWidth="4" strokeDasharray="10 7" /><Txt x={241} y={108} t={30} fond={ORANGE}>5</Txt><Fini y={176}>8 − 3 = 5</Fini></Vue>, texte: 'J’ai 3 billes, tu en as 8. Tu en as 5 de plus que moi. C’est aussi 8 − 3.' },
    { dessin: <Vue><Txt x={180} y={62} t={44}>8 − 3 = 5</Txt><path d="M180 92v32m-13-12l13 13l13-13" fill="none" stroke={ORANGE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><Txt x={180} y={162} t={44} fond="#0f6b46">5 + 3 = 8</Txt></Vue>, texte: 'Pour savoir si c’est juste, fais une addition.' }],
    grands: 'La soustraction répond à deux questions : « combien il en reste ? » et « combien de plus ? ». Pour 52 − 48, il est donc plus facile d’avancer de 48 à 52 que d’en enlever 48.' },
  { code: 'casser', nom: 'Casser une dizaine', titre: 'C’est quoi, casser une dizaine ?', signe: '10→', etapes: [
    { dessin: <Vue><Pose x={28} a="52" signe="−" b="27" />{serie(5, (i) => <Barre key={i} x={176 + i * 22} y={24} />)}<Cubes n={2} x={296} y={132} par={2} /></Vue>, texte: 'J’ai 2 cubes. Je ne peux pas en enlever 7.' },
    { dessin: <Vue><Pose x={28} a="52" signe="−" b="27" haut={['4', '12']} barres />{serie(4, (i) => <Barre key={i} x={168 + i * 21} y={24} />)}<Cubes n={12} x={262} y={24} par={3} neufs={10} /></Vue>, texte: 'Je casse une barre : elle donne 10 cubes. 5 devient 4, et 2 devient 12.' },
    { dessin: <Vue><Pose x={28} a="52" signe="−" b="27" r="25" haut={['4', '12']} barres /><Txt x={258} y={64} t={32}>12 − 7 = 5</Txt><Txt x={258} y={114} t={32}>4 − 2 = 2</Txt></Vue>, texte: 'Maintenant, je peux : 12 − 7, puis 4 − 2. Il reste 25.' }],
    grands: 'À dire à voix haute : « 2 moins 7, je ne peux pas. Je casse une dizaine. J’ai 12 unités, et il me reste 4 dizaines. » Tu as peut-être appris autrement, avec un petit 1 ajouté en bas (« je retiens 1 ») : le résultat est le même, mais mélanger les deux embrouille. Si le cahier d’école montre une autre façon, garde celle du cahier.' },
  { code: 'retenue', nom: 'La retenue', titre: 'C’est quoi, une retenue ?', signe: '+1', etapes: [
    { dessin: <Vue><Pose x={28} a="27" signe="+" b="15" /><Cubes n={7} x={180} y={30} par={5} /><Cubes n={5} x={180} y={104} par={5} neufs={5} /><Txt x={250} y={164} t={32}>7 + 5 = 12</Txt></Vue>, texte: 'D’abord les cubes. 7 et 5, ça fait 12.' },
    { dessin: <Vue><Cubes n={10} x={20} y={56} par={5} /><path d="M172 84h40m-14-13l14 13l-14 13" fill="none" stroke={ORANGE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><Barre x={234} y={20} fond="#ff9f45" /><Cubes n={2} x={276} y={98} par={2} /><Fini>12 = 10 + 2</Fini></Vue>, texte: 'Avec 10 cubes, je fais une barre. Il reste 2 cubes.' },
    { dessin: <Vue><Pose x={28} a="27" signe="+" b="15" r="42" haut={['1', '']} /><Txt x={258} y={86} t={26}>1 + 2 + 1 = 4</Txt></Vue>, texte: 'J’écris 2. La barre va avec les autres barres : c’est le petit 1.' }],
    grands: 'Le petit 1 n’est pas un « truc » : c’est une vraie dizaine, faite avec dix unités. L’erreur la plus fréquente est d’écrire 12 en bas, ou d’oublier le 1. Demande : « où est passée la barre que tu as faite ? »' },
  { code: 'dix', nom: 'Passer par 10', titre: 'C’est quoi, passer par 10 ?', signe: '8+5', etapes: [
    { dessin: <Vue><G x={46} y={24} t={1.200}><CadresDeDix x={0} y={0} t={40} marques={[...serie(8, () => 'a' as const)]} /></G><Fini y={180}>8 + 5</Fini></Vue>, texte: 'J’ai 8. Il en manque 2 pour faire 10.' },
    { dessin: <Vue><Chemin10 pas={[[8, 10, '+ 2'], [10, 13, '+ 3']]} /><Txt x={180} y={197} t={28}>5, c’est 2 et 3</Txt></Vue>, texte: 'J’avance de 2 pour aller à 10. Puis encore de 3.' },
    { dessin: <Vue><G x={14} y={34} t={.76}><CadresDeDix x={0} y={0} t={39} marques={[...serie(8, () => 'a' as const), ...serie(5, () => 'b' as const)]} /></G><Fini y={164}>8 + 5 = 13</Fini></Vue>, texte: '10 et 3, c’est facile : ça fait 13.' }],
    grands: 'Tout le calcul de tête du CE1 repose là-dessus. Il faut connaître les paires qui font 10 : 9 et 1, 8 et 2, 7 et 3, 6 et 4, 5 et 5. Avec les doigts : « 8, combien pour aller à 10 ? »' },
  { code: 'centaine', nom: 'Unité, dizaine, centaine', titre: 'C’est quoi, une dizaine ?', signe: '100', etapes: [
    { dessin: <Vue><Cubes n={10} x={24} y={56} par={5} /><Txt x={196} y={82} t={44}>=</Txt><Barre x={252} y={18} /><Fini>10 unités = 1 dizaine</Fini></Vue>, texte: '10 cubes font une barre. C’est une dizaine.' },
    { dessin: <Vue>{serie(10, (i) => <G key={i} x={18 + i * 14} y={18} t={.96}><Barre x={0} y={0} /></G>)}<Txt x={194} y={82} t={44}>=</Txt><rect x="222" y="18" width="126" height="126" rx="6" fill="#ffc93c" stroke={TRAIT} strokeWidth="4" />{serie(9, (i) => <path key={i} d={`M${String(222 + 12.6 * (i + 1))} 18v126M222 ${String(18 + 12.6 * (i + 1))}h126`} stroke={TRAIT} strokeWidth="1.200" />)}<Fini>10 dizaines = 1 centaine</Fini></Vue>, texte: '10 barres font un grand carré. C’est une centaine.' },
    { dessin: <Vue>{([[2, 'centaines', '#f6b9a8'], [4, 'dizaines', JAUNE], [3, 'unités', BLEU_CLAIR]] as const).map(([n, nom, fond], i) => <g key={nom}><Boite x={14 + i * 113} y={24} l={106} h={134} fond={fond} /><Txt x={67 + i * 113} y={76} t={64}>{n}</Txt><Txt x={67 + i * 113} y={134} t={20}>{nom}</Txt></g>)}<Fini>200 + 40 + 3</Fini></Vue>, texte: 'Dans 243, chaque chiffre a sa place.' }],
    grands: 'Le même chiffre ne vaut pas la même chose selon sa place : dans 243, le 4 vaut 40. Pour les pièges comme 307, demande : « combien de barres toutes seules ? » Zéro, et il faut l’écrire.' },
  { code: 'comparer', nom: 'Le plus grand nombre', titre: 'Quel nombre est le plus grand ?', signe: '1·2·3', etapes: [
    { dessin: <Vue><Txt x={180} y={54} t={56}>98</Txt><Txt x={180} y={126} t={56} fond="#0f6b46">305</Txt><Fini>{'98 < 305'}</Fini></Vue>, texte: 'Compte les chiffres. 305 a trois chiffres : c’est le plus grand.' },
    { dessin: <Vue><rect x="106" y="20" width="46" height="132" rx="12" fill={JAUNE} stroke={ORANGE} strokeWidth="4" />{([['4', '2', '7'], ['3', '9', '8']] as const).map((n, i) => n.map((c, j) => <Txt key={`${String(i)}${String(j)}`} x={129 + j * 50} y={54 + i * 66} t={54} fond={i === 0 ? '#0f6b46' : TRAIT}>{c}</Txt>))}<Fini>{'427 > 398'}</Fini></Vue>, texte: 'Le même nombre de chiffres ? Regarde d’abord les centaines. 4 est plus grand que 3.' },
    { dessin: <Vue><rect x="156" y="20" width="46" height="132" rx="12" fill={JAUNE} stroke={ORANGE} strokeWidth="4" />{([['5', '3', '8'], ['5', '6', '1']] as const).map((n, i) => n.map((c, j) => <Txt key={`${String(i)}${String(j)}`} x={129 + j * 50} y={54 + i * 66} t={54} fond={i === 1 ? '#0f6b46' : TRAIT}>{c}</Txt>))}<Fini>{'538 < 561'}</Fini></Vue>, texte: 'Les centaines sont pareilles ? Regarde les dizaines.' }],
    grands: 'L’erreur classique est de croire que 398 est plus grand parce qu’il contient un 9 et un 8. On lit toujours de gauche à droite, et on s’arrête au premier chiffre différent. Le signe s’ouvre du côté du plus grand.' },
  { code: 'fois', nom: 'La multiplication', titre: 'C’est quoi, une multiplication ?', signe: '×', etapes: [
    { dessin: <Vue>{serie(3, (i) => <Sac key={i} x={20 + i * 112} y={22} pommes={4} />)}<Fini y={174}>4 + 4 + 4 = 12</Fini></Vue>, texte: 'J’ai 3 sacs. Il y a 4 pommes dans chaque sac.' },
    { dessin: <Vue><Txt x={180} y={74} t={56}>3 × 4 = 12</Txt><Fini y={158}>3 fois 4</Fini></Vue>, texte: 'C’est plus court à écrire. On dit : 3 fois 4.' },
    { dessin: <Vue>{serie(12, (i) => <circle key={i} cx={36 + i % 4 * 34} cy={40 + Math.floor(i / 4) * 34} r="13" fill="#e5493a" stroke={TRAIT} strokeWidth="3" />)}{serie(12, (i) => <circle key={i} cx={240 + i % 3 * 34} cy={24 + Math.floor(i / 3) * 34} r="13" fill="#e5493a" stroke={TRAIT} strokeWidth="3" />)}<Fini y={184}>3 × 4 = 4 × 3</Fini></Vue>, texte: '3 fois 4 ou 4 fois 3 : c’est pareil !' }],
    grands: 'Avant d’apprendre les tables par cœur, il faut voir des paquets tous pareils. Cherchez-en à la maison : les œufs (2 rangées de 6), les yaourts, les roues des voitures. Une table oubliée se retrouve toujours en ajoutant.' },
  { code: 'partage', nom: 'Partager', titre: 'C’est quoi, partager ?', signe: '1·1·1', etapes: [
    { dessin: <Vue><Billes n={12} x={108} y={22} par={6} />{serie(3, (i) => <g key={i}><rect x={24 + i * 110} y="78" width="92" height="76" rx="18" fill="#fff" stroke={TRAIT} strokeWidth="4" /><Billes n={4} x={57 + i * 110} y={104} par={2} /></g>)}<Fini>4 pour chacun</Fini></Vue>, texte: '12 billes pour 3 amis. Tout le monde a la même chose.' },
    { dessin: <Vue>{serie(3, (i) => <g key={i}><rect x={16 + i * 113} y="44" width="102" height="62" rx="8" fill="#d8a566" stroke={TRAIT} strokeWidth="4" /><rect x={24 + i * 113} y="52" width="86" height="46" rx="6" fill="#fff5dd" /><Billes n={4} x={55 + i * 113} y={63} par={2} /></g>)}<Fini y={156}>3 boîtes de 4</Fini></Vue>, texte: 'Je peux aussi faire des paquets de 4. J’en fais 3.' },
    { dessin: <Vue><Billes n={13} x={42} y={52} par={12} /><circle cx="42" cy="77" r="17" fill="none" stroke={ORANGE} strokeWidth="4" strokeDasharray="7 5" /><Fini y={156}>13 : il en reste 1</Fini></Vue>, texte: 'Avec 13 billes, il en reste une. On la garde à part.' }],
    grands: 'Deux questions se ressemblent : « combien pour chacun ? » et « combien de paquets ? ». Avec de vrais objets, on distribue un par un, puis on compte. Le reste est toujours plus petit que le nombre de parts.' },
  { code: 'fraction', nom: 'Les parts d’une tarte', titre: 'C’est quoi, un quart ?', signe: '1/4', etapes: [
    { dessin: <Vue><G x={120} y={110} t={.98}><Tarte total={4} couleur={(i) => (i === 0 ? '#ff9f45' : '#fff')} /></G><Fraction x={286} y={106} haut={1} bas={4} t={62} /></Vue>, texte: 'Je coupe la tarte en 4 parts égales. Une part, c’est un quart.' },
    { dessin: <Vue><G x={90} y={110} t={.82}><Tarte total={4} couleur={(i) => (i < 3 ? '#ff9f45' : '#fff')} /></G><Fraction x={218} y={108} haut={3} bas={4} t={60} /><Txt x={298} y={68} t={21} fond={ORANGE}>3 parts</Txt><Txt x={298} y={148} t={21} fond={BLEU}>sur 4</Txt></Vue>, texte: 'En bas : toutes les parts. En haut : les parts que je prends.' },
    { dessin: <Vue>{([[2, 66], [4, 180], [8, 294]] as const).map(([n, x]) => <g key={n}><G x={x} y={70} t={.54}><Tarte total={n} couleur={(i) => (i === 0 ? '#ff9f45' : '#fff')} /></G><Fraction x={x} y={168} haut={1} bas={n} t={34} /></g>)}</Vue>, texte: 'Plus je coupe de parts, plus elles sont petites.' }],
    grands: 'Le piège : croire que 1/8 est plus grand que 1/4, parce que 8 est plus grand que 4. Coupe une vraie crêpe en 4 puis en 8, et demande quelle part il ou elle préfère. Et les parts doivent être égales, sinon ce n’est pas un quart.' },
  { code: 'monnaie', nom: 'Rendre la monnaie', titre: 'C’est quoi, rendre la monnaie ?', signe: '€', etapes: [
    { dessin: <Vue><rect x="24" y="44" width="122" height="78" rx="14" fill="#fff" stroke={TRAIT} strokeWidth="4" /><Txt x={85} y={84} t={46}>7 €</Txt><G x={260} y={82} t={1.020}><Piece c={1000} /></G><Fini>7 € et 10 €</Fini></Vue>, texte: 'Le jeu coûte 7 euros. Je donne 10 euros : c’est trop.' },
    { dessin: <Vue><path d="M30 130H330" stroke={TRAIT} strokeWidth="5" strokeLinecap="round" />{([7, 8, 10] as const).map((n) => <g key={n}><path d={`M${String(60 + (n - 7) * 80)} 120v20`} stroke={TRAIT} strokeWidth="4" /><Txt x={60 + (n - 7) * 80} y={166} t={30}>{n}</Txt></g>)}<Fleche de={[60, 114]} a={[140, 114]} /><Fleche de={[140, 114]} a={[300, 114]} y={14} /><G x={100} y={44} t={.62}><Piece c={100} /></G><G x={220} y={36} t={.62}><Piece c={200} /></G></Vue>, texte: 'Je pars de 7 et j’avance jusqu’à 10.' },
    { dessin: <Vue><G x={124} y={82}><Piece c={100} /></G><G x={236} y={82}><Piece c={200} /></G><Fini y={178}>1 € + 2 € = 3 €</Fini></Vue>, texte: 'Ces pièces sont pour moi : on me rend 3 euros.' }],
    grands: 'C’est ainsi que font les marchands : ils ne calculent pas 10 − 7, ils complètent le prix jusqu’à la somme donnée. Joue à la marchande avec de vraies pièces, c’est le meilleur entraînement.' },
  { code: 'heure', nom: 'Lire l’heure', titre: 'Comment lire l’heure ?', signe: '3 h', etapes: [
    { dessin: <Vue><G x={180} y={104} t={.43}><Cadran><Aiguille angle={90} longueur={104} epaisseur={22} couleur={TRAIT} /><Aiguille angle={0} longueur={158} epaisseur={11} couleur="#b9c4d0" /></Cadran></G></Vue>, texte: 'La petite aiguille montre l’heure. Ici, elle est sur 3.' },
    { dessin: <Vue><G x={180} y={104} t={.43}><Cadran><Aiguilles instant={210} /></Cadran></G></Vue>, texte: 'La grande aiguille est en bas, sur 6 : il est 3 heures et demie.' },
    { dessin: <Vue><G x={180} y={104} t={.43}><Cadran nombre={(n, x, y) => <Txt x={x} y={y} t={42} fond={BLEU}>{n * 5}</Txt>}><Aiguille angle={120} longueur={158} epaisseur={13} couleur={BLEU} /></Cadran></G></Vue>, texte: 'Pour les minutes, compte de 5 en 5. Sur 4, ça fait 20 minutes.' }],
    grands: 'Les mots « petite » et « grande » se mélangent facilement : la petite, c’est l’heure, elle est lente. À 3 heures et demie, elle est entre 3 et 4 : l’heure est celle qu’elle vient de passer. Une vraie pendule qu’on tourne à la main aide beaucoup.' },
  { code: 'metre', nom: 'Mètre et centimètre', titre: 'C’est quoi, un mètre ?', signe: 'cm', etapes: [
    { dessin: <Vue><rect x="24" y="96" width="312" height="50" rx="6" fill="#ffe08a" stroke={TRAIT} strokeWidth="4" />{serie(11, (i) => <g key={i}><path d={`M${String(36 + i * 28)} 96v${i % 5 === 0 ? '22' : '15'}`} stroke={TRAIT} strokeWidth="3" /><Txt x={36 + i * 28} y={132} t={16}>{i}</Txt></g>)}<path d="M36 78h28" stroke={ORANGE} strokeWidth="8" strokeLinecap="round" /><Txt x={64} y={46} t={32} fond={ORANGE}>1 cm</Txt></Vue>, texte: 'Un centimètre, c’est petit : à peu près ton doigt.' },
    { dessin: <Vue><rect x="60" y="18" width="120" height="176" rx="6" fill="#c98d52" stroke={TRAIT} strokeWidth="5" /><circle cx="162" cy="108" r="7" fill="#ffc93c" stroke={TRAIT} strokeWidth="3" /><path d="M210 108V194M200 108h20M200 194h20" stroke={ORANGE} strokeWidth="6" strokeLinecap="round" /><Txt x={280} y={152} t={34} fond={ORANGE}>1 m</Txt></Vue>, texte: 'Un mètre, c’est grand : du sol à la poignée de la porte.' },
    { dessin: <Vue><Txt x={180} y={66} t={42}>1 m = 100 cm</Txt><Txt x={180} y={146} t={30}>2 m 35 cm = 235 cm</Txt></Vue>, texte: 'Dans un mètre, il y a 100 centimètres.' }],
    grands: 'Faites chercher des repères à la maison : un grand pas fait à peu près un mètre, une règle d’école fait 20 ou 30 cm. Avec la règle, on part de 0 et non du bord ni de 1 : c’est l’erreur la plus courante.' },
  { code: 'tour', nom: 'Faire le tour', titre: 'C’est quoi, le tour d’un champ ?', signe: '⟳', etapes: [
    { dessin: <Vue><rect x="86" y="42" width="188" height="104" fill="#bfe39a" stroke={ORANGE} strokeWidth="9" strokeDasharray="16 10" /><Txt x={180} y={20} t={28}>5 m</Txt><Txt x={180} y={172} t={28}>5 m</Txt><Txt x={50} y={94} t={28}>3 m</Txt><Txt x={312} y={94} t={28}>3 m</Txt></Vue>, texte: 'Je marche tout autour du champ, et je reviens au début.' },
    { dessin: <Vue><Txt x={180} y={70} t={38}>5 + 3 + 5 + 3</Txt><Fini y={142}>= 16 m</Fini></Vue>, texte: 'J’ajoute les quatre côtés. Le tour mesure 16 mètres.' }],
    grands: 'Ce tour s’appelle le périmètre, un mot du CE2. Une ficelle posée autour d’un livre, puis dépliée le long d’une règle, le fait comprendre d’un coup. L’oubli fréquent : n’ajouter que les deux côtés dont la mesure est écrite.' },
  { code: 'angle', nom: 'L’angle droit', titre: 'C’est quoi, un angle droit ?', signe: '∟', etapes: [
    { dessin: <Vue><Coin x={30} y={160} ouverture={48} /><Coin x={208} y={160} ouverture={122} /></Vue>, texte: 'Un angle, c’est un coin. Il peut être petit ou grand.' },
    { dessin: <Vue><rect x="96" y="22" width="190" height="140" fill="#fff" stroke={TRAIT} strokeWidth="5" /><path d="M96 134h28v28" fill="none" stroke={ORANGE} strokeWidth="7" /></Vue>, texte: 'L’angle droit, c’est le coin d’une feuille.' },
    { dessin: <Vue><path d="M100 180L100 44L216 180Z" fill="#8be3bbcc" stroke={TRAIT} strokeWidth="4" /><path d="M92 28V188H296" fill="none" stroke={BLEU} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d="M96 158h26v26" fill="none" stroke={ORANGE} strokeWidth="6" /></Vue>, texte: 'Pose le coin de ta feuille dessus. Pas de trou ? Il est droit.' }],
    grands: 'Une feuille pliée en deux, puis encore en deux bien bord à bord, fait une très bonne équerre. Attention : un angle droit peut être tourné dans tous les sens, il reste droit même penché.' },
  { code: 'miroir', nom: 'Le miroir', titre: 'C’est quoi, un dessin en miroir ?', signe: '◧', etapes: [
    { dessin: <Vue><path d="M180 110C160 40 70 20 66 80C64 116 130 118 180 110ZM180 112C140 118 96 138 112 172C130 200 172 160 180 118Z" fill="#ff9f45" stroke={TRAIT} strokeWidth="4" /><path d="M180 110C200 40 290 20 294 80C296 116 230 118 180 110ZM180 112C220 118 264 138 248 172C230 200 188 160 180 118Z" fill="#ff9f45" stroke={TRAIT} strokeWidth="4" /><path d="M180 12V208" stroke="#d1382c" strokeWidth="5" strokeDasharray="12 8" /></Vue>, texte: 'Je plie sur le trait rouge : les deux côtés sont pareils.' },
    { dessin: <Vue>{serie(5, (i) => <path key={i} d={`M${String(60 + i * 60)} 40v120`} stroke="#aebccd" strokeWidth="2" />)}{serie(3, (i) => <path key={i} d={`M60 ${String(40 + i * 60)}h240`} stroke="#aebccd" strokeWidth="2" />)}<rect x="60" y="40" width="60" height="60" fill={BLEU} /><rect x="240" y="40" width="60" height="60" fill={BLEU} /><rect x="120" y="100" width="60" height="60" fill="#ff9f45" /><rect x="180" y="100" width="60" height="60" fill="#ff9f45" /><path d="M180 26V174" stroke="#d1382c" strokeWidth="6" /></Vue>, texte: 'Loin du trait d’un côté, loin du trait de l’autre.' }],
    grands: 'On parle de symétrie. Une tache de peinture qu’on plie en deux la montre en dix secondes. Pour réussir un miroir sur des cases, on compte toujours à partir du trait rouge, jamais à partir du bord.' },
  { code: 'faces', nom: 'Les faces d’un solide', titre: 'C’est quoi, une face ?', signe: '⬚', etapes: [
    { dessin: <Vue><g stroke={TRAIT} strokeWidth="5" strokeLinejoin="round"><path d="M100 78L176 40L252 78L176 116Z" fill={JAUNE} /><path d="M100 78V156L176 196V116Z" fill={PECHE} /><path d="M252 78V156L176 196V116Z" fill={VERT} /></g></Vue>, texte: 'Une face, c’est un côté plat. On peut poser la boîte dessus.' },
    { dessin: <Vue><g stroke={TRAIT} strokeWidth="4">{([[34, 80, '1'], [92, 80, '2'], [150, 80, '3'], [208, 80, '4'], [92, 22, '5'], [92, 138, '6']] as const).map(([x, y, n], i) => <g key={n}><rect x={x} y={y} width="58" height="58" fill={[JAUNE, PECHE, VERT, BLEU_CLAIR, '#f6b9a8', '#d9c6f2'][i]} /></g>)}</g>{([[34, 80, '1'], [92, 80, '2'], [150, 80, '3'], [208, 80, '4'], [92, 22, '5'], [92, 138, '6']] as const).map(([x, y, n]) => <Txt key={n} x={x + 29} y={y + 30} t={30}>{n}</Txt>)}</Vue>, texte: 'Un cube a 6 faces, et on ne les voit pas toutes en même temps.' }],
    grands: 'Prends un dé ou une boîte et colle une gommette sur chaque face au fur et à mesure : c’est la seule façon de ne pas en compter une deux fois. Sur un dessin, trois faces au plus sont visibles, les autres sont derrière.' },
  { code: 'histoire', nom: 'Une histoire à calculer', titre: 'Comment faire avec une histoire ?', signe: '?', etapes: [
    { dessin: <Vue><Boite x={18} y={20} l={324} h={128} fond="#fff" /><Txt x={180} y={54} t={23}>Léo a 24 billes.</Txt><Txt x={180} y={86} t={23}>Il en donne 9.</Txt><Txt x={180} y={120} t={20} fond={ORANGE}>Combien en a-t-il encore ?</Txt></Vue>, texte: 'Lis tout. Puis cherche la question : elle est souvent à la fin.' },
    { dessin: <Vue><rect x="24" y="24" width="312" height="50" rx="8" fill="#ffc93c" stroke={TRAIT} strokeWidth="4" /><Txt x={180} y={51} t={32}>24</Txt><rect x="24" y="92" width="194" height="50" rx="8" fill="#fff" stroke={ORANGE} strokeWidth="4" strokeDasharray="10 7" /><Txt x={121} y={119} t={32} fond={ORANGE}>?</Txt><rect x="224" y="92" width="112" height="50" rx="8" fill="#2fa8e0" stroke={TRAIT} strokeWidth="4" /><Txt x={280} y={119} t={32}>9</Txt></Vue>, texte: 'Fais un dessin avec des barres. Que faut-il trouver ?' },
    { dessin: <Vue><Txt x={180} y={70} t={42}>24 − 9 = 15</Txt><Fini y={148}>15 billes</Fini></Vue>, texte: 'Calcule. Puis demande-toi : est-ce que c’est possible ?' }],
    grands: 'Le réflexe à éviter : attraper les deux nombres et les ajouter. Fais raconter l’histoire sans les nombres (« il en avait, il en a donné, il en a moins ») avant de choisir le calcul. Le dessin en barres est celui qu’utilise l’école.' },
];
export const notionDe = (code: CodeNotion): Notion => NOTIONS.find((n) => n.code === code)!;

/** La technique derrière un exercice, quand il y en a une à expliquer. */
export function notionDeLExercice(e: ExerciceChemin): CodeNotion | null {
  switch (e.type) {
    case 'pairs': return 'pairs';
    case 'casser': return 'casser';
    case 'pose': return 'retenue';
    case 'pierres': case 'pierre-vide': return e.signe === '-' ? 'soustraction' : 'dix';
    case 'pont': return 'dix';
    case 'graines': case 'lettres': case 'pancartes': return 'centaine';
    case 'ranger': return 'comparer';
    case 'charrettes': case 'empiler': return 'fois';
    case 'partage': case 'boites': return 'partage';
    case 'parts': case 'comparer': return 'fraction';
    case 'payer': case 'rendre': case 'panier': return 'monnaie';
    case 'lire-heure': case 'regler': case 'voyage': return 'heure';
    case 'metres': case 'scie': case 'milieu': return 'metre';
    case 'perimetre': return 'tour';
    case 'equerre': case 'clous': case 'formes': return 'angle';
    case 'miroir': return 'miroir';
    case 'peindre': case 'portrait': return 'faces';
    case 'histoire': return 'histoire';
    default: return null;
  }
}
