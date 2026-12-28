/** Formatea centavos como pesos argentinos: 1234550 -> "$12.345,50". No depende de Intl. */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const units = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rest = abs % 100;
  return `${sign}$${units}${rest ? ',' + String(rest).padStart(2, '0') : ''}`;
}

/** Interpreta lo que se tipea ("1.500", "1500,50", "$ 2.000") y devuelve centavos, o null si no es válido. */
export function parseAmount(text: string): number | null {
  let s = text.replace(/[\s$]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 && Number.isSafeInteger(cents) ? cents : null;
}
