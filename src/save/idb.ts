/** Minimal promise wrapper around IndexedDB (one object store, string keys). */
export class KvStore {
  private dbp: Promise<IDBDatabase> | null = null;

  constructor(
    private dbName: string,
    private store: string,
    private factory: IDBFactory | undefined = typeof indexedDB !== 'undefined' ? indexedDB : undefined,
  ) {}

  private db(): Promise<IDBDatabase> {
    if (!this.dbp) {
      this.dbp = new Promise((resolve, reject) => {
        if (!this.factory) return reject(new Error('IndexedDB unavailable'));
        const req = this.factory.open(this.dbName, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(this.store)) req.result.createObjectStore(this.store);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
      });
    }
    return this.dbp;
  }

  private async tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.store, mode);
      const req = fn(tx.objectStore(this.store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
    });
  }

  get<T>(key: string): Promise<T | undefined> {
    return this.tx('readonly', (s) => s.get(key) as IDBRequest<T | undefined>);
  }
  async set(key: string, value: unknown): Promise<void> {
    await this.tx('readwrite', (s) => s.put(value, key));
  }
  async delete(key: string): Promise<void> {
    await this.tx('readwrite', (s) => s.delete(key));
  }
  async keys(): Promise<string[]> {
    const k = await this.tx('readonly', (s) => s.getAllKeys());
    return k.map(String);
  }
}
