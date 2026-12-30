/** Le paysage du jardin et ce qui y vit : deux nuages, et les petites bêtes peintes du parent. */
import type { ReactElement } from 'react';
import { urlAsset } from '../api/client.js';
import { Vignette } from '../composants/gestes/Gestes.js';
import { DECOR_JARDIN } from './images.js';

export function DecorJardin({ calme }: { readonly calme: boolean }): ReactElement {
  return (
    <div className="jardin-decor" aria-hidden="true">
      <div className="jardin-decor__image" style={{ backgroundImage: `url("${urlAsset(DECOR_JARDIN)}")` }} />
      {calme ? null : <><i className="jardin-nuage jardin-nuage--1" /><i className="jardin-nuage jardin-nuage--2" /></>}
      {calme ? null : <><Vignette nom="papillon" className="jardin-papillon jardin-papillon--1" /><Vignette nom="bourdon" className="jardin-papillon jardin-papillon--2" /></>}
      <Vignette nom="escargot" className="jardin-escargot" />
    </div>
  );
}
