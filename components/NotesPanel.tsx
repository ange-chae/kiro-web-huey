"use client";

import { useState } from "react";
import { Note } from "@/lib/storage";

interface NotesPanelProps {
  notes: Note[];
  onAddNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
}

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(dateStr);
  deadline.setHours(0, 0, 0, 0);
  return Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function getUrgencyColor(daysUntil: number): string {
  if (daysUntil <= 3) return "border-l-red-500 bg-red-50";
  if (daysUntil <= 7) return "border-l-orange-500 bg-orange-50";
  if (daysUntil <= 14) return "border-l-yellow-500 bg-yellow-50";
  return "border-l-green-500 bg-green-50";
}

export default function NotesPanel({
  notes,
  onAddNote,
  onDeleteNote,
}: NotesPanelProps) {
  const [noteContent, setNoteContent] = useState("");
  const [deadlineTitle, setDeadlineTitle] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");

  const handleSaveNote = () => {
    if (!noteContent.trim()) return;
    const note: Note = {
      id: crypto.randomUUID(),
      content: noteContent.trim(),
      createdAt: new Date().toISOString(),
    };
    onAddNote(note);
    setNoteContent("");
  };

  const handleAddDeadline = () => {
    if (!deadlineDate || !deadlineTitle.trim()) return;
    const note: Note = {
      id: crypto.randomUUID(),
      content: deadlineTitle.trim(),
      title: deadlineTitle.trim(),
      createdAt: new Date().toISOString(),
      deadline: deadlineDate,
    };
    onAddNote(note);
    setDeadlineTitle("");
    setDeadlineDate("");
  };

  const regularNotes = notes.filter((n) => !n.deadline);
  const deadlines = notes
    .filter((n) => n.deadline)
    .sort((a, b) => {
      if (!a.deadline || !b.deadline) return 0;
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });

  return (
    <div className="flex flex-col gap-6 p-4 h-full overflow-y-auto">
      {/* Add Note Section */}
      <section className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Add a Note</h2>
        <textarea
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          placeholder="Write your note here..."
          className="w-full h-24 p-3 border border-slate-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm"
        />
        <button
          onClick={handleSaveNote}
          className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          Save
        </button>
      </section>

      {/* Add Deadline Section */}
      <section className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800 mb-3">
          Add a Deadline
        </h2>
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={deadlineTitle}
            onChange={(e) => setDeadlineTitle(e.target.value)}
            placeholder="Deadline title..."
            className="w-full p-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <label className="text-sm text-slate-600">
            Due date:
            <input
              type="date"
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="ml-2 p-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </label>
          <button
            onClick={handleAddDeadline}
            className="mt-1 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors w-fit"
          >
            Add Deadline
          </button>
        </div>
      </section>

      {/* Notes List */}
      {regularNotes.length > 0 && (
        <section className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">
            Your Notes
          </h2>
          <ul className="flex flex-col gap-2">
            {regularNotes.map((note) => (
              <li
                key={note.id}
                className="flex items-start justify-between p-3 bg-white border border-slate-200 rounded-md"
              >
                <div className="flex-1">
                  <p className="text-sm text-slate-700">{note.content}</p>
                  <span className="text-xs text-slate-400">
                    {new Date(note.createdAt).toLocaleString()}
                  </span>
                </div>
                <button
                  onClick={() => onDeleteNote(note.id)}
                  className="ml-2 text-red-500 hover:text-red-700 text-sm font-medium"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Deadlines List */}
      {deadlines.length > 0 && (
        <section className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">
            Upcoming Deadlines
          </h2>
          <ul className="flex flex-col gap-2">
            {deadlines.map((note) => {
              const daysUntil = getDaysUntil(note.deadline!);
              const urgencyColor = getUrgencyColor(daysUntil);
              return (
                <li
                  key={note.id}
                  className={`flex items-start justify-between p-3 border-l-4 rounded-md ${urgencyColor}`}
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">
                      {note.title || note.content}
                    </p>
                    <span className="text-xs text-slate-500">
                      Due: {new Date(note.deadline!).toLocaleDateString()} (
                      {daysUntil <= 0
                        ? "Overdue!"
                        : `${daysUntil} day${daysUntil !== 1 ? "s" : ""} left`}
                      )
                    </span>
                  </div>
                  <button
                    onClick={() => onDeleteNote(note.id)}
                    className="ml-2 text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Delete
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
