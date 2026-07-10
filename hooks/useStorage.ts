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
  updateCanvasItem,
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
    try {
      await saveCanvasItem(item);
      setCanvasItems((prev) => [...prev, item]);
    } catch (error) {
      console.error("Failed to save canvas item:", error);
    }
  }, []);

  const removeCanvasItem = useCallback(async (id: string) => {
    try {
      await deleteCanvasItem(id);
      setCanvasItems((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      console.error("Failed to delete canvas item:", error);
    }
  }, []);

  const updateItemPosition = useCallback(
    async (id: string, x: number, y: number) => {
      try {
        await updateCanvasItemPosition(id, x, y);
        setCanvasItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, x, y } : item))
        );
      } catch (error) {
        console.error("Failed to update item position:", error);
      }
    },
    []
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<Omit<CanvasItem, "id">>) => {
      try {
        await updateCanvasItem(id, updates);
        setCanvasItems((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ...updates } : item
          )
        );
      } catch (error) {
        console.error("Failed to update canvas item:", error);
      }
    },
    []
  );

  const addNote = useCallback(async (note: Note) => {
    try {
      await saveNote(note);
      setNotes((prev) => [...prev, note]);
    } catch (error) {
      console.error("Failed to save note:", error);
    }
  }, []);

  const removeNote = useCallback(async (id: string) => {
    try {
      await deleteNote(id);
      setNotes((prev) => prev.filter((note) => note.id !== id));
    } catch (error) {
      console.error("Failed to delete note:", error);
    }
  }, []);

  return {
    canvasItems,
    notes,
    addCanvasItem,
    removeCanvasItem,
    updateItemPosition,
    updateItem,
    addNote,
    removeNote,
    isLoading,
  };
}
