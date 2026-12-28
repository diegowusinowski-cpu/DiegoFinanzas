import type { Backup } from '../domain/backup';
import type { Category, ChatMessage, Movement, MovementInput, MovementType } from '../domain/types';

/** Subconjunto de expo-sqlite que usa la app; los tests lo implementan sobre node:sqlite. */
export interface SqlDb {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number | null)[]): Promise<T[]>;
}

type Seed = [id: string, name: string, icon: string, color: string, kind: MovementType];

const DEFAULT_CATEGORIES: Seed[] = [
  ['food', 'Comida', 'restaurant-outline', '#F2A65A', 'expense'],
  ['market', 'Súper', 'cart-outline', '#C9D36B', 'expense'],
  ['transport', 'Transporte', 'bus-outline', '#6FB7E8', 'expense'],
  ['home', 'Casa', 'home-outline', '#B59AF0', 'expense'],
  ['bills', 'Servicios', 'flash-outline', '#E8D26F', 'expense'],
  ['fun', 'Salidas', 'wine-outline', '#F07FA8', 'expense'],
  ['health', 'Salud', 'medkit-outline', '#6FD3B5', 'expense'],
  ['shopping', 'Compras', 'bag-outline', '#E88F7A', 'expense'],
  ['subs', 'Suscripciones', 'repeat-outline', '#8F9BF5', 'expense'],
  ['other', 'Otros', 'ellipsis-horizontal-circle-outline', '#A6A3B0', 'expense'],
  ['salary', 'Sueldo', 'briefcase-outline', '#7FD6A4', 'income'],
  ['freelance', 'Changas', 'laptop-outline', '#9BE08A', 'income'],
  ['gift', 'Regalos', 'gift-outline', '#8BD8D0', 'income'],
  ['other-in', 'Otros', 'add-circle-outline', '#A8CBB5', 'income'],
  ['reserve', 'Colchón', 'shield-checkmark-outline', '#8FC7FF', 'saving'],
  ['trip', 'Viaje', 'airplane-outline', '#7FE0F0', 'saving'],
  ['invest', 'Inversión', 'trending-up-outline', '#A9B8FF', 'saving'],
];

async function seed(db: SqlDb) {
  for (const [id, name, icon, color, kind] of DEFAULT_CATEGORIES) {
    await db.runAsync(
      'INSERT OR IGNORE INTO categories (id, name, icon, color, kind, archived, builtin) VALUES (?, ?, ?, ?, ?, 0, 1)',
      [id, name, icon, color, kind],
    );
  }
}

export async function migrate(db: SqlDb): Promise<void> {
  const [row] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  if ((row?.user_version ?? 0) >= 1) return;
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT NOT NULL, color TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('expense','income','saving')),
      archived INTEGER NOT NULL DEFAULT 0, builtin INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS movements (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('expense','income','saving')),
      amount INTEGER NOT NULL CHECK (amount > 0),
      category_id TEXT REFERENCES categories(id),
      date TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS movements_date ON movements(date);
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, role TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  await seed(db);
  await db.execAsync('PRAGMA user_version = 1');
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface MovementRow {
  id: string; type: MovementType; amount: number; category_id: string | null;
  date: string; note: string; tags: string; created_at: string;
}

export async function listMovements(db: SqlDb): Promise<Movement[]> {
  const rows = await db.getAllAsync<MovementRow>('SELECT * FROM movements ORDER BY date DESC, created_at DESC, rowid DESC', []);
  return rows.map((r) => ({
    id: r.id, type: r.type, amount: r.amount, categoryId: r.category_id,
    date: r.date, note: r.note, tags: JSON.parse(r.tags) as string[], createdAt: r.created_at,
  }));
}

export async function insertMovement(db: SqlDb, m: MovementInput): Promise<string> {
  const id = newId();
  await db.runAsync(
    'INSERT INTO movements (id, type, amount, category_id, date, note, tags, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, m.type, m.amount, m.categoryId, m.date, m.note, JSON.stringify(m.tags), new Date().toISOString()],
  );
  return id;
}

