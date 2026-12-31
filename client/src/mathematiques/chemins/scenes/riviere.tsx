/** La rivière : ajouter et enlever. */
import type { ReactElement } from 'react';
import { chiffresDe, colonnePose, pierresProposees, resultatEgalite, type ExerciceDe } from '@pierre/partage/mathematiques';
import { Bois, Boite, CadresDeDix, Cellule, Cellules, Dessin, Etiquette, JAUNE, Peint, TIRET, TRAIT, Touchable, Txt, dernier, imageChemin, serie, variables, type ProprietesScene } from '../dessins.js';

const signe = (s: '+' | '-'): string => (s === '+' ? '+' : '−');

/** Une pierre de la rivière : claire quand elle porte un nombre, verte quand c'est la bonne, grise sinon. */
function Pierre({ x, y, genre, children }: { readonly x: number; readonly y: number; readonly genre: 'claire' | 'bonne' | 'grise'; readonly children?: React.ReactNode }): ReactElement {
  return <g><Peint nom={genre === 'grise' ? 'pierre-grise' : 'pierre-claire'} x={x - 106} y={y - 58} l={212} h={132} />
    {genre === 'bonne' ? <ellipse cx={x} cy={y - 4} rx="90" ry="44" fill="#5fd6a0" opacity=".62" /> : null}{children}</g>;
}
function Eau(): ReactElement {
  return <g><clipPath id="chemin-eau"><rect x="4" y="262" width="692" height="294" rx="30" /></clipPath><g clipPath="url(#chemin-eau)"><Peint nom="eau" x={4} y={262} l={692} h={294} coupe /></g>
    <rect x="4" y="262" width="692" height="294" rx="30" fill="none" stroke={TRAIT} strokeWidth="6" /></g>;
}

/** Des blocs : barres de dix, carrés d'une unité. `enleves` en pointillé. */
function Blocs({ x, y, n, couleur, enleves = 0 }: { readonly x: number; readonly y: number; readonly n: number; readonly couleur: string; readonly enleves?: number }): ReactElement {
  const dizaines = Math.floor(n / 10), unites = n % 10, reste = n - enleves, dOk = Math.floor(reste / 10), uOk = enleves % 10 === 0 ? unites : reste % 10;
  const bloc = (plein: boolean): object => plein ? { fill: couleur, stroke: TRAIT } : { fill: '#fff', stroke: '#8e97a8', strokeDasharray: '7 5' };
  return <g strokeWidth="3" transform={`translate(${String(x)} ${String(y)})`}>
    {serie(dizaines, (i) => <rect key={i} x={i * 22} width="17" height="84" rx="3" {...bloc(i < dOk)} />)}
    {serie(unites, (i) => <rect key={i} x={dizaines * 22 + 6 + (i % 2) * 20} y={67 - Math.floor(i / 2) * 20} width="17" height="17" rx="3" {...bloc(i < uOk)} />)}
  </g>;
}
const largeurBlocs = (n: number): number => Math.floor(n / 10) * 22 + (n % 10 > 0 ? 46 : 0);

/** Le dessin de l'aide d'une égalité, centré sous le calcul. */
function DessinEgalite({ e }: { readonly e: ExerciceDe<'pierres' | 'pierre-vide'> }): ReactElement {
  if (e.a <= 20 && e.b <= 10) {
    const marques = e.signe === '+' ? [...serie(e.a, () => 'a' as const), ...serie(e.b, () => (e.trou === 1 ? 'x' as const : 'b' as const))]
      : serie(e.a, (i) => (i >= e.a - e.b ? 'x' as const : 'a' as const));
    const cadres = Math.ceil(marques.length / 10);
    return <CadresDeDix x={350 - (cadres * 191 + (cadres - 1) * 16) / 2} y={142} t={35} marques={marques} />;
  }
  if (e.signe === '-') return <Blocs x={350 - largeurBlocs(e.a) / 2} y={146} n={e.a} couleur="#ffc93c" enleves={e.b} />;
  const x = 350 - (largeurBlocs(e.a) + 24 + largeurBlocs(e.b)) / 2;
  return <><Blocs x={x} y={146} n={e.a} couleur="#ffc93c" /><Blocs x={x + largeurBlocs(e.a) + 24} y={146} n={e.b} couleur="#2fa8e0" enleves={e.trou === 1 ? e.b : 0} /></>;
}

