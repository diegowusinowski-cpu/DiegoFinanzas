import { WEEKDAYS, addDays, fromISODate, monthKey } from './dates';
import { formatMoney } from './money';
import { between, byCategory, inMonth, previousMonthComparable, totals } from './stats';
import type { Category, Movement } from './types';

export interface Pattern {
  id: string;
  tone: 'alert' | 'warn' | 'good';
  title: string;
  detail: string;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function detectPatterns(movements: Movement[], categories: Category[], today: string): Pattern[] {
  const out: Pattern[] = [];
  const key = monthKey(today);
  const month = inMonth(movements, key);
  const t = totals(month);
  const day = Number(today.slice(8, 10));

  if (t.income > 0 && t.expense > t.income) {
    out.push({
      id: 'overspend',
      tone: 'alert',
      title: 'Sale más de lo que entra',
      detail: `Este mes gastaste ${formatMoney(t.expense - t.income)} más de lo que ingresó.`,
    });
  }

  const cats = byCategory(month, categories);
  const top = cats[0];
  const monthExpenses = month.filter((m) => m.type === 'expense');
  if (top && top.categoryId && top.share >= 0.35 && monthExpenses.length >= 5) {
    out.push({
      id: 'dominant',
      tone: 'warn',
      title: `${top.name} se está comiendo el margen`,
      detail: `${pct(top.share)} de tus gastos del mes (${formatMoney(top.total)}).`,
    });
  }

  const recent = between(movements, addDays(today, -89), today).filter((m) => m.type === 'expense');
  if (recent.length >= 8) {
    const perDay = new Array<number>(7).fill(0);
    for (const m of recent) {
      const wd = fromISODate(m.date).getDay();
      perDay[wd] = (perDay[wd] ?? 0) + m.amount;
    }
    const max = Math.max(...perDay);
    const share = max / perDay.reduce((a, b) => a + b, 0);
    if (share >= 0.28) {
      const name = WEEKDAYS[perDay.indexOf(max)] ?? '';
      const plural = name.endsWith('s') ? name : `${name}s`;
      out.push({
        id: 'weekday',
        tone: 'warn',
        title: `Gastás mucho los ${plural}`,
        detail: `${pct(share)} de tu gasto de los últimos 90 días cae ahí.`,
      });
    }
  }

  const prevCats = byCategory(previousMonthComparable(movements, key, today), categories);
  for (const c of cats) {
    const before = prevCats.find((p) => p.categoryId === c.categoryId)?.total ?? 0;
    if (before > 0 && c.total >= before * 1.3 && c.share >= 0.1) {
      out.push({
        id: `rise-${c.categoryId}`,
        tone: 'warn',
        title: `${c.name} viene subiendo`,
        detail: `${pct(c.total / before - 1)} más que a esta altura del mes pasado.`,
      });
      break;
    }
  }

  if (monthExpenses.length >= 12) {
    const avg = t.expense / monthExpenses.length;
    const small = monthExpenses.filter((m) => m.amount < avg * 0.4);
    if (small.length >= 8) {
      const sum = small.reduce((a, m) => a + m.amount, 0);
      out.push({
        id: 'ants',
        tone: 'warn',
        title: 'Gastos hormiga',
        detail: `${small.length} gastos chicos suman ${formatMoney(sum)}. Chicos, pero organizados.`,
      });
    }
  }

  if (t.saving === 0 && day > 10 && month.length > 0) {
    out.push({ id: 'nosave', tone: 'alert', title: 'Cero ahorro', detail: `Van ${day} días del mes y no apartaste nada.` });
  } else if (t.income > 0 && t.saving / t.income >= 0.15) {
    out.push({ id: 'saver', tone: 'good', title: 'Estás apartando en serio', detail: `Ahorraste el ${pct(t.saving / t.income)} de lo que entró.` });
  }

  return out;
}
