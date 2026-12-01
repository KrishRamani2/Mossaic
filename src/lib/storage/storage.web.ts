import AsyncStorage from '@react-native-async-storage/async-storage';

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

const DATABASE_NAME = 'mm_ritual';
const STORE_NAME = 'app_data';
const MIGRATION_KEY = '@mmritual/migrated_to_indexeddb_v1';
let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open local database.'));
    request.onblocked = () => reject(new Error('Opening the local database was blocked.'));
  });
}

function getDatabase(): Promise<IDBDatabase> {
  if (!databasePromise) {
    databasePromise = initializeDatabase().catch((error: unknown) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

async function initializeDatabase(): Promise<IDBDatabase> {
  const database = await openDatabase();
  const marker = await readValue(database, MIGRATION_KEY);
  if (marker === undefined) {
    const legacyValues = await AsyncStorage.multiGet(Object.values(KEYS));
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const completion = transactionComplete(transaction);
    const store = transaction.objectStore(STORE_NAME);
    legacyValues.forEach(([key, value]) => {
      if (value !== null) store.put(value, key);
    });
    store.put('true', MIGRATION_KEY);
    await completion;
  }
  return database;
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Local database transaction failed.'));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Local database transaction was aborted.'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local database request failed.'));
  });
}

async function readValue(database: IDBDatabase, key: string): Promise<unknown> {
  const transaction = database.transaction(STORE_NAME, 'readonly');
  const completion = transactionComplete(transaction);
  const value = await requestResult(transaction.objectStore(STORE_NAME).get(key));
  await completion;
  return value;
}

async function getItem<T>(key: string): Promise<T | null> {
  const value = await readValue(await getDatabase(), key);
  return value === undefined ? null : (JSON.parse(value as string) as T);
}

async function setItem<T>(key: string, value: T): Promise<void> {
  await setItems([{ key, value }]);
}

async function setItems(items: Array<{ key: string; value: unknown }>): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  const completion = transactionComplete(transaction);
  const store = transaction.objectStore(STORE_NAME);
  items.forEach(({ key, value }) => store.put(JSON.stringify(value), key));
  await completion;
}

async function removeItem(key: string): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  const completion = transactionComplete(transaction);
  transaction.objectStore(STORE_NAME).delete(key);
  await completion;
}

async function clearAll(): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  const completion = transactionComplete(transaction);
  const store = transaction.objectStore(STORE_NAME);
  Object.values(KEYS).forEach((key) => store.delete(key));
  await completion;
}

export const storage = {
  KEYS,
  getItem,
  setItem,
  setItems,
  removeItem,
  clearAll,
};
