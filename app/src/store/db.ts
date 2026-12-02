import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'ltk-spa';

const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase> | null = null;

export function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains('progress')) database.createObjectStore('progress');
      if (!database.objectStoreNames.contains('quiz')) database.createObjectStore('quiz');
      if (!database.objectStoreNames.contains('words')) database.createObjectStore('words');
    },
  });
  return dbPromise;
}
