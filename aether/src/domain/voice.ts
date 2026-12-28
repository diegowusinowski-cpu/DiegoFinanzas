import { monthKey } from './dates';
import { formatMoney } from './money';
import { inMonth, totals } from './stats';
import type { Movement } from './types';

const LINES = {
  empty: [
    'No tengo nada que juzgar todavía. Cargá algo y empezamos.',
    'Hoja en blanco. Disfrutalo, es la última vez que tus números se ven impecables.',
  ],
  overspend: [
    'Estás gastando como si te sobrara. Spoiler: no te sobra.',
    'Sale más de lo que entra. Eso tiene un nombre y no es "estilo de vida".',
    'La matemática no está de tu lado este mes.',
  ],
  tight: [
    'Vas al límite. Un impulso más y esto se pone interesante.',
    'Queda poco aire. Elegí bien el próximo capricho.',
  ],
  goal: [
    'Meta cumplida. No me esperaba esto de vos, y lo digo con cariño.',
    'Llegaste a la meta. Disciplina real, no la de enero.',
  ],
  good: [
    'Venís prolijo. Seguí así, sin festejar con la tarjeta.',
    'Buen ritmo. Aburrido, sensato, exactamente lo que necesitabas.',
  ],
  neutral: [
    'Vas bien, sin épica. El ahorro todavía está esperando que lo mires.',
    'Ni desastre ni gloria. Todavía hay mes para decidir cuál querés.',
  ],
};

/** Frase corta del Flujo. Es local a propósito: el inicio funciona sin internet. */
export function flowLine(movements: Movement[], goal: number, today: string): string {
  const month = inMonth(movements, monthKey(today));
  const t = totals(month);
  let pool = LINES.neutral;
  if (movements.length === 0) pool = LINES.empty;
  else if (t.expense > t.income && t.income > 0) pool = LINES.overspend;
  else if (goal > 0 && t.saving >= goal) pool = LINES.goal;
  else if (t.income > 0 && t.expense > t.income * 0.85) pool = LINES.tight;
  else if ((goal > 0 && t.saving >= goal * 0.5) || (t.income > 0 && t.expense < t.income * 0.5)) pool = LINES.good;
  const line = pool[Number(today.slice(8, 10)) % pool.length] ?? '';
  if (t.income === 0 && t.expense > 0) return `Llevás ${formatMoney(t.expense)} gastados y ningún ingreso cargado. Contame de dónde sale.`;
  return line;
}
