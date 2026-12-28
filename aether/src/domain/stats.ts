import { monthKey, shiftMonth } from './dates';
import type { Category, Movement, MovementType } from './types';

export interface Totals {
  income: number;
  expense: number;
  saving: number;
}

export function totals(movements: Movement[]): Totals {
  const t: Totals = { income: 0, expense: 0, saving: 0 };
  for (const m of movements) t[m.type] += m.amount;
  return t;
}

/** Disponible: lo que entró menos lo gastado y lo apartado como ahorro. */
export function balance(movements: Movement[]): number {
  const t = totals(movements);
  return t.income - t.expense - t.saving;
}

export const inMonth = (movements: Movement[], key: string) => movements.filter((m) => monthKey(m.date) === key);

export const between = (movements: Movement[], from: string, to: string) =>
  movements.filter((m) => m.date >= from && m.date <= to);

export interface CategoryTotal {
  categoryId: string | null;
  name: string;
  icon: string;
  color: string;
  total: number;
  share: number;
}

export const UNCATEGORIZED = { name: 'Sin categoría', icon: 'help-circle-outline', color: '#6E6C78' };

export function byCategory(movements: Movement[], categories: Category[], type: MovementType = 'expense'): CategoryTotal[] {
  const map = new Map<string | null, number>();
  for (const m of movements) {
    if (m.type === type) map.set(m.categoryId, (map.get(m.categoryId) ?? 0) + m.amount);
  }
  const sum = [...map.values()].reduce((a, b) => a + b, 0);
  return [...map.entries()]
    .map(([categoryId, total]) => {
      const c = categories.find((x) => x.id === categoryId) ?? UNCATEGORIZED;
      return { categoryId, name: c.name, icon: c.icon, color: c.color, total, share: sum ? total / sum : 0 };
    })
    .sort((a, b) => b.total - a.total);
}

/**
 * Mes anterior recortado al mismo día que hoy, para comparar peras con peras
 * cuando el mes elegido todavía está en curso.
 */
export function previousMonthComparable(movements: Movement[], key: string, today: string): Movement[] {
  const prev = inMonth(movements, shiftMonth(key, -1));
  if (key !== monthKey(today)) return prev;
  const day = today.slice(8, 10);
  return prev.filter((m) => m.date.slice(8, 10) <= day);
}
