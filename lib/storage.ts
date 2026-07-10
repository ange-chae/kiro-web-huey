"use client";

export interface CanvasItem {
  id: string;
  type: "image" | "color-swatch";
  x: number;
  y: number;
  width: number;
  height: number;
  blobData?: Blob;
  color?: string;
}

export interface Note {
  id: string;
  content: string;
  createdAt: string;
  deadline?: string;
  title?: string;
}

const DB_NAME = "huey-workspace";
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

export function initDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is not available on the server"));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains("canvasItems")) {
        db.createObjectStore("canvasItems", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("notes")) {
        db.createObjectStore("notes", { keyPath: "id" });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbPromise;
}

export async function saveCanvasItem(item: CanvasItem): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("canvasItems", "readwrite");
    const store = tx.objectStore("canvasItems");
    store.put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCanvasItems(): Promise<CanvasItem[]> {
  if (typeof window === "undefined") return [];
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("canvasItems", "readonly");
    const store = tx.objectStore("canvasItems");
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteCanvasItem(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("canvasItems", "readwrite");
    const store = tx.objectStore("canvasItems");
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateCanvasItemPosition(
  id: string,
  x: number,
  y: number
): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("canvasItems", "readwrite");
    const store = tx.objectStore("canvasItems");
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const item = getReq.result;
      if (item) {
        item.x = x;
        item.y = y;
        store.put(item);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateCanvasItem(
  id: string,
  updates: Partial<Omit<CanvasItem, "id">>
): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("canvasItems", "readwrite");
    const store = tx.objectStore("canvasItems");
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const item = getReq.result;
      if (item) {
        Object.assign(item, updates);
        store.put(item);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveNote(note: Note): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("notes", "readwrite");
    const store = tx.objectStore("notes");
    store.put(note);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getNotes(): Promise<Note[]> {
  if (typeof window === "undefined") return [];
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("notes", "readonly");
    const store = tx.objectStore("notes");
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteNote(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("notes", "readwrite");
    const store = tx.objectStore("notes");
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// localStorage helpers for view mode
export type ViewMode = "notes" | "dual" | "moodboard";

export function getViewMode(): ViewMode {
  if (typeof window === "undefined") return "dual";
  const stored = localStorage.getItem("huey-view-mode");
  if (stored === "notes" || stored === "dual" || stored === "moodboard") {
    return stored;
  }
  return "dual";
}

export function setViewMode(mode: ViewMode): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("huey-view-mode", mode);
}
