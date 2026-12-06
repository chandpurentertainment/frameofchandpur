const PENDING_SYNC_KEY = 'foc_pending_cloud_sync_v1';

export type SyncStatus = 'saving' | 'pending' | 'synced';

export interface PendingSyncQueue {
  upserts: Record<string, string[]>;
  deletes: Record<string, string[]>;
  settingsDirty: boolean;
}

const EMPTY_QUEUE: PendingSyncQueue = {
  upserts: {},
  deletes: {},
  settingsDirty: false,
};

// In-memory tracking for active Firestore writes & listeners for real-time UI feedback
const inFlightKeys = new Set<string>();
const syncListeners = new Set<() => void>();

function notifySyncListeners(): void {
  syncListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeSyncState(listener: () => void): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

export function sanitizeSyncId(raw: string | number): string {
  const normalized = String(raw)
    .trim()
    .replace(/[^a-zA-Z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (normalized || `item-${Date.now()}`).slice(0, 128);
}

function makeKey(collectionName: string, rawId: string | number): string {
  return `${collectionName}:${sanitizeSyncId(rawId)}`;
}

export function markSyncInFlight(collectionName: string, rawId: string | number): void {
  inFlightKeys.add(makeKey(collectionName, rawId));
  notifySyncListeners();
}

export function clearSyncInFlight(collectionName: string, rawId: string | number): void {
  const key = makeKey(collectionName, rawId);
  if (inFlightKeys.delete(key)) {
    notifySyncListeners();
  }
}

export function getInFlightCount(): number {
  return inFlightKeys.size;
}

export function getPendingQueue(): PendingSyncQueue {
  if (typeof window === 'undefined') {
    return { upserts: {}, deletes: {}, settingsDirty: false };
  }
  try {
    const raw = window.localStorage.getItem(PENDING_SYNC_KEY);
    if (!raw) return { upserts: {}, deletes: {}, settingsDirty: false };
    const parsed = JSON.parse(raw) as Partial<PendingSyncQueue>;
    return {
      upserts: parsed.upserts && typeof parsed.upserts === 'object' ? { ...parsed.upserts } : {},
      deletes: parsed.deletes && typeof parsed.deletes === 'object' ? { ...parsed.deletes } : {},
      settingsDirty: Boolean(parsed.settingsDirty),
    };
  } catch {
    return { ...EMPTY_QUEUE, upserts: {}, deletes: {} };
  }
}

function savePendingQueue(queue: PendingSyncQueue): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(queue));
  } catch {
    // ignore quota issues
  }
  notifySyncListeners();
}

export function queuePendingUpsert(collectionName: string, rawId: string | number): void {
  const docId = sanitizeSyncId(rawId);
  const q = getPendingQueue();
  const curUpserts = new Set(q.upserts[collectionName] || []);
  curUpserts.add(docId);
  q.upserts[collectionName] = Array.from(curUpserts);

  if (q.deletes[collectionName]) {
    q.deletes[collectionName] = q.deletes[collectionName].filter((id) => id !== docId);
    if (q.deletes[collectionName].length === 0) {
      delete q.deletes[collectionName];
    }
  }
  savePendingQueue(q);
}

export function clearPendingUpsert(collectionName: string, rawId: string | number): void {
  const docId = sanitizeSyncId(rawId);
  const q = getPendingQueue();
  if (!q.upserts[collectionName]) return;
  const next = q.upserts[collectionName].filter((id) => id !== docId);
  if (next.length === 0) {
    delete q.upserts[collectionName];
  } else {
    q.upserts[collectionName] = next;
  }
  savePendingQueue(q);
}

export function clearCollectionPendingUpserts(collectionName: string): void {
  const q = getPendingQueue();
  if (q.upserts[collectionName]) {
    delete q.upserts[collectionName];
    savePendingQueue(q);
  }
}

export function prunePendingCollection(
  collectionName: string,
  validRawIds: Array<string | number>
): boolean {
  const q = getPendingQueue();
  const current = q.upserts[collectionName];
  if (!current || current.length === 0) return false;
  const validSet = new Set(validRawIds.map((id) => sanitizeSyncId(id)));
  const filtered = current.filter((id) => validSet.has(sanitizeSyncId(id)));
  if (filtered.length === current.length) return false;
  if (filtered.length === 0) {
    delete q.upserts[collectionName];
  } else {
    q.upserts[collectionName] = filtered;
  }
  savePendingQueue(q);
  return true;
}