export function ScenePierres({ e, poses, essai, aide, reussi, cible, toucher, gobi }: ProprietesScene<'pierres'>): ReactElement {
  const juste = resultatEgalite(e), refusee = dernier(essai), xs = [122, 350, 578];
  const choix = pierresProposees(e), xJuste = xs[choix.indexOf(juste)]!;
  return (
    <Dessin l={700} h={560} nom="La rivière">
      <Eau />
      <Etiquette x={350} y={aide === 0 ? 132 : 126} l={560} h={aide === 0 ? 130 : 244} />
      <Txt x={270} y={aide === 0 ? 134 : 74} t={96}>{`${String(e.a)} ${signe(e.signe)} ${String(e.b)} =`}</Txt>
      <Cellule x={520} y={aide === 0 ? 132 : 72} etat={reussi ? 'ok' : 'ici'} l={118} h={96}>{reussi ? poses[0] : undefined}</Cellule>
      {aide === 0 ? null : <DessinEgalite e={e} />}
      {choix.map((n, i) => (
        <Touchable key={n} valeur={n} nom={`Pierre ${String(n)}`} cible={cible} toucher={toucher}>
          <g className={refusee === n ? 'chemin-coule' : undefined}><Pierre x={xs[i]!} y={346} genre={reussi && n === juste ? 'bonne' : 'claire'}><Txt x={xs[i]!} y={348} t={66}>{n}</Txt></Pierre></g>
        </Touchable>
      ))}
      <Pierre x={350} y={490} genre="grise" />
      <image className={reussi ? 'chemin-saute' : undefined} style={variables({ '--dx': `${String(xJuste - 350)}px`, '--dy': '-158px' })} href={gobi} x="282" y="384" width="136" height="136" />
    </Dessin>
  );
}

export function ScenePierreVide({ e, poses, aide, reussi, gobi }: ProprietesScene<'pierre-vide'>): ReactElement {
  const nombre = e.trou === 1 ? e.b : resultatEgalite(e), taille = chiffresDe(nombre).length, y = aide === 0 ? 132 : 74;
  const cases = <Cellules x={e.trou === 1 ? 320 - (taille - 1) * 45 : 478 - (taille - 2) * 45} y={y} taille={taille} poses={poses} />;
  return (
    <Dessin l={700} h={560} nom="La rivière">
      <Eau />
      <Etiquette x={350} y={aide === 0 ? 132 : 126} l={660} h={aide === 0 ? 130 : 244} />
      {e.trou === 1
        ? <><Txt x={136} y={y + 2} t={84}>{`${String(e.a)} ${signe(e.signe)}`}</Txt><Txt x={530} y={y + 2} t={84}>{`= ${String(resultatEgalite(e))}`}</Txt></>
        : <Txt x={230} y={y + 2} t={84}>{`${String(e.a)} ${signe(e.signe)} ${String(e.b)} =`}</Txt>}
      {cases}
      {aide === 0 ? null : <DessinEgalite e={e} />}
      <Pierre x={180} y={478} genre="grise" />
      {reussi ? <Pierre x={500} y={420} genre="bonne"><Txt x={500} y={422} t={62}>{nombre}</Txt></Pierre>
        : <ellipse cx="500" cy="420" rx="98" ry="54" fill="#ffffff66" stroke={TRAIT} strokeWidth="6" strokeDasharray="14 10" />}
      <image className={reussi ? 'chemin-saute' : undefined} style={variables({ '--dx': '320px', '--dy': '-58px' })} href={gobi} x="112" y="358" width="136" height="136" />
    </Dessin>
  );
}

/** L'addition posée : la colonne du moment est jaune, la retenue apparaît quand on y arrive. */
export function ScenePose({ e, poses, aide, reussi }: ProprietesScene<'pose'>): ReactElement {
  const taille = chiffresDe(e.a + e.b).length, k = Math.min(poses.length, taille - 1);
  const x = (colonne: number): number => (aide === 0 ? 430 : 262) - colonne * 104 + (taille - 2) * 40;
  const chiffre = (n: number, c: number): number | '' => (c < String(n).length ? Math.floor(n / 10 ** c) % 10 : '');
  const ici = colonnePose(e, k);
  return (
    <Dessin l={700} h={520} nom={`${String(e.a)} plus ${String(e.b)}`}>
      <Boite x={24} y={8} l={652} h={504} r={30} />
      {reussi ? null : <rect x={x(k) - 50} y="26" width="100" height="468" rx="18" fill="#fff0c0" />}
      {serie(taille, (c) => { const p = colonnePose(e, c); return <g key={c}>
        {p.retenue === 1 && c <= poses.length ? <g data-retenue="oui"><circle cx={x(c)} cy="62" r="29" fill="#ffd9b0" stroke="#b34700" strokeWidth="4" /><Txt x={x(c)} y={64} t={42} fond="#b34700">1</Txt></g> : null}
        <Txt x={x(c)} y={152} t={94}>{chiffre(e.a, c)}</Txt><Txt x={x(c)} y={268} t={94}>{chiffre(e.b, c)}</Txt>
        <Cellule x={x(c)} y={418} etat={c < poses.length ? 'ok' : c === poses.length ? 'ici' : 'vide'} l={92} h={112}>{poses[c]}</Cellule>
      </g>; })}
      <Txt x={x(taille - 1) - 92} y={268} t={84}>+</Txt>
      <path d={`M${String(x(taille - 1) - 122)} 334H${String(x(0) + 56)}`} stroke={TRAIT} strokeWidth="8" strokeLinecap="round" />
      {aide === 0 || reussi ? null : <g transform="translate(436 84)">
        {ici.retenue + ici.a + ici.b > 10
          ? <><CadresDeDix x={0} y={30} t={38} marques={[...serie(ici.retenue, () => 'c' as const), ...serie(ici.a, () => 'a' as const), ...serie(ici.b, () => 'b' as const)].slice(0, 10)} />
            <CadresDeDix x={0} y={146} t={38} marques={[...serie(ici.retenue, () => 'c' as const), ...serie(ici.a, () => 'a' as const), ...serie(ici.b, () => 'b' as const)].slice(10)} /></>
          : <CadresDeDix x={0} y={88} t={38} marques={[...serie(ici.retenue, () => 'c' as const), ...serie(ici.a, () => 'a' as const), ...serie(ici.b, () => 'b' as const)]} />}
      </g>}
    </Dessin>
  );
}

