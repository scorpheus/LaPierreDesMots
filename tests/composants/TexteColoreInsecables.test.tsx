// Espaces insécables de la typographie française dans `TexteColore` — 18 déc. 2026.
//
// Le lot « guillemets » a corrigé `ZoneDeLecture` et mesuré le même défaut dans `TexteColore`
// (consignes, questions, réponses) : sur 171 largeurs, 118 laissaient un guillemet ou un « ? »
// seul en bout de ligne (sonde `bac-a-sable/chantier-fr/guillemets/sonde-texte-colore.mjs`).
// On exige U+00A0 après « et avant » ? ! : ;, et une espace ordinaire partout ailleurs, que la
// coloration syllabique soit allumée ou éteinte.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { TexteColore } from "@client/lecture/TexteColore";
import { FournisseurReglagesLecture } from "@client/lecture/ZoneDeLecture";
import { REGLAGES_PAR_DEFAUT } from "@pierre/partage/lecture";

const INSECABLE = "\u00A0";
const PHRASE = "Range le mot « montagne » dans le panier des noms ? Oui !";
const ATTENDU = `Range le mot «${INSECABLE}montagne${INSECABLE}» dans le panier des noms${INSECABLE}? Oui${INSECABLE}!`;

afterEach(() => {
  cleanup();
});

function rendre(colorationSyllabique: boolean): string {
  const { container } = render(
    <FournisseurReglagesLecture reglages={{ ...REGLAGES_PAR_DEFAUT, colorationSyllabique }}>
      <p data-test="texte"><TexteColore texte={PHRASE} /></p>
    </FournisseurReglagesLecture>,
  );
  return container.querySelector('[data-test="texte"]')?.textContent ?? "";
}

describe("TexteColore — aucune coupure de ligne autour des guillemets et de la ponctuation haute", () => {
  it("coloration allumée : insécables après « et avant » ? !, espaces ordinaires ailleurs", () => {
    expect(rendre(true)).toBe(ATTENDU);
  });

  it("coloration éteinte : la même règle sur le texte brut", () => {
    expect(rendre(false)).toBe(ATTENDU);
  });

  it("un texte sans guillemet ni ponctuation haute reste identique", () => {
    const { container } = render(<p data-test="t"><TexteColore texte="Le chat dort sur le tapis." /></p>);
    expect(container.querySelector('[data-test="t"]')?.textContent).toBe("Le chat dort sur le tapis.");
  });
});
