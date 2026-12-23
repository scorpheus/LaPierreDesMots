/** Un chiffre du clavier physique : rangée du haut (par `code`, AZERTY compris) ou pavé. */
export function chiffreDuClavier(evenement: Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>): number | null {
  if (evenement.ctrlKey || evenement.altKey || evenement.metaKey) return null;
  const parCode = /^(?:Digit|Numpad)(\d)$/u.exec(evenement.code);
  if (parCode !== null) return Number(parCode[1]);
  return /^\d$/u.test(evenement.key) ? Number(evenement.key) : null;
}
