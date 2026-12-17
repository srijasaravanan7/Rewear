const RUPEE_SYMBOL = "\u20B9";

export function formatCurrency(amount) {
  const value = Number(amount);
  return `${RUPEE_SYMBOL}${Number.isFinite(value) ? value : 0}`;
}
