/**
 * T73 — Un bouton qui s'enfonce sous le doigt valide toujours.
 *
 * Le navigateur ne fait un clic que d'un toucher court et immobile : un doigt d'enfant qui glisse un
 * peu, appuie longtemps ou s'accompagne d'une paume posée enfonce le bouton, et rien ne part. Ici, le
 * relâcher décide : sur le bouton, il valide ; loin du bouton, ou si la page a défilé, il renonce.
 *
 * Seuls les boutons qui se touchent sont concernés (`touch-action: manipulation`). Un jeton qui se
 * glisse, le tracé et le coloriage gardent leurs propres gestes.
 */
const BOUTON = 'button, [role="button"]';
/** Le doigt peut déborder un peu : le bouton descend et le bout du doigt est large. */
const MARGE_PX = 14;
/** Sous cette distance, un défilement vient de la page, pas du doigt. */
const DEFILEMENT_VOULU_PX = 10;

interface Appui { readonly bouton: Element; readonly cadre: DOMRect; readonly x: number; readonly y: number; defile: boolean }

const boutonDe = (cible: EventTarget | null): Element | null => {
  const bouton = cible instanceof Element ? cible.closest(BOUTON) : null;
  return bouton !== null && getComputedStyle(bouton).touchAction === 'manipulation' ? bouton : null;
};

export function rendreToucherIndulgent(documentCible: Document): () => void {
  const appuis = new Map<number, Appui>();

  const commencer = (evenement: TouchEvent): void => {
    for (const doigt of evenement.changedTouches) {
      const bouton = boutonDe(doigt.target);
      if (bouton !== null) appuis.set(doigt.identifier, { bouton, cadre: bouton.getBoundingClientRect(), x: doigt.clientX, y: doigt.clientY, defile: false });
    }
  };
  const defiler = (): void => { for (const appui of appuis.values()) appui.defile = true; };
  const annuler = (evenement: TouchEvent): void => { for (const doigt of evenement.changedTouches) appuis.delete(doigt.identifier); };
  const terminer = (evenement: TouchEvent): void => {
    for (const doigt of evenement.changedTouches) {
      const appui = appuis.get(doigt.identifier);
      appuis.delete(doigt.identifier);
      if (appui === undefined) continue;
      // Le clic du navigateur ne doit pas s'ajouter au nôtre : un toucher, une seule réponse.
      if (evenement.cancelable) evenement.preventDefault();
      const { bouton, cadre } = appui, { clientX, clientY } = doigt;
      const dessus = clientX >= cadre.left - MARGE_PX && clientX <= cadre.right + MARGE_PX && clientY >= cadre.top - MARGE_PX && clientY <= cadre.bottom + MARGE_PX;
      const aDefile = appui.defile && Math.hypot(clientX - appui.x, clientY - appui.y) > DEFILEMENT_VOULU_PX;
      if (!dessus || aDefile || !bouton.isConnected || bouton.matches(':disabled')) continue;
      if (bouton instanceof HTMLElement) bouton.focus({ preventScroll: true });
      bouton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX, clientY, view: documentCible.defaultView }));
    }
  };
  /** Un appui long ouvrirait le menu de la tablette par-dessus le jeu. Le clic droit d'une souris et les champs où l'on écrit le gardent. */
  const sansMenu = (evenement: Event): void => {
    const souris = appuis.size === 0 && (evenement as PointerEvent).pointerType === 'mouse';
    if (!souris && !(evenement.target instanceof Element && evenement.target.closest('input, textarea') !== null)) evenement.preventDefault();
  };

  documentCible.addEventListener('touchstart', commencer, { capture: true, passive: true });
  documentCible.addEventListener('touchend', terminer, { capture: true, passive: false });
  documentCible.addEventListener('touchcancel', annuler, true);
  documentCible.addEventListener('scroll', defiler, { capture: true, passive: true });
  documentCible.addEventListener('contextmenu', sansMenu, true);
  return () => {
    documentCible.removeEventListener('touchstart', commencer, true);
    documentCible.removeEventListener('touchend', terminer, true);
    documentCible.removeEventListener('touchcancel', annuler, true);
    documentCible.removeEventListener('scroll', defiler, true);
    documentCible.removeEventListener('contextmenu', sansMenu, true);
  };
}
