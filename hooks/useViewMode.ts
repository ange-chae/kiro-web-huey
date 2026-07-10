"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ViewMode,
  getViewMode,
  setViewMode as persistViewMode,
} from "@/lib/storage";

export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
  // Initialize as "dual" (the default) and hydrate from localStorage in the
  // effect below. This causes a single-frame flash if the persisted mode
  // differs from "dual", but this is an acceptable trade-off for a static
  // export app: the JS bundle loads fast, and the useStorage loading state
  // already gates the main UI rendering until IndexedDB data is ready, so
  // in practice the flash is imperceptible.
  const [viewMode, setViewModeState] = useState<ViewMode>("dual");

  useEffect(() => {
    const stored = getViewMode();
    setViewModeState(stored);
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    persistViewMode(mode);
  }, []);

  return [viewMode, setViewMode];
}
