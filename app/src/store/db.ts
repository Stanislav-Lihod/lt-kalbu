import { openDB, type IDBPDatabase } from 'idb';

/** Общая база для прогресса уроков и результатов теста. */
const DB_NAME = 'ltk-spa';

/**
 * Версия 2: в первой версии хранилище `quiz` не создавалось, если базу
 * открывал `progress.ts`. Апгрейд досоздаёт недостающее хранилище.
 */
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase> | null = null;

export function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains('progress')) database.createObjectStore('progress');
      if (!database.objectStoreNames.contains('quiz')) database.createObjectStore('quiz');
    },
  });
  return dbPromise;
}
