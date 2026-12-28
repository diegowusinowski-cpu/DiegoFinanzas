import { describe, expect, it } from 'vitest';

import { parseUserDate, shiftMonth, weekStart } from '../src/domain/dates';
import { toCSV } from '../src/domain/export';
import { formatMoney, parseAmount } from '../src/domain/money';
import { detectPatterns } from '../src/domain/patterns';
import { balance, previousMonthComparable } from '../src/domain/stats';
import type { Movement, MovementType } from '../src/domain/types';
import { flowLine } from '../src/domain/voice';

const mv = (type: MovementType, pesos: number, date: string, categoryId: string | null = 'food', note = ''): Movement => ({
  id: `${date}-${pesos}-${type}`, type, amount: pesos * 100, categoryId, date, note, tags: [], createdAt: date,
});
const cats = [{ id: 'food', name: 'Comida', icon: 'x', color: '#fff', kind: 'expense' as const, archived: false, builtin: true }];

describe('plata', () => {
  it('interpreta formatos argentinos', () => {
    expect(parseAmount('1.500')).toBe(150000);
    expect(parseAmount('$ 1.234,5')).toBe(123450);
    expect(parseAmount('200000')).toBe(20000000);
    expect(parseAmount('15.50')).toBe(1550);
    for (const bad of ['', '0', '-5', 'abc', '1,2,3']) expect(parseAmount(bad)).toBeNull();
  });
  it('formatea', () => {
    expect(formatMoney(123456750)).toBe('$1.234.567,50');
    expect(formatMoney(-500000)).toBe('-$5.000');
  });
});

describe('fechas', () => {
  it('semana desde el lunes y meses entre años', () => {
    expect(weekStart('2026-03-01')).toBe('2026-02-23');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
  it('rechaza fechas inexistentes', () => {
    expect(parseUserDate('31/02/2026', '2026-03-01')).toBeNull();
    expect(parseUserDate('5/3', '2026-03-10')).toBe('2026-03-05');
  });
});

describe('análisis', () => {
  it('el ahorro sale del disponible', () => {
    expect(balance([mv('income', 100, '2026-03-01'), mv('expense', 30, '2026-03-02'), mv('saving', 20, '2026-03-03')])).toBe(5000);
  });
  it('compara contra el mismo tramo del mes anterior solo si el mes está en curso', () => {
    const list = [mv('expense', 10, '2026-02-05'), mv('expense', 90, '2026-02-25')];
    expect(previousMonthComparable(list, '2026-03', '2026-03-10')).toHaveLength(1);
    expect(previousMonthComparable(list, '2026-03', '2026-04-10')).toHaveLength(2);
  });
  it('detecta viernes, categoría dominante y falta de ahorro', () => {
    // Los viernes de enero-marzo 2026.
    const fridays = ['2026-01-30', '2026-02-06', '2026-02-13', '2026-02-20', '2026-02-27', '2026-03-06', '2026-03-13', '2026-03-20'];
    const ids = detectPatterns(fridays.concat('2026-03-02', '2026-03-03', '2026-03-04').map((d) => mv('expense', 100, d)).concat(mv('expense', 50, '2026-03-05')), cats, '2026-03-21').map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['dominant', 'weekday', 'nosave']));
  });
  it('sin datos no inventa patrones', () => {
    expect(detectPatterns([], cats, '2026-03-21')).toEqual([]);
    expect(flowLine([], 0, '2026-03-21')).toMatch(/No tengo nada|Hoja en blanco/);
  });
});

describe('CSV', () => {
  it('escapa comillas y neutraliza fórmulas', () => {
    const csv = toCSV([mv('expense', 1, '2026-03-01', 'food', '=HYPERLINK("x")')], cats);
    expect(csv.split('\n')[1]).toBe(`2026-03-01,Gasto,1.00,Comida,"'=HYPERLINK(""x"")",`);
  });
});