export async function updateMovement(db: SqlDb, id: string, m: MovementInput): Promise<void> {
  await db.runAsync(
    'UPDATE movements SET type = ?, amount = ?, category_id = ?, date = ?, note = ?, tags = ? WHERE id = ?',
    [m.type, m.amount, m.categoryId, m.date, m.note, JSON.stringify(m.tags), id],
  );
}

export async function deleteMovement(db: SqlDb, id: string): Promise<void> {
  await db.runAsync('DELETE FROM movements WHERE id = ?', [id]);
}

export async function listCategories(db: SqlDb): Promise<Category[]> {
  const rows = await db.getAllAsync<Omit<Category, 'archived' | 'builtin'> & { archived: number; builtin: number }>(
    'SELECT * FROM categories ORDER BY rowid', [],
  );
  return rows.map((r) => ({ ...r, archived: r.archived === 1, builtin: r.builtin === 1 }));
}

export async function insertCategory(db: SqlDb, c: Pick<Category, 'name' | 'icon' | 'color' | 'kind'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO categories (id, name, icon, color, kind, archived, builtin) VALUES (?, ?, ?, ?, ?, 0, 0)',
    [newId(), c.name, c.icon, c.color, c.kind],
  );
}

/** Se archiva en vez de borrar: el historial conserva el nombre. */
export async function archiveCategory(db: SqlDb, id: string): Promise<void> {
  await db.runAsync('UPDATE categories SET archived = 1 WHERE id = ?', [id]);
}

export async function listMessages(db: SqlDb): Promise<ChatMessage[]> {
  const rows = await db.getAllAsync<{ id: string; role: ChatMessage['role']; content: string; created_at: string }>(
    'SELECT * FROM messages ORDER BY created_at, rowid', [],
  );
  return rows.map((r) => ({ id: r.id, role: r.role, content: r.content, createdAt: r.created_at }));
}

export async function insertMessage(db: SqlDb, role: ChatMessage['role'], content: string): Promise<ChatMessage> {
  const msg = { id: newId(), role, content, createdAt: new Date().toISOString() };
  await db.runAsync('INSERT INTO messages (id, role, content, created_at) VALUES (?, ?, ?, ?)', [msg.id, role, content, msg.createdAt]);
  return msg;
}

export async function clearMessages(db: SqlDb): Promise<void> {
  await db.runAsync('DELETE FROM messages', []);
}

export async function getSetting(db: SqlDb, key: string): Promise<string | null> {
  const [row] = await db.getAllAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setSetting(db: SqlDb, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
}

/**
 * Suma un respaldo a lo que ya hay: lo que coincide por id se actualiza, nada se borra.
 * Todo o nada.
 */
export async function importBackup(db: SqlDb, backup: Backup): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    for (const c of backup.categories) {
      await db.runAsync(
        `INSERT INTO categories (id, name, icon, color, kind, archived, builtin) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, icon = excluded.icon, color = excluded.color,
         kind = excluded.kind, archived = excluded.archived`,
        [c.id, c.name, c.icon, c.color, c.kind, c.archived ? 1 : 0, c.builtin ? 1 : 0],
      );
    }
    for (const m of backup.movements) {
      await db.runAsync(
        `INSERT OR REPLACE INTO movements (id, type, amount, category_id, date, note, tags, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [m.id, m.type, m.amount, m.categoryId, m.date, m.note, JSON.stringify(m.tags), m.createdAt],
      );
    }
    for (const m of backup.messages) {
      await db.runAsync('INSERT OR IGNORE INTO messages (id, role, content, created_at) VALUES (?, ?, ?, ?)', [m.id, m.role, m.content, m.createdAt]);
    }
    if (backup.goal > 0) await setSetting(db, 'goal', String(backup.goal));
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}

export async function wipeAll(db: SqlDb): Promise<void> {
  await db.execAsync('DELETE FROM movements; DELETE FROM messages; DELETE FROM settings; DELETE FROM categories;');
  await seed(db);
}
