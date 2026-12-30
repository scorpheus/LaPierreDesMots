/** Le chevalet du campement, dessiné ici en attendant l'image du parent. Le dessin commencé attend sa couleur. */
import type { ReactElement } from 'react';

export const DessinChevalet = (): ReactElement => (
  <svg viewBox="0 0 170 230" aria-hidden="true" focusable="false">
    <ellipse cx="85" cy="220" rx="74" ry="9" fill="#24401c" opacity=".3" />
    <g stroke="#3f2614" strokeWidth="3.5" strokeLinejoin="round">
      <path d="M80 40L88 40L96 206L88 206Z" fill="#7b4f2b" />
      <path d="M76 8L87 10L34 220L21 217Z" fill="#a8713d" /><path d="M94 8L83 10L136 220L149 217Z" fill="#935f31" />
      <path d="M27 34L143 30L147 132L24 136Z" fill="#fff8e8" />
    </g>
    <g fill="none" stroke="#5a4634" strokeWidth="2.4" strokeLinecap="round">
      <path d="M36 118C54 102 70 104 84 112S118 118 136 104" /><path d="M66 106L66 82L84 66L102 82L102 113" fill="#ffd9a0" /><path d="M60 86L84 62L108 86" fill="#e8674f" />
    </g>
    <circle cx="120" cy="54" r="11" fill="#ffcf3f" /><path d="M38 118C54 103 70 105 84 113S118 119 135 106L137 128L34 130Z" fill="#8cc65a" />
    <path d="M36 60C40 50 50 50 53 57C60 53 66 60 61 66H38C32 66 32 60 36 60Z" fill="#9ad4ee" />
    <g stroke="#3f2614" strokeWidth="3.5" strokeLinejoin="round">
      <path d="M14 134L156 129L157 142L14 147Z" fill="#c48a4f" /><path d="M70 2L100 1L101 14L70 15Z" fill="#c48a4f" />
      <path d="M104 175C100 158 130 150 148 160C166 170 158 190 142 188C136 187 138 180 131 180C122 180 107 186 104 175Z" fill="#e3b57a" />
    </g>
    <circle cx="116" cy="170" r="5" fill="#e2453c" /><circle cx="129" cy="163" r="5" fill="#ffcf3f" /><circle cx="143" cy="167" r="5" fill="#3f9ed0" /><circle cx="148" cy="178" r="4.500" fill="#6db544" />
    <g strokeLinecap="round"><path d="M28 134L44 112" stroke="#3f2614" strokeWidth="7" /><path d="M28 134L44 112" stroke="#d99a55" strokeWidth="3.5" /><path d="M44 112L49 105" stroke="#e2453c" strokeWidth="7" /></g>
  </svg>
);
