import type { Category, ChatMessage, Movement } from './types';
import { TYPE_LABEL } from './types';

function csvCell(value: string): string {
  // Evita que una nota que empiece con = + - @ se ejecute como fórmula en una planilla.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",;\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCSV(movements: Movement[], categories: Category[]): string {
  const rows = movements.map((m) =>
    [
      m.date,
      TYPE_LABEL[m.type],
      (m.amount / 100).toFixed(2),
      csvCell(categories.find((c) => c.id === m.categoryId)?.name ?? ''),
      csvCell(m.note),
      csvCell(m.tags.join(' ')),
    ].join(','),
  );
  return ['fecha,tipo,importe,categoria,nota,etiquetas', ...rows].join('\n');
}

export function toJSON(data: { movements: Movement[]; categories: Category[]; goal: number; messages: ChatMessage[] }): string {
  return JSON.stringify(
    { app: 'Aether', version: 1, exportedAt: new Date().toISOString(), amountsIn: 'centavos', ...data },
    null,
    2,
  );
}
