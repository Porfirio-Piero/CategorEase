// CategorEase — Storage Layer (localStorage + IndexedDB)
import { Transaction, TransactionSet, BookkeeperSettings, DEFAULT_CATEGORIES, DEFAULT_REMINDER_SCHEDULE } from './types';

const SETTINGS_KEY = 'categorizease_settings';
const SETS_KEY = 'categorizease_sets';

// ---- Bookkeeper Settings ----

export function getSettings(): BookkeeperSettings {
  if (typeof window === 'undefined') return {
    defaultCategories: DEFAULT_CATEGORIES,
    defaultReminderSchedule: DEFAULT_REMINDER_SCHEDULE,
    bookkeeperName: '',
    bookkeeperEmail: '',
  };
  const stored = localStorage.getItem(SETTINGS_KEY);
  if (!stored) return {
    defaultCategories: DEFAULT_CATEGORIES,
    defaultReminderSchedule: DEFAULT_REMINDER_SCHEDULE,
    bookkeeperName: '',
    bookkeeperEmail: '',
  };
  return JSON.parse(stored);
}

export function saveSettings(settings: BookkeeperSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// ---- Transaction Sets ----

export function getTransactionSets(): TransactionSet[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(SETS_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function saveTransactionSets(sets: TransactionSet[]): void {
  localStorage.setItem(SETS_KEY, JSON.stringify(sets));
}

export function getTransactionSet(id: string): TransactionSet | undefined {
  return getTransactionSets().find(s => s.id === id);
}

export function getTransactionSetByToken(token: string): TransactionSet | undefined {
  return getTransactionSets().find(s => s.shareToken === token);
}

export function updateTransactionSet(updated: TransactionSet): void {
  const sets = getTransactionSets();
  const idx = sets.findIndex(s => s.id === updated.id);
  if (idx >= 0) {
    sets[idx] = updated;
    saveTransactionSets(sets);
  }
}

export function deleteTransactionSet(id: string): void {
  const sets = getTransactionSets().filter(s => s.id !== id);
  saveTransactionSets(sets);
  // Also delete transactions from IndexedDB
  deleteTransactions(id);
}

// ---- Transactions (IndexedDB) ----

const DB_NAME = 'categorizease_db';
const DB_VERSION = 1;
const TRANSACTIONS_STORE = 'transactions';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TRANSACTIONS_STORE)) {
        db.createObjectStore(TRANSACTIONS_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveTransactions(setIndex: string, transactions: Transaction[]): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(TRANSACTIONS_STORE, 'readwrite');
  const store = tx.objectStore(TRANSACTIONS_STORE);
  // Delete old transactions for this set
  const allReq = store.getAll();
  await new Promise<void>((resolve, reject) => {
    allReq.onsuccess = () => {
      const existing = allReq.result as Transaction[];
      existing.filter(t => t.setIndex === setIndex).forEach(t => store.delete(t.id));
      // Add new ones
      transactions.forEach(t => {
        const withSet = { ...t, setIndex };
        store.put(withSet);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
    allReq.onerror = () => reject(allReq.error);
  });
  db.close();
}

export async function getTransactions(setIndex: string): Promise<Transaction[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRANSACTIONS_STORE, 'readonly');
    const store = tx.objectStore(TRANSACTIONS_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const all = req.result as Transaction[];
      resolve(all.filter(t => t.setIndex === setIndex));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function updateTransaction(transaction: Transaction): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(TRANSACTIONS_STORE, 'readwrite');
  const store = tx.objectStore(TRANSACTIONS_STORE);
  store.put(transaction);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

export async function deleteTransactions(setIndex: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(TRANSACTIONS_STORE, 'readwrite');
  const store = tx.objectStore(TRANSACTIONS_STORE);
  const req = store.getAll();
  return new Promise((resolve, reject) => {
    req.onsuccess = () => {
      const all = req.result as Transaction[];
      all.filter(t => t.setIndex === setIndex).forEach(t => store.delete(t.id));
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

export async function getAllTransactions(): Promise<Transaction[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRANSACTIONS_STORE, 'readonly');
    const store = tx.objectStore(TRANSACTIONS_STORE);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// ---- Data Export/Import ----

export function exportAllData(): string {
  const settings = getSettings();
  const sets = getTransactionSets();
  return JSON.stringify({ settings, sets, version: 1 }, null, 2);
}

export async function exportFullData(): Promise<string> {
  const settings = getSettings();
  const sets = getTransactionSets();
  const allTransactions = await getAllTransactions();
  return JSON.stringify({ settings, sets, transactions: allTransactions, version: 1 }, null, 2);
}

export async function importFullData(jsonString: string): Promise<void> {
  const data = JSON.parse(jsonString);
  if (data.settings) saveSettings(data.settings);
  if (data.sets) saveTransactionSets(data.sets);
  if (data.transactions) {
    const db = await openDB();
    const tx = db.transaction(TRANSACTIONS_STORE, 'readwrite');
    const store = tx.objectStore(TRANSACTIONS_STORE);
    data.transactions.forEach((t: Transaction) => store.put(t));
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
}