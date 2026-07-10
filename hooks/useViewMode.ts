"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ViewMode,
  getViewMode,
  setViewMode as persistViewMode,
} from "@/lib/storage";

export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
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
