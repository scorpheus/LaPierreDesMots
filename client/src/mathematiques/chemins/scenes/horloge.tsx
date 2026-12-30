/** L'horloge : lire l'heure, régler les aiguilles, trouver l'heure d'arrivée. */
import type { ReactElement } from 'react';
import { texteDuree, texteHeure } from '@pierre/partage/mathematiques';
import { Aiguille, Aiguilles, BLEU, BLEU_CLAIR, Cadran, Dessin, Etiquette, JAUNE, OR, PARCHEMIN, Panneau, Secteur, TIRET, TRAIT, Touchable, Txt, dernier, surCercle, variables, type ProprietesScene } from '../dessins.js';

const AMBRE = '#e8740c';

export function SceneLireHeure({ e, essai, aide }: ProprietesScene<'lire-heure'>): ReactElement {
  const minutes = e.instant % 60, faux = dernier(essai), [x, y] = surCercle(minutes * 6 + 32, 92);
  return (
    <Dessin l={480} h={480} nom="Une horloge">
      <g transform="translate(240 240)"><Cadran>
        {aide === 0 ? null : <Secteur de={0} a={minutes * 6 || 360} rayon={140} fond="#2fa8e044" />}
        {faux === null ? null : <g opacity=".75"><Aiguilles instant={faux} couleur={AMBRE} /></g>}
        <Aiguilles instant={e.instant} />
        {aide === 0 ? null : <Etiquette x={x} y={y} l={74} h={50} t={34} fond={BLEU_CLAIR}>{minutes || 60}</Etiquette>}
      </Cadran></g>
    </Dessin>
  );
}

/** D'abord la petite aiguille, puis la grande : on touche le nombre où elle va. */
export function SceneRegler({ e, poses, essai, aide, reussi, cible, toucher }: ProprietesScene<'regler'>): ReactElement {
  const k = poses.length, h = (Math.floor(e.instant / 60) % 12) * 30, faux = dernier(essai) ?? 0;
  const petite = k === 0 ? faux * 30 : reussi ? e.instant / 2 : h, grande = reussi ? (e.instant % 60) * 6 : k === 1 ? faux * 30 : 0;
  const reperes = [[96, -24, '15'], [0, 108, '30'], [-96, -24, '45'], [46, -108, '00']] as const;
  return (
    <Dessin l={480} h={480} nom="Une horloge à régler">
      <g transform="translate(240 240)"><Cadran nombre={(n, x, y) => (
        <Touchable valeur={n} nom={`Le ${String(n)}`} cible={cible} toucher={toucher}><circle cx={x} cy={y} r="43" fill={reussi ? '#fff' : PARCHEMIN} stroke={TRAIT} strokeWidth="3" /><Txt x={x} y={y} t={46}>{n}</Txt></Touchable>
      )}>
        {aide > 0 && k === 1 ? reperes.map(([x, y, t]) => <Etiquette key={t} x={x} y={y} l={62} h={42} t={30} fond={BLEU_CLAIR}>{t}</Etiquette>) : null}
        <g pointerEvents="none">
          <Aiguille angle={grande} longueur={k === 0 ? 120 : 124} epaisseur={k === 1 ? 17 : 11} couleur={k === 0 ? '#b9c3cc' : k === 1 ? OR : BLEU} />
          <Aiguille angle={petite} longueur={88} epaisseur={k === 0 ? 26 : 20} couleur={k === 0 ? OR : TRAIT} />
        </g>
      </Cadran></g>
    </Dessin>
  );
}
/** L'heure demandée, à côté du cadran : la partie du moment est jaune. */
export function HeureDemandee({ instant, faits }: { readonly instant: number; readonly faits: number }): ReactElement {
  const etat = (rang: number): string => (rang < faits ? 'ok' : rang === faits ? 'ici' : 'vide');
  return <p className="chemin-heure" aria-label={texteHeure(instant)}><b data-etat={etat(0)}>{`${String(Math.floor(instant / 60))} h`}</b><b data-etat={etat(1)}>{String(instant % 60).padStart(2, '0')}</b></p>;
}

export function SceneVoyage({ e, essai, aide, reussi }: ProprietesScene<'voyage'>): ReactElement {
  const duree = reussi ? e.duree : dernier(essai), minutes = e.instant % 60;
  const horloge = (x: number, instant: number, secteur: ReactElement | null = null): ReactElement => <g transform={`translate(${String(x)} 118) scale(.46)`}><Cadran>{secteur}<Aiguilles instant={instant} /></Cadran></g>;
  return (
    <Dessin l={700} h={410} nom={`Le train part à ${texteHeure(e.instant)}`}>
      <Panneau h={410} />
      {horloge(120, e.instant, aide === 0 ? null : <Secteur de={minutes * 6} a={(minutes + (e.duree % 60 || 60)) * 6} rayon={150} fond="#ffc93caa" />)}
      <Etiquette x={120} y={256} l={170} h={56} t={40}>{texteHeure(e.instant)}</Etiquette>
      <path d="M245 118H440" stroke={TRAIT} strokeWidth="8" strokeDasharray="4 16" strokeLinecap="round" /><path d="M432 98l26 20-26 20" fill="none" stroke={TRAIT} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <Etiquette x={345} y={62} l={186} h={66} t={e.duree % 60 > 0 && e.duree > 60 ? 38 : 44}>{e.duree < 60 ? `${String(e.duree)} min` : texteDuree(e.duree).replace(/ heures?/u, ' h')}</Etiquette>
      {duree === null ? <circle cx="580" cy="118" r="104" fill={JAUNE} {...TIRET} /> : horloge(580, e.instant + duree)}
      <path d="M20 372H680" stroke={TRAIT} strokeWidth="7" /><path d="M30 384H672" stroke="#8a5a2b" strokeWidth="9" strokeDasharray="12 16" />
      <g stroke={TRAIT} strokeWidth="5" strokeLinejoin="round"><path d="M548 368V312L592 278L636 312V368Z" fill="#fff" /><path d="M536 316L592 270L648 316Z" fill="#c8583a" /><rect x="580" y="330" width="26" height="38" fill="#8a5a2b" /></g>
      <g className={duree === null ? undefined : reussi ? 'chemin-train' : 'chemin-train chemin-train--revient'} style={variables({ '--dx': `${String(duree === null ? 0 : Math.min(500, 372 * duree / e.duree))}px` })} stroke={TRAIT} strokeWidth="5">
        <rect x="36" y="318" width="46" height="36" rx="6" fill="#ffc93c" /><rect x="88" y="296" width="36" height="58" rx="6" fill="#2fa8e0" /><rect x="122" y="318" width="42" height="36" rx="8" fill="#2fa8e0" /><path d="M148 318V300" />
        {[50, 72, 104, 146].map((x) => <circle key={x} cx={x} cy="360" r="10" fill="#fff" />)}
      </g>
    </Dessin>
  );
}
export function PetiteHorloge({ instant }: { readonly instant: number }): ReactElement {
  return <svg viewBox="-236 -236 472 472" aria-hidden="true"><Cadran><Aiguilles instant={instant} /></Cadran></svg>;
}
