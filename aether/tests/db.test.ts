import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';

import * as repo from '../src/data/schema';
import { parseBackup } from '../src/domain/backup';
import { toJSON } from '../src/domain/export';

function testDb(): repo.SqlDb {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => void db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    getAllAsync: async <T>(sql: string, params: (string | number | null)[]) => db.prepare(sql).all(...params) as T[],
  };
}

const input = { type: 'expense' as const, amount: 1500, categoryId: 'food', date: '2026-03-01', note: "asado d'Juan", tags: ['finde'] };

describe('base de datos', () => {
  let db: repo.SqlDb;
  beforeEach(async () => {
    db = testDb();
    await repo.migrate(db);
  });

  it('crea, edita y borra movimientos', async () => {
    const id = await repo.insertMovement(db, input);
    expect((await repo.listMovements(db))[0]).toMatchObject({ ...input, id });
    await repo.updateMovement(db, id, { ...input, amount: 2000, tags: [] });
    expect((await repo.listMovements(db))[0]).toMatchObject({ amount: 2000, tags: [] });
    await repo.deleteMovement(db, id);
    expect(await repo.listMovements(db)).toEqual([]);
  });

  it('migrar dos veces no duplica categorías', async () => {
    const before = (await repo.listCategories(db)).length;
    await repo.migrate(db);
    expect(await repo.listCategories(db)).toHaveLength(before);
  });

  it('archiva categorías sin perder el historial y reinicia de cero', async () => {
    await repo.insertMovement(db, input);
    await repo.archiveCategory(db, 'food');
    expect((await repo.listCategories(db)).find((c) => c.id === 'food')?.archived).toBe(true);
    await repo.setSetting(db, 'goal', '100');
    await repo.setSetting(db, 'goal', '200');
    expect(await repo.getSetting(db, 'goal')).toBe('200');
    await repo.wipeAll(db);
    expect(await repo.listMovements(db)).toEqual([]);
    expect(await repo.getSetting(db, 'goal')).toBeNull();
    expect((await repo.listCategories(db)).find((c) => c.id === 'food')?.archived).toBe(false);
  });
});

describe('respaldo', () => {
  it('lo exportado se importa en una base nueva, sin duplicar al repetirlo', async () => {
    const source = testDb();
    await repo.migrate(source);
    await repo.insertCategory(source, { name: 'Perro', icon: 'paw-outline', color: '#fff', kind: 'expense' });
    await repo.insertMovement(source, input);
    await repo.insertMessage(source, 'user', 'hola');
    const json = toJSON({
      movements: await repo.listMovements(source),
      categories: await repo.listCategories(source),
      messages: await repo.listMessages(source),
      goal: 500,
    });

    const target = testDb();
    await repo.migrate(target);
    await repo.importBackup(target, parseBackup(json));
    await repo.importBackup(target, parseBackup(json));
    expect(await repo.listMovements(target)).toEqual(await repo.listMovements(source));
    expect(await repo.listCategories(target)).toEqual(await repo.listCategories(source));
    expect(await repo.listMessages(target)).toEqual(await repo.listMessages(source));
    expect(await repo.getSetting(target, 'goal')).toBe('500');
  });

  it('rechaza archivos ajenos o con datos inválidos', () => {
    const valid = { app: 'Aether', version: 1, goal: 0, categories: [], messages: [] };
    const bad = { id: 'x', ...input, date: '2026-02-31', createdAt: '' };
    for (const text of ['no es json', 'null', '{}', JSON.stringify({ ...valid, movements: [bad] })]) {
      expect(() => parseBackup(text)).toThrow('respaldo de Aether');
    }
  });
});
