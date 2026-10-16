import { openDatabase, type AppDatabase } from './open';
import { seedData, seedDatabase, type SeedData } from './seed-database';

export function createTestDatabase(overrides: Partial<SeedData> = {}): AppDatabase {
  const db = openDatabase(':memory:');
  seedDatabase(db, { ...seedData, ...overrides });
  return db;
}
