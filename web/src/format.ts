/** Копейки -> "131 786,00 ₽". */
export function formatMoney(kopecks: number | null | undefined): string {
  if (kopecks === null || kopecks === undefined) return '—';
  return (
    (kopecks / 100).toLocaleString('ru-RU', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' ₽'
  );
}

/**
 * Строку цены -> копейки. Принимает «1 234,56», «1234.56», «1234,5».
 * Возвращает null, если введено не число или отрицательное значение.
 */
export function parsePriceToKopecks(input: string): number | null {
  const normalized = input.replace(/[\s\u00A0\u2009]/g, '').replace(',', '.');
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

const DATE = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
const DATE_SHORT = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' });

export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${DATE_SHORT.format(d)}, ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
}

/** Склонение: plural(2, 'позиция', 'позиции', 'позиций'). */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}