/** Porte de `roundMoney_`, `parseMoney_` e da formatacao pt-BR do Apps Script. */

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function roundMoney(value: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return NaN;
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

/** Aceita `1234.56`, `1.234,56`, `R$ 1.234,56` e `1234,56`. */
export function parseMoney(value: unknown): number {
  if (typeof value === 'number') return roundMoney(value);

  let normalized = String(value ?? '')
    .replace(/\s/g, '')
    .replace(/R\$/gi, '');

  if (normalized.includes(',')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  }

  return roundMoney(Number(normalized));
}

export function formatMoney(value: number): string {
  return currency.format(Number.isFinite(value) ? value : 0);
}

/** Mesma soma com arredondamento por passo usada em `sumValues_`. */
export function sumMoney(values: readonly number[]): number {
  return roundMoney(values.reduce((total, value) => total + value, 0));
}
