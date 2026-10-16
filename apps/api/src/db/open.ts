import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as schema from './schema';

export type AppDatabase = BetterSQLite3Database<typeof schema> & { $client: Database.Database };

export const memoryPath = ':memory:';
const migrationsFolder = join(import.meta.dirname, '..', '..', 'drizzle');

export function openDatabase(path: string): AppDatabase {
  if (path !== memoryPath) mkdirSync(dirname(path), { recursive: true });
  const client = new Database(path);
  client.pragma('foreign_keys = ON');
  const db = drizzle({ client, schema });
  migrate(db, { migrationsFolder });
  return db;
}

export function closeDatabase(db: AppDatabase): void {
  db.$client.close();
}
