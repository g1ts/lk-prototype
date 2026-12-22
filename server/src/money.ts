// Все суммы в БД и API хранятся в копейках (целые числа) —
// никаких проблем с плавающей точкой.

export function lineTotal(quantity: number, unitPriceKopecks: number | null): number | null {
  if (unitPriceKopecks == null) return null;
  return quantity * unitPriceKopecks;
}

/** Сумма по оценённым (подобранным) позициям. */
export function orderTotalKopecks(items: { lineTotalKopecks: number | null }[]): number {
  return items.reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0);
}

/** "13178600" -> "131 786,00" (для PDF). */
export function formatKopecks(kopecks: number): string {
  const rubles = kopecks / 100;
  return rubles
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    .replace('.', ',');
}