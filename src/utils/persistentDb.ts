/**
 * High-capacity browser persistence engine using IndexedDB (supports hundreds of MBs of photos & data)
 * with automatic, non-destructive migration from legacy localStorage keys.
 * Prevents QuotaExceededError when admins upload multiple photos across Places, Food, Photography, Store, and Quiz.
 */

const DB_NAME = 'foc_persistent_cms_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';
const MAX_LOCALSTORAGE_MIRROR_CHARS = 180_000;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function dbGet<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result !== undefined ? (req.result as T) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function dbSet<T>(key: string, value: T): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function dbDelete(key: string): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Safely persists data to IndexedDB first (large capacity, zero quota errors).
 * Mirrors to localStorage ONLY when payload is small (<180KB); otherwise clears oversized
 * legacy localStorage copies AFTER IndexedDB confirms save so localStorage never overflows.
 */
export async function persistData<T>(key: string, value: T): Promise<boolean> {
  const idbSaved = await dbSet(key, value);

  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    if (serialized.length < MAX_LOCALSTORAGE_MIRROR_CHARS) {
      try {
        localStorage.setItem(key, serialized);
        return true;
      } catch {
        // Fallback: if localStorage is full, remove this key from localStorage if IndexedDB already saved it
        if (idbSaved) {
          try {
            localStorage.removeItem(key);
          } catch {
            // ignore
          }
        }
        return idbSaved;
      }
    } else if (idbSaved) {
      // Payload is image-heavy and safely saved in IndexedDB; free localStorage slot so it never throws QuotaExceededError
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
      return true;
    }
  } catch {
    // ignore serialization errors
  }

  return idbSaved;
}

/**
 * Loads persisted data from IndexedDB, or migrates non-destructively from localStorage if found there first.
 */
export async function loadPersistedData<T>(key: string, fallbackKeys: string[] = []): Promise<T | null> {
  const fromDb = await dbGet<T>(key);
  if (fromDb !== null) {
    return fromDb;
  }

  // Try legacy localStorage keys and migrate to IndexedDB without losing anything
  const keysToTry = [key, ...fallbackKeys];
  for (const lsKey of keysToTry) {
    try {
      const raw = localStorage.getItem(lsKey);
      if (raw !== null) {
        let parsed: T;
        try {
          parsed = JSON.parse(raw) as T;
        } catch {
          parsed = raw as unknown as T;
        }
        await dbSet(key, parsed);
        return parsed;
      }
    } catch {
      // continue
    }
  }

  return null;
}

/**
 * Synchronous lightweight read from localStorage for initial first-paint before async IndexedDB hydration completes.
 */
export function readSyncCache<T>(key: string, fallbackKeys: string[] = []): T | null {
  for (const k of [key, ...fallbackKeys]) {
    try {
      const raw = localStorage.getItem(k);
      if (raw !== null) {
        try {
          return JSON.parse(raw) as T;
        } catch {
          return raw as unknown as T;
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}
