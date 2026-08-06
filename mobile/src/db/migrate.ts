import type { SQLiteDatabase } from 'expo-sqlite';
import { getExpoDatabase } from './client';

type MigrationJournalEntry = {
  idx: number;
  when: number;
  tag: string;
};

type MigrationBundle = {
  journal: { entries: MigrationJournalEntry[] };
  migrations: Record<string, string>;
};

const MIGRATIONS_TABLE = '__drizzle_migrations';
const STATEMENT_BREAKPOINT = '--> statement-breakpoint';

/**
 * Versao assincrona do migrador do Drizzle para expo-sqlite. O migrador oficial usa o
 * driver sincrono; no worker WASM do navegador isso pode travar em `Sync operation
 * timeout` mesmo depois que o banco abriu corretamente.
 */
export async function migrateDatabase(bundle: MigrationBundle): Promise<void> {
  const database = await getExpoDatabase();

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hash TEXT NOT NULL,
      created_at NUMERIC
    );
  `);

  const latest = await database.getFirstAsync<{ created_at: number | null }>(
    `SELECT created_at FROM ${MIGRATIONS_TABLE} ORDER BY created_at DESC LIMIT 1`
  );
  const latestTimestamp = Number(latest?.created_at ?? 0);

  await runMigrationTransaction(database, bundle, latestTimestamp);
}

async function runMigrationTransaction(
  database: SQLiteDatabase,
  bundle: MigrationBundle,
  latestTimestamp: number
): Promise<void> {
  await database.execAsync('BEGIN');

  try {
    for (const entry of bundle.journal.entries) {
      if (entry.when <= latestTimestamp) continue;

      const key = `m${entry.idx.toString().padStart(4, '0')}`;
      const source = bundle.migrations[key];
      if (!source) throw new Error(`Migracao ausente: ${entry.tag}`);

      for (const statement of source.split(STATEMENT_BREAKPOINT)) {
        if (statement.trim()) await database.execAsync(statement);
      }

      await database.runAsync(
        `INSERT INTO ${MIGRATIONS_TABLE} (hash, created_at) VALUES (?, ?)`,
        '',
        entry.when
      );
    }

    await database.execAsync('COMMIT');
  } catch (error) {
    await database.execAsync('ROLLBACK');
    throw error;
  }
}
