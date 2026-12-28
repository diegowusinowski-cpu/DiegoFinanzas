import * as SQLite from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { DEFAULT_MODEL } from '../ai/aether';
import type { Backup } from '../domain/backup';
import { toISODate } from '../domain/dates';
import type { Category, ChatMessage, Movement, MovementInput } from '../domain/types';
import { deleteApiKey, getApiKey, saveApiKey } from '../platform/secrets';
import * as repo from './schema';

interface State {
  movements: Movement[];
  categories: Category[];
  messages: ChatMessage[];
  goal: number;
  model: string;
  hasKey: boolean;
}

interface Store extends State {
  today: string;
  addMovement(m: MovementInput): Promise<string>;
  editMovement(id: string, m: MovementInput): Promise<void>;
  removeMovement(id: string): Promise<void>;
  addCategory(c: Pick<Category, 'name' | 'icon' | 'color' | 'kind'>): Promise<void>;
  removeCategory(id: string): Promise<void>;
  addMessage(role: ChatMessage['role'], content: string): Promise<ChatMessage>;
  clearChat(): Promise<void>;
  setGoal(cents: number): Promise<void>;
  setModel(model: string): Promise<void>;
  setKey(key: string | null): Promise<void>;
  restore(backup: Backup): Promise<void>;
  reset(): Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

async function open(): Promise<repo.SqlDb> {
  const db = (await SQLite.openDatabaseAsync('aether.db')) as unknown as repo.SqlDb;
  await repo.migrate(db);
  return db;
}

async function load(db: repo.SqlDb): Promise<State> {
  const [movements, categories, messages, goal, model, key] = await Promise.all([
    repo.listMovements(db),
    repo.listCategories(db),
    repo.listMessages(db),
    repo.getSetting(db, 'goal'),
    repo.getSetting(db, 'model'),
    getApiKey(),
  ]);
  return { movements, categories, messages, goal: Number(goal ?? 0), model: model ?? DEFAULT_MODEL, hasKey: !!key };
}

/** La fecha de hoy, actualizada al volver a la app (puede haber quedado abierta desde ayer). */
function useToday(): string {
  const [today, setToday] = useState(() => toISODate(new Date()));
  useEffect(() => {
    const refresh = () => setToday(toISODate(new Date()));
    const sub = AppState.addEventListener('change', refresh);
    const timer = setInterval(refresh, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return today;
}

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: (error: string | null) => ReactNode }) {
  const [db, setDb] = useState<repo.SqlDb | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = useToday();

  useEffect(() => {
    open()
      .then(async (opened) => {
        setState(await load(opened));
        setDb(opened);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const mutate = useCallback(
    async <T,>(fn: (db: repo.SqlDb) => Promise<T>): Promise<T> => {
      if (!db) throw new Error('La base de datos todavía no está lista.');
      const result = await fn(db);
      setState(await load(db));
      return result;
    },
    [db],
  );

  const value = useMemo<Store | null>(() => {
    if (!state) return null;
    return {
      ...state,
      today,
      addMovement: (m) => mutate((d) => repo.insertMovement(d, m)),
      editMovement: (id, m) => mutate((d) => repo.updateMovement(d, id, m)),
      removeMovement: (id) => mutate((d) => repo.deleteMovement(d, id)),
      addCategory: (c) => mutate((d) => repo.insertCategory(d, c)),
      removeCategory: (id) => mutate((d) => repo.archiveCategory(d, id)),
      addMessage: (role, content) => mutate((d) => repo.insertMessage(d, role, content)),
      clearChat: () => mutate((d) => repo.clearMessages(d)),
      setGoal: (cents) => mutate((d) => repo.setSetting(d, 'goal', String(cents))),
      setModel: (model) => mutate((d) => repo.setSetting(d, 'model', model)),
      setKey: (key) => mutate(() => (key ? saveApiKey(key) : deleteApiKey())),
      restore: (backup) => mutate((d) => repo.importBackup(d, backup)),
      reset: () =>
        mutate(async (d) => {
          await repo.wipeAll(d);
          await deleteApiKey();
        }),
    };
  }, [state, today, mutate]);

  if (!value) return fallback(error);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore fuera de StoreProvider');
  return store;
}