export function queuePendingDelete(collectionName: string, rawId: string | number): void {
  const docId = sanitizeSyncId(rawId);
  const q = getPendingQueue();
  const curDeletes = new Set(q.deletes[collectionName] || []);
  curDeletes.add(docId);
  q.deletes[collectionName] = Array.from(curDeletes);

  if (q.upserts[collectionName]) {
    q.upserts[collectionName] = q.upserts[collectionName].filter((id) => id !== docId);
    if (q.upserts[collectionName].length === 0) {
      delete q.upserts[collectionName];
    }
  }
  savePendingQueue(q);
}

export function clearPendingDelete(collectionName: string, rawId: string | number): void {
  const docId = sanitizeSyncId(rawId);
  const q = getPendingQueue();
  if (!q.deletes[collectionName]) return;
  const next = q.deletes[collectionName].filter((id) => id !== docId);
  if (next.length === 0) {
    delete q.deletes[collectionName];
  } else {
    q.deletes[collectionName] = next;
  }
  savePendingQueue(q);
}

export function markSettingsDirty(): void {
  const q = getPendingQueue();
  q.settingsDirty = true;
  savePendingQueue(q);
}

export function clearSettingsDirty(): void {
  const q = getPendingQueue();
  if (!q.settingsDirty) return;
  q.settingsDirty = false;
  savePendingQueue(q);
}

export function getPendingSyncCount(): number {
  const q = getPendingQueue();
  let count = q.settingsDirty ? 1 : 0;
  for (const ids of Object.values(q.upserts)) {
    count += Array.isArray(ids) ? ids.length : 0;
  }
  for (const ids of Object.values(q.deletes)) {
    count += Array.isArray(ids) ? ids.length : 0;
  }
  return count;
}

export function getItemSyncStatus(collectionName: string, rawId: string | number): SyncStatus {
  const docId = sanitizeSyncId(rawId);
  if (inFlightKeys.has(makeKey(collectionName, docId))) {
    return 'saving';
  }
  const q = getPendingQueue();
  if (
    (q.upserts[collectionName] && q.upserts[collectionName].includes(docId)) ||
    (q.deletes[collectionName] && q.deletes[collectionName].includes(docId))
  ) {
    return 'pending';
  }
  return 'synced';
}

export function getGlobalSyncStatus(): SyncStatus {
  if (inFlightKeys.size > 0) {
    return 'saving';
  }
  if (getPendingSyncCount() > 0) {
    return 'pending';
  }
  return 'synced';
}

/**
 * Merges incoming Firestore collection snapshot with local unsynced edits and deletes
 * so local additions, modifications, uploaded photos, and deletions are NEVER overwritten
 * by stale cloud snapshots on reload or page refresh.
 */
export function mergeCollectionWithPending<T extends { id: string | number }>(
  collectionName: string,
  cloudItems: T[],
  currentLocalItems: T[],
  extraExcludedIds: string[] = []
): T[] {
  const q = getPendingQueue();
  const pendingDeleteSet = new Set([
    ...(q.deletes[collectionName] || []).map((id) => sanitizeSyncId(id)),
    ...extraExcludedIds.map((id) => sanitizeSyncId(id)),
  ]);
  const pendingUpsertSet = new Set(
    (q.upserts[collectionName] || []).map((id) => sanitizeSyncId(id))
  );

  const localById = new Map<string, T>();
  for (const item of currentLocalItems) {
    localById.set(sanitizeSyncId(item.id), item);
  }

  const seenIds = new Set<string>();
  const resolvedFromCloud: T[] = [];

  for (const cloudItem of cloudItems) {
    const sid = sanitizeSyncId(cloudItem.id);
    if (pendingDeleteSet.has(sid)) continue;
    seenIds.add(sid);
    if (pendingUpsertSet.has(sid) && localById.has(sid)) {
      resolvedFromCloud.push(localById.get(sid)!);
    } else {
      resolvedFromCloud.push(cloudItem);
    }
  }

  // Prepend brand-new local items queued for upsert that do not yet exist in Firestore
  const pendingNewLocal: T[] = [];
  for (const pendingId of pendingUpsertSet) {
    if (!seenIds.has(pendingId) && !pendingDeleteSet.has(pendingId) && localById.has(pendingId)) {
      pendingNewLocal.push(localById.get(pendingId)!);
      seenIds.add(pendingId);
    }
  }

  return [...pendingNewLocal, ...resolvedFromCloud];
}
