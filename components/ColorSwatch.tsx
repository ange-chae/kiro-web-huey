"use client";

import { useRef } from "react";

interface ColorSwatchProps {
  id: string;
  color: string;
  position: { x: number; y: number };
  onColorChange: (id: string, color: string) => void;
  onPositionChange: (id: string, x: number, y: number) => void;
  onDelete: (id: string) => void;
}

export default function ColorSwatch({
  id,
  color,
  position,
  onColorChange,
  onPositionChange,
  onDelete,
}: ColorSwatchProps) {
  const isDragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    offset.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDragging.current) return;
      const parent = (e.currentTarget as HTMLElement).parentElement;
      if (!parent) return;
      const parentRect = parent.getBoundingClientRect();
      const newX = moveEvent.clientX - parentRect.left - offset.current.x;
      const newY = moveEvent.clientY - parentRect.top - offset.current.y;
      (e.currentTarget as HTMLElement).style.left = `${Math.max(0, newX)}px`;
      (e.currentTarget as HTMLElement).style.top = `${Math.max(0, newY)}px`;
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      isDragging.current = false;
      const parent = (e.currentTarget as HTMLElement).parentElement;
      if (!parent) return;
      const parentRect = parent.getBoundingClientRect();
      const finalX = upEvent.clientX - parentRect.left - offset.current.x;
      const finalY = upEvent.clientY - parentRect.top - offset.current.y;
      onPositionChange(id, Math.max(0, finalX), Math.max(0, finalY));
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <div
      className="canvas-item absolute w-20 h-20 rounded-lg shadow-md flex flex-col items-center justify-center group"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        backgroundColor: color,
      }}
      onMouseDown={handleMouseDown}
    >
      <span className="text-xs font-mono text-white drop-shadow-md select-none">
        {color}
      </span>
      <input
        type="color"
        value={color}
        onChange={(e) => onColorChange(id, e.target.value)}
        className="absolute bottom-1 w-6 h-6 opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      />
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete(id);
        }}
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
      >
        X
      </button>
    </div>
  );
}