/** Le pont : la planche choisie se pose vraiment, trop courte elle tombe, trop longue elle dépasse. */
const uniteDuPont = (e: ExerciceDe<'pont'>): number => 520 / (e.a + e.reste);
function Planche({ x, l, n }: { readonly x: number; readonly l: number; readonly n: number }): ReactElement {
  return <g><Bois x={x} y={170} l={l} h={80} /><Txt x={x + l / 2} y={212} t={52}>{n}</Txt></g>;
}
export function ScenePont({ e, essai, aide, reussi, gobi }: ProprietesScene<'pont'>): ReactElement {
  const u = uniteDuPont(e), x = 90 + e.a * u, refusee = dernier(essai), pas = e.a + e.reste > 20 ? 10 : 1;
  return (
    <Dessin l={700} h={330} nom="Le pont">
      <Etiquette x={350} y={56} l={420} h={96} />
      <Txt x={210} y={56} t={62}>{e.a}</Txt><Txt x={272} y={56} t={62}>+</Txt><Cellule x={345} y={55} etat={reussi ? 'ok' : 'ici'} l={92} h={78}>{reussi ? e.reste : undefined}</Cellule>
      <Txt x={425} y={56} t={62}>=</Txt><Txt x={500} y={56} t={62}>{e.a + e.reste}</Txt>
      {[4, 608].map((g) => <Peint key={g} nom="berge" x={g - 2} y={150} l={94} h={174} />)}
      <Planche x={90} l={e.a * u} n={e.a} />
      <rect x={x} y="170" width={e.reste * u} height="80" rx="8" fill={JAUNE} {...TIRET} />
      {refusee === null ? null : <g className={refusee < e.reste ? 'chemin-planche-courte' : 'chemin-planche-longue'}><Planche x={x} l={refusee * u} n={refusee} /></g>}
      {reussi ? <g className="chemin-pose"><Planche x={x} l={e.reste * u} n={e.reste} /></g> : null}
      {aide === 0 ? null : serie(Math.floor((e.a + e.reste) / pas) + 1, (i) => <line key={i} x1={90 + i * pas * u} x2={90 + i * pas * u} y1="256" y2="282" stroke={TRAIT} strokeWidth="6" />)}
      <image className={reussi ? 'chemin-traverse' : undefined} href={gobi} x="0" y="68" width="104" height="104" />
    </Dessin>
  );
}
export function dessinPlanche(e: ExerciceDe<'pont'>, n: number): { readonly largeur: string } {
  // Les trois planches gardent entre elles le rapport de leurs longueurs.
  return { largeur: `${String(Math.max(28, 100 * n / Math.max(...e.choix)))}%` };
}

/** La porte s'ouvre sur Gobi quand le nombre est écrit. */
export function ScenePorte({ e, poses, aide, reussi }: ProprietesScene<'porte'>): ReactElement {
  return (
    <Dessin l={700} h={436} nom="La porte">
      <Etiquette x={350} y={56} l={480} h={104} /><Txt x={230} y={58} t={62}>{`${String(e.a)} + ${String(e.b)} =`}</Txt>
      <Cellules x={415} y={57} taille={chiffresDe(e.a + e.b).length} poses={poses} />
      <Peint nom="porte-ouverte" x={192} y={118} l={340} h={314} />
      <image href={imageChemin('gobi-joie')} x="288" y="236" width="148" height="180" />
      <g className={reussi ? 'chemin-porte-ouvre' : undefined}><Peint nom="porte-fermee" x={192} y={118} l={340} h={314} /></g>
      {aide === 0 ? null : <><Boite x={4} y={120} l={190} h={210} r={18} fond="#fff" />{serie(e.a + e.b, (i) => <circle key={i} cx={28 + (i % 5) * 35} cy={146 + Math.floor(i / 5) * 40 + (i > 9 ? 12 : 0)} r="14" fill={i < e.a ? '#ffc93c' : '#2fa8e0'} stroke={TRAIT} strokeWidth="3" />)}</>}
    </Dessin>
  );
}
