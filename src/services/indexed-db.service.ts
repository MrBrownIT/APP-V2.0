import { Injectable } from '@angular/core';
import { Question } from '../models/types';

const DB_NAME = 'DocuBrainDB_v1';
const DB_VERSION = 1;
const STORE_NAME = 'questions';

@Injectable({ providedIn: 'root' })
export class IndexedDbService {
  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onerror = () => reject('Error opening IndexedDB');
      request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('text_lower', 'text_lower', { unique: false });
          store.createIndex('status', 'status', { unique: false });
        }
      };
    });
  }

  private async getStore(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    const db = await this.dbPromise;
    return db.transaction(STORE_NAME, mode).objectStore(STORE_NAME);
  }

  private createRequestPromise<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async bulkAdd(questions: Question[]): Promise<void> {
    const store = await this.getStore('readwrite');
    const promises = questions.map(q => {
      const questionWithIndex = { ...q, text_lower: q.text.toLowerCase() };
      // Use 'put' to prevent errors on duplicate imports; it just overwrites.
      return this.createRequestPromise(store.put(questionWithIndex));
    });
    await Promise.all(promises);
  }

  async update(question: Question): Promise<void> {
    const store = await this.getStore('readwrite');
    const questionWithIndex = { ...question, text_lower: question.text.toLowerCase() };
    await this.createRequestPromise(store.put(questionWithIndex));
  }
  
  async delete(id: string): Promise<void> {
    const store = await this.getStore('readwrite');
    await this.createRequestPromise(store.delete(id));
  }

  async clear(): Promise<void> {
    const store = await this.getStore('readwrite');
    await this.createRequestPromise(store.clear());
  }

  async getCount(): Promise<number> {
    const store = await this.getStore('readonly');
    return this.createRequestPromise(store.count());
  }

  async getCountByStatus(status: 'pending' | 'answered'): Promise<number> {
    const store = await this.getStore('readonly');
    const index = store.index('status');
    const range = IDBKeyRange.only(status);
    return this.createRequestPromise(index.count(range));
  }

  async getPaged(page: number, limit: number, query: string = ''): Promise<Question[]> {
    const store = await this.getStore('readonly');
    const results: Question[] = [];
    const lowerQuery = query.toLowerCase().trim();
    const searchTerms = lowerQuery.split(' ').filter(term => term.length > 0);
    const itemsToSkip = (page - 1) * limit;
    let skippedCount = 0;

    return new Promise((resolve, reject) => {
      const cursorRequest = store.index('text_lower').openCursor();
      
      cursorRequest.onerror = () => reject(cursorRequest.error);
      cursorRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (!cursor) {
          resolve(results);
          return;
        }
        
        const question = cursor.value as Question & { text_lower: string };
        const matchesQuery = !lowerQuery || searchTerms.every(term => question.text_lower.includes(term));

        if (matchesQuery) {
          if (skippedCount < itemsToSkip) {
            skippedCount++;
          } else {
            results.push(question);
          }
        }
        
        if (results.length < limit) {
          cursor.continue();
        } else {
          resolve(results);
        }
      };
    });
  }

  async search(query: string, limit: number): Promise<Question[]> {
    const store = await this.getStore('readonly');
    const results: Question[] = [];
    const lowerQuery = query.toLowerCase().trim();
    if (!lowerQuery) return [];

    const searchTerms = lowerQuery.split(' ').filter(term => term.length > 0);

    return new Promise((resolve, reject) => {
      const cursorRequest = store.index('text_lower').openCursor();
      
      cursorRequest.onerror = () => reject(cursorRequest.error);
      cursorRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          const question = cursor.value as Question & { text_lower: string };
          if (searchTerms.every(term => question.text_lower.includes(term))) {
            results.push(question);
          }
          if (results.length < limit) {
            cursor.continue();
          } else {
            resolve(results);
          }
        } else {
          resolve(results);
        }
      };
    });
  }
}
