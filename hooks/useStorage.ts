"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CanvasItem,
  Note,
  initDB,
  saveCanvasItem,
  getCanvasItems,
  deleteCanvasItem,
  updateCanvasItemPosition,
  saveNote,
  getNotes,
  deleteNote,
} from "@/lib/storage";

export function useStorage() {
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        await initDB();
        const [items, savedNotes] = await Promise.all([
          getCanvasItems(),
          getNotes(),
        ]);
        setCanvasItems(items);
        setNotes(savedNotes);
      } catch (error) {
        console.error("Failed to load data from IndexedDB:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const addCanvasItem = useCallback(async (item: CanvasItem) => {
    await saveCanvasItem(item);
    setCanvasItems((prev) => [...prev, item]);
  }, []);

  const removeCanvasItem = useCallback(async (id: string) => {
    await deleteCanvasItem(id);
    setCanvasItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateItemPosition = useCallback(
    async (id: string, x: number, y: number) => {
      await updateCanvasItemPosition(id, x, y);
      setCanvasItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, x, y } : item))
      );
    },
    []
  );

  const addNote = useCallback(async (note: Note) => {
    await saveNote(note);
    setNotes((prev) => [...prev, note]);
  }, []);

  const removeNote = useCallback(async (id: string) => {
    await deleteNote(id);
    setNotes((prev) => prev.filter((note) => note.id !== id));
  }, []);

  return {
    canvasItems,
    notes,
    addCanvasItem,
    removeCanvasItem,
    updateItemPosition,
    addNote,
    removeNote,
    isLoading,
  };
}
