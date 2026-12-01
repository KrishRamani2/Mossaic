import AsyncStorage from '@react-native-async-storage/async-storage';
import { openDatabaseAsync, SQLiteDatabase } from 'expo-sqlite';

const KEYS = {
  SETTINGS: '@mmritual/settings',
  USER_PRODUCTS: '@mmritual/user_products',
  CUSTOM_PRODUCTS: '@mmritual/custom_products',
  ROUTINES: '@mmritual/routines',
  ROUTINE_ITEMS: '@mmritual/routine_items',
  USAGE_LOGS: '@mmritual/usage_logs',
  REFLECTIONS: '@mmritual/reflections',
  ONBOARDING: '@mmritual/onboarding',
  DEMO_LOADED: '@mmritual/demo_loaded',
};

const DATABASE_NAME = 'mm_ritual.db';
const MIGRATION_KEY = '@mmritual/migrated_to_sqlite_v1';
let databasePromise: Promise<SQLiteDatabase> | undefined;

async function initializeDatabase(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync(DATABASE_NAME);
  await database.execAsync(
    'CREATE TABLE IF NOT EXISTS app_data (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);'
  );

  const migration = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_data WHERE key = ?',
    MIGRATION_KEY
  );

  if (!migration) {
    const legacyValues = await AsyncStorage.multiGet(Object.values(KEYS));
    await database.withExclusiveTransactionAsync(async (transaction) => {
      for (const [key, value] of legacyValues) {
        if (value !== null) {
          await transaction.runAsync(
            'INSERT OR IGNORE INTO app_data (key, value) VALUES (?, ?)',
            key,
            value
          );
        }
      }

      await transaction.runAsync(
        'INSERT OR REPLACE INTO app_data (key, value) VALUES (?, ?)',
        MIGRATION_KEY,
        'true'
      );
    });
  }

  return database;
}

function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initializeDatabase().catch((error: unknown) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

async function getItem<T>(key: string): Promise<T | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_data WHERE key = ?',
    key
  );
  return row ? (JSON.parse(row.value) as T) : null;
}

async function setItem<T>(key: string, value: T): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT OR REPLACE INTO app_data (key, value) VALUES (?, ?)',
    key,
    JSON.stringify(value)
  );
}

async function setItems(items: Array<{ key: string; value: unknown }>): Promise<void> {
  const database = await getDatabase();
  await database.withExclusiveTransactionAsync(async (transaction) => {
    for (const { key, value } of items) {
      await transaction.runAsync(
        'INSERT OR REPLACE INTO app_data (key, value) VALUES (?, ?)',
        key,
        JSON.stringify(value)
      );
    }
  });
}

async function removeItem(key: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM app_data WHERE key = ?', key);
}

async function clearAll(): Promise<void> {
  const database = await getDatabase();
  await database.withExclusiveTransactionAsync(async (transaction) => {
    for (const key of Object.values(KEYS)) {
      await transaction.runAsync('DELETE FROM app_data WHERE key = ?', key);
    }
  });
}

export const storage = {
  KEYS,
  getItem,
  setItem,
  setItems,
  removeItem,
  clearAll,
};
