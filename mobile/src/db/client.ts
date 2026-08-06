import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import * as schema from './schema';

export const DATABASE_NAME = 'meu-erp.db';

/**
 * No web o SQLite roda em um worker WebAssembly. Abrir com `openDatabaseSync` durante o
 * import usa o busy loop do expo-sqlite antes de o worker terminar de carregar e pode
 * estourar em "Sync operation timeout". Por isso o navegador inicializa de forma
 * assincrona; em Android/iOS a abertura sincrona continua segura e imediata.
 */

let instance: SQLiteDatabase | null = null;
let failure: Error | null = null;
let initialization: Promise<void> | null = null;

const OPEN_OPTIONS = { enableChangeListener: true } as const;
const PRAGMAS = 'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;';

function rememberFailure(error: unknown): Error {
  failure = error instanceof Error ? error : new Error(String(error));
  instance = null;
  return failure;
}

if (Platform.OS !== 'web') {
  try {
    instance = openDatabaseSync(DATABASE_NAME, OPEN_OPTIONS);
    instance.execSync(PRAGMAS);
  } catch (error) {
    rememberFailure(error);
  }
}

/**
 * Abre e prepara o banco antes que as migracoes ou live queries sejam montadas.
 * Chamadas repetidas compartilham a mesma inicializacao.
 */
export function initializeDatabase(): Promise<void> {
  if (instance) return Promise.resolve();
  if (failure) return Promise.reject(failure);
  if (initialization) return initialization;

  initialization = (async () => {
    try {
      const opened = await openDatabaseAsync(DATABASE_NAME, OPEN_OPTIONS);
      await opened.execAsync(PRAGMAS);
      instance = opened;
    } catch (error) {
      throw rememberFailure(error);
    }
  })();

  return initialization;
}

export function getDatabaseError(): Error | null {
  return failure;
}

function requireDatabase(): SQLiteDatabase {
  if (instance) return instance;
  throw failure ?? new Error('O banco ainda esta sendo preparado.');
}

export async function getExpoDatabase(): Promise<SQLiteDatabase> {
  await initializeDatabase();
  return requireDatabase();
}

/**
 * O Drizzle precisa de uma referencia estavel durante os imports. O proxy adia o acesso
 * ao cliente real ate depois de `initializeDatabase`, sem abrir o banco sincronicamente
 * no navegador.
 */
const deferredClient = new Proxy({} as SQLiteDatabase, {
  get(_target, property) {
    const database = requireDatabase();
    const value = Reflect.get(database, property, database);
    return typeof value === 'function' ? value.bind(database) : value;
  }
});

export const expoDb = deferredClient;

/**
 * Construir o Drizzle nao toca no cliente — a conexao so e usada quando uma consulta
 * executa. Por isso da para montar mesmo com o banco indisponivel: `_layout.tsx` corta a
 * renderizacao antes de qualquer execucao.
 */
export const db = drizzle(deferredClient, { schema });

export type Database = typeof db;
