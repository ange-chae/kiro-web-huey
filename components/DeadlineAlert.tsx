"use client";

import { Note } from "@/lib/storage";

interface DeadlineAlertProps {
  deadlines: Note[];
}

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(dateStr);
  deadline.setHours(0, 0, 0, 0);
  return Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function DeadlineAlert({ deadlines }: DeadlineAlertProps) {
  const urgentDeadlines = deadlines
    .filter((d) => d.deadline && getDaysUntil(d.deadline) <= 7)
    .sort((a, b) => getDaysUntil(a.deadline!) - getDaysUntil(b.deadline!));

  if (urgentDeadlines.length === 0) return null;

  const mostUrgent = urgentDeadlines[0];
  const daysUntil = getDaysUntil(mostUrgent.deadline!);

  let mascot: string;
  let bgColor: string;
  let borderColor: string;
  let textColor: string;

  if (daysUntil <= 0) {
    mascot = "\uD83D\uDE31"; // alarmed face (overdue)
    bgColor = "bg-red-50";
    borderColor = "border-red-300";
    textColor = "text-red-800";
  } else if (daysUntil <= 3) {
    mascot = "\uD83D\uDE28"; // panicking face (urgent)
    bgColor = "bg-red-50";
    borderColor = "border-red-300";
    textColor = "text-red-800";
  } else {
    mascot = "\uD83D\uDE1F"; // concerned face (approaching)
    bgColor = "bg-orange-50";
    borderColor = "border-orange-300";
    textColor = "text-orange-800";
  }

  const urgencyLabel =
    daysUntil <= 0
      ? "Overdue!"
      : `${daysUntil} day${daysUntil !== 1 ? "s" : ""} remaining`;

  return (
    <div
      className={`mx-4 mt-3 px-4 py-3 rounded-lg border ${bgColor} ${borderColor} flex items-center gap-3`}
    >
      <span className="text-2xl" role="img" aria-label="mascot">
        {mascot}
      </span>
      <div className={`flex-1 ${textColor}`}>
        <p className="text-sm font-semibold">
          {mostUrgent.title || mostUrgent.content}
        </p>
        <p className="text-xs">
          Due: {new Date(mostUrgent.deadline!).toLocaleDateString()} - {urgencyLabel}
        </p>
      </div>
    </div>
  );
}
