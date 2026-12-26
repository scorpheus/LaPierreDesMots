// Crédits et licence, au pied de la zone parent (T92, 26 décembre 2026).
import type { CSSProperties, ReactElement } from 'react';

import { AUTEUR, CONTACT, LICENCE, POLICES_CREDITEES, PSEUDO } from '../credits.js';

const LIEN: CSSProperties = { display: 'inline-flex', alignItems: 'center', minBlockSize: 'var(--cible-min)', color: 'inherit', textDecoration: 'underline' };

export function CreditsJeu(): ReactElement {
  return (
    <footer data-credits style={{ display: 'grid', gap: '0.5rem' }}>
      <h2 className="titre" style={{ fontSize: '1.5rem', margin: 0 }}>Crédits et licence</h2>
      <p style={{ margin: 0 }}>{`Jeu créé par ${AUTEUR} (${PSEUDO}), © 2026.`}</p>
      <p style={{ margin: 0 }}>
        Gratuit pour les familles, les écoles et les associations. Tout usage commercial demande
        l’accord de l’auteur.
      </p>
      <p style={{ margin: 0 }}>
        {`Polices : ${POLICES_CREDITEES.map((une) => `${une.famille} (${une.auteur})`).join(', ')}, sous licence SIL OFL 1.1.`}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: '1.5rem' }}>
        <a href={LICENCE.adresse} target="_blank" rel="noopener noreferrer" style={LIEN}>{`Licence ${LICENCE.nom}`}</a>
        <a href={CONTACT} target="_blank" rel="noopener noreferrer" style={LIEN}>Contacter l’auteur sur GitHub</a>
      </div>
    </footer>
  );
}
