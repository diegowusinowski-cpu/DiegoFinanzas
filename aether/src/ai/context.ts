import { WEEKDAYS, addDays, fromISODate, monthKey, monthName, shiftMonth, weekStart } from '../domain/dates';
import { formatMoney } from '../domain/money';
import { detectPatterns } from '../domain/patterns';
import { balance, between, byCategory, inMonth, previousMonthComparable, totals } from '../domain/stats';
import { TYPE_LABEL, type Category, type Movement } from '../domain/types';

const RECENT_LIMIT = 120;

export interface DataSet {
  movements: Movement[];
  categories: Category[];
  goal: number;
  today: string;
}

const categoryName = (categories: Category[], id: string | null) =>
  categories.find((c) => c.id === id)?.name ?? 'Sin categoría';

export function movementLine(m: Movement, categories: Category[]): string {
  const extra = [m.note && `nota: ${m.note.replace(/\s+/g, ' ')}`, m.tags.length && `etiquetas: ${m.tags.join(', ')}`]
    .filter(Boolean)
    .join(' | ');
  return `${m.date} ${TYPE_LABEL[m.type]} ${formatMoney(m.amount)} ${categoryName(categories, m.categoryId)}${extra ? ` | ${extra}` : ''}`;
}

function period(label: string, list: Movement[], categories: Category[]): string {
  const t = totals(list);
  const cats = byCategory(list, categories)
    .map((c) => `${c.name} ${formatMoney(c.total)}`)
    .join(', ');
  return `${label}: ingresos ${formatMoney(t.income)}, gastos ${formatMoney(t.expense)}, ahorro ${formatMoney(t.saving)}, quedó ${formatMoney(t.income - t.expense)}.${cats ? ` Gastos por categoría: ${cats}.` : ''}`;
}

/** Foto de los números que acompaña cada mensaje. Los totales se calculan acá, no los suma el modelo. */
export function buildSnapshot({ movements, categories, goal, today }: DataSet): string {
  const key = monthKey(today);
  const from = weekStart(today);
  const patterns = detectPatterns(movements, categories, today).map((p) => `• ${p.title}: ${p.detail}`);
  const recent = movements.slice(0, RECENT_LIMIT).map((m) => movementLine(m, categories));
  const hidden = movements.length - recent.length;

  return [
    '<datos>',
    `Hoy es ${WEEKDAYS[fromISODate(today).getDay()]} ${today}.`,
    `Disponible: ${formatMoney(balance(movements))}. Total apartado como ahorro: ${formatMoney(totals(movements).saving)}.`,
    goal > 0 ? `Meta de ahorro mensual: ${formatMoney(goal)}.` : 'No definió meta de ahorro mensual.',
    period(`Esta semana (desde el lunes ${from})`, between(movements, from, today), categories),
    period('Semana anterior', between(movements, addDays(from, -7), addDays(from, -1)), categories),
    period(`Mes actual (${monthName(key)})`, inMonth(movements, key), categories),
    period(`Mismo tramo de ${monthName(shiftMonth(key, -1))}`, previousMonthComparable(movements, key, today), categories),
    period(`${monthName(shiftMonth(key, -1))} completo`, inMonth(movements, shiftMonth(key, -1)), categories),
    patterns.length ? `Patrones detectados:\n${patterns.join('\n')}` : '',
    movements.length
      ? `Movimientos, del más nuevo al más viejo:\n${recent.join('\n')}${hidden > 0 ? `\n(hay ${hidden} más antiguos: usá consultar_movimientos)` : ''}`
      : 'Todavía no cargó ningún movimiento.',
    '</datos>',
  ]
    .filter(Boolean)
    .join('\n');
}

export const QUERY_TOOL = {
  name: 'consultar_movimientos',
  description:
    'Busca en TODO el historial y devuelve cantidad, totales exactos y filas. Usala para períodos o filtros que la foto de datos no cubre.',
  input_schema: {
    type: 'object' as const,
    properties: {
      desde: { type: 'string', description: 'Fecha inicial YYYY-MM-DD (inclusive)' },
      hasta: { type: 'string', description: 'Fecha final YYYY-MM-DD (inclusive)' },
      tipo: { type: 'string', enum: ['gasto', 'ingreso', 'ahorro'] },
      categoria: { type: 'string', description: 'Nombre de la categoría' },
      texto: { type: 'string', description: 'Texto a buscar en notas y etiquetas' },
    },
    additionalProperties: false,
  },
};

const MAX_ROWS = 200;
const TYPES: Record<string, Movement['type']> = { gasto: 'expense', ingreso: 'income', ahorro: 'saving' };

export function runQuery(input: unknown, { movements, categories }: DataSet): string {
  const q = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof q[k] === 'string' ? (q[k] as string).trim() : '');
  const [desde, hasta, tipo, categoria, texto] = ['desde', 'hasta', 'tipo', 'categoria', 'texto'].map(str) as [string, string, string, string, string];
  const found = movements.filter(
    (m) =>
      (!desde || m.date >= desde) &&
      (!hasta || m.date <= hasta) &&
      (!tipo || m.type === TYPES[tipo]) &&
      (!categoria || categoryName(categories, m.categoryId).toLowerCase() === categoria.toLowerCase()) &&
      (!texto || `${m.note} ${m.tags.join(' ')}`.toLowerCase().includes(texto.toLowerCase())),
  );
  const t = totals(found);
  return [
    `${found.length} movimientos. Ingresos ${formatMoney(t.income)}, gastos ${formatMoney(t.expense)}, ahorro ${formatMoney(t.saving)}.`,
    ...found.slice(0, MAX_ROWS).map((m) => movementLine(m, categories)),
    found.length > MAX_ROWS ? `(se muestran ${MAX_ROWS}; los totales incluyen todos)` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
