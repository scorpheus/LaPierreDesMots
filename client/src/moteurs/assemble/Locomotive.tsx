/** La locomotive qui ouvre le train des syllabes (`volcan.train`) : celle de l'illustration, à la taille du doigt. */
import type { ReactElement } from 'react';

export function Locomotive(): ReactElement {
  return (
    <svg className="assemble-locomotive" viewBox="0 0 120 104" aria-hidden="true" focusable="false"
      stroke="#1b2440" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M24 34h52v40H24z" fill="#46506a" />
      <path d="M14 38c0-3 4-6 10-6v44c-6 0-10-3-10-6z" fill="#5d6884" />
      <path d="M30 34V18h-5l-3-10h26l-3 10h-5v16z" fill="#5d6884" />
      <path d="M56 34c0-10 14-10 14 0z" fill="#d8703c" />
      <path d="M76 20h34v54H76z" fill="#46506a" />
      <path d="M71 12h44v9H71z" fill="#c9483a" />
      <path d="M84 29h18v17H84z" fill="#ffe08a" />
      <path d="M20 74h92v9H20z" fill="#c9483a" />
      <path d="M20 76 4 96h22z" fill="#c9483a" />
      <circle cx="38" cy="88" r="11" fill="#c9483a" /><circle cx="64" cy="88" r="11" fill="#c9483a" />
      <circle cx="96" cy="86" r="14" fill="#c9483a" />
      <path d="M38 88h58" strokeWidth="5" />
      <circle cx="15" cy="50" r="5" fill="#ffe08a" />
    </svg>
  );
}
