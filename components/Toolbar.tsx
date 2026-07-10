"use client";

import { ViewMode } from "@/lib/storage";

interface ToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export default function Toolbar({ viewMode, onViewModeChange }: ToolbarProps) {
  const buttons: { mode: ViewMode; label: string }[] = [
    { mode: "notes", label: "Notes Only" },
    { mode: "dual", label: "Dual View" },
    { mode: "moodboard", label: "Moodboard Only" },
  ];

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 shadow-sm">
      <h1 className="text-xl font-bold text-gray-900">
        <span className="mr-2" role="img" aria-label="paint palette">
          🎨
        </span>
        Huey Workspace
      </h1>
      <nav className="flex gap-2">
        {buttons.map(({ mode, label }) => (
          <button
            key={mode}
            onClick={() => onViewModeChange(mode)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === mode
                ? "bg-indigo-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
