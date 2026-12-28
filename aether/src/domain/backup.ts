import type { Category, ChatMessage, Movement, MovementType } from './types';

export interface Backup {
  movements: Movement[];
  categories: Category[];
  messages: ChatMessage[];
  goal: number;
}

const INVALID = 'El archivo no es un respaldo de Aether o está dañado. No toqué nada.';

const isText = (v: unknown): v is string => typeof v === 'string';
const isType = (v: unknown): v is MovementType => v === 'expense' || v === 'income' || v === 'saving';
const isCents = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isDate = (v: unknown): v is string =>
  isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

function list<T>(value: unknown, map: (item: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) throw new Error(INVALID);
  return value.map((item) => {
    if (!item || typeof item !== 'object') throw new Error(INVALID);
    return map(item as Record<string, unknown>);
  });
}

/** Valida el respaldo JSON completo antes de que se escriba una sola fila. */
export function parseBackup(json: string): Backup {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(json) as Record<string, unknown>;
  } catch {
    throw new Error(INVALID);
  }
  if (!raw || raw.app !== 'Aether' || raw.version !== 1 || !isCents(raw.goal)) throw new Error(INVALID);

  return {
    goal: raw.goal,
    categories: list(raw.categories, (c) => {
      if (!isText(c.id) || !isText(c.name) || !isText(c.icon) || !isText(c.color) || !isType(c.kind)) throw new Error(INVALID);
      return { id: c.id, name: c.name, icon: c.icon, color: c.color, kind: c.kind, archived: c.archived === true, builtin: c.builtin === true };
    }),
    movements: list(raw.movements, (m) => {
      const { id, type, amount, categoryId, date, note, tags, createdAt } = m;
      if (!isText(id) || !isType(type) || !isCents(amount) || amount === 0 || !isDate(date)) throw new Error(INVALID);
      if (!(categoryId === null || isText(categoryId)) || !isText(note) || !isText(createdAt)) throw new Error(INVALID);
      if (!Array.isArray(tags) || !tags.every(isText)) throw new Error(INVALID);
      return { id, type, amount, categoryId, date, note, tags, createdAt };
    }),
    messages: list(raw.messages, (m) => {
      if (!isText(m.id) || (m.role !== 'user' && m.role !== 'assistant') || !isText(m.content) || !isText(m.createdAt)) throw new Error(INVALID);
      return { id: m.id, role: m.role, content: m.content, createdAt: m.createdAt };
    }),
  };
}
