"use client";

import { useStorage } from "@/hooks/useStorage";
import { useViewMode } from "@/hooks/useViewMode";
import Toolbar from "@/components/Toolbar";
import DeadlineAlert from "@/components/DeadlineAlert";
import NotesPanel from "@/components/NotesPanel";
import MoodboardCanvas from "@/components/MoodboardCanvas";

export default function Home() {
  const {
    canvasItems,
    notes,
    addCanvasItem,
    removeCanvasItem,
    updateItemPosition,
    updateItem,
    addNote,
    removeNote,
    isLoading,
  } = useStorage();

  const [viewMode, setViewMode] = useViewMode();

  const deadlines = notes.filter((n) => n.deadline);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500 text-lg">Loading workspace...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Toolbar viewMode={viewMode} onViewModeChange={setViewMode} />
      <DeadlineAlert deadlines={deadlines} />
      <main className="flex flex-1 view-transition">
        <div
          className={`${
            viewMode === "moodboard" ? "hidden" : "w-full"
          } ${viewMode === "dual" ? "md:w-1/2" : ""} border-r border-gray-200`}
        >
          <NotesPanel
            notes={notes}
            onAddNote={addNote}
            onDeleteNote={removeNote}
          />
        </div>
        <div
          className={`${
            viewMode === "notes" ? "hidden" : "w-full"
          } ${viewMode === "dual" ? "md:w-1/2" : ""}`}
        >
          <MoodboardCanvas
            canvasItems={canvasItems}
            onAddItem={addCanvasItem}
            onRemoveItem={removeCanvasItem}
            onUpdatePosition={updateItemPosition}
            onUpdateItem={updateItem}
          />
        </div>
      </main>
    </div>
  );
}
