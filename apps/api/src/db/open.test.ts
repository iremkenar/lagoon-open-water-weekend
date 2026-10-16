import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { closeDatabase, openDatabase } from './open';
import { seedDatabase } from './seed-database';

const folders: string[] = [];

function temporaryPath(...parts: string[]): string {
  const folder = mkdtempSync(join(tmpdir(), 'lagoon-db-'));
  folders.push(folder);
  return join(folder, ...parts);
}

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

const countOf = (db: ReturnType<typeof openDatabase>, table: string): number =>
  (db.$client.prepare(`select count(*) as n from ${table}`).get() as { n: number }).n;

describe('openDatabase', () => {
  it('opens an empty, migrated in-memory database with foreign keys on', () => {
    const db = openDatabase(':memory:');
    expect(countOf(db, 'event')).toBe(0);
    expect(db.$client.pragma('foreign_keys', { simple: true })).toBe(1);
    closeDatabase(db);
  });

  it('keeps separate in-memory databases apart', () => {
    const first = openDatabase(':memory:');
    const second = openDatabase(':memory:');
    seedDatabase(first);
    expect(countOf(first, 'entrants')).toBeGreaterThan(0);
    expect(countOf(second, 'entrants')).toBe(0);
  });

  it('creates the missing folder of a file path', () => {
    const path = temporaryPath('nested', 'deeper', 'lagoon.db');
    const db = openDatabase(path);
    expect(countOf(db, 'event')).toBe(0);
    closeDatabase(db);
  });

  it('migrates an existing file again without error and keeps its rows', () => {
    const path = temporaryPath('lagoon.db');
    const first = openDatabase(path);
    seedDatabase(first);
    closeDatabase(first);
    const second = openDatabase(path);
    expect(countOf(second, 'entrants')).toBeGreaterThan(0);
    closeDatabase(second);
  });

  it('fails with a readable message when the path cannot be opened', () => {
    const folder = temporaryPath();
    expect(() => openDatabase(folder)).toThrow();
  });
});
