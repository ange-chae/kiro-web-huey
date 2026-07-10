"use client";

import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { CanvasItem } from "@/lib/storage";
import ColorSwatch from "./ColorSwatch";

interface MoodboardCanvasProps {
  canvasItems: CanvasItem[];
  onAddItem: (item: CanvasItem) => void;
  onRemoveItem: (id: string) => void;
  onUpdatePosition: (id: string, x: number, y: number) => void;
  onUpdateItem: (id: string, updates: Partial<Omit<CanvasItem, "id">>) => void;
}

export default function MoodboardCanvas({
  canvasItems,
  onAddItem,
  onRemoveItem,
  onUpdatePosition,
  onUpdateItem,
}: MoodboardCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [objectUrls, setObjectUrls] = useState<Record<string, string>>({});
  const urlCacheRef = useRef<Map<string, { blob: Blob; url: string }>>(
    new Map()
  );
  const draggingItem = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
    el: HTMLElement;
  } | null>(null);

  // Derive a stable fingerprint of image items so we only regenerate object
  // URLs when the set of image blobs actually changes (not on position updates).
  const imageBlobs = useMemo(() => {
    return canvasItems
      .filter((item) => item.type === "image" && item.blobData)
      .map((item) => ({ id: item.id, blob: item.blobData! }));
  }, [canvasItems]);

  const imageBlobFingerprint = useMemo(() => {
    return imageBlobs.map((ib) => ib.id).join(",");
  }, [imageBlobs]);

  // Generate object URLs incrementally: only create new URLs for new blobs,
  // revoke URLs for removed blobs, and keep existing ones stable.
  useEffect(() => {
    const cache = urlCacheRef.current;
    const currentIds = new Set(imageBlobs.map((ib) => ib.id));

    // Revoke URLs for items that are no longer present
    for (const [id, entry] of cache.entries()) {
      if (!currentIds.has(id)) {
        URL.revokeObjectURL(entry.url);
        cache.delete(id);
      }
    }

    // Create URLs for new items or items whose blob reference changed
    for (const { id, blob } of imageBlobs) {
      const existing = cache.get(id);
      if (!existing || existing.blob !== blob) {
        if (existing) {
          URL.revokeObjectURL(existing.url);
        }
        const url = URL.createObjectURL(blob);
        cache.set(id, { blob, url });
      }
    }

    // Build the new urls record from cache
    const urls: Record<string, string> = {};
    for (const [id, entry] of cache.entries()) {
      urls[id] = entry.url;
    }
    setObjectUrls(urls);

    // Cleanup on unmount: revoke all remaining URLs
    return () => {
      for (const entry of cache.values()) {
        URL.revokeObjectURL(entry.url);
      }
      cache.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageBlobFingerprint]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const canvasRect = canvas.getBoundingClientRect();

      Array.from(files).forEach((file) => {
        if (!file.type.startsWith("image/")) return;

        const x = e.clientX - canvasRect.left;
        const y = e.clientY - canvasRect.top;

        const newItem: CanvasItem = {
          id: crypto.randomUUID(),
          type: "image",
          x: Math.max(0, x - 75),
          y: Math.max(0, y - 75),
          width: 150,
          height: 150,
          blobData: file,
        };

        onAddItem(newItem);
      });
    },
    [onAddItem]
  );

  const handleAddColorSwatch = () => {
    const randomColor = `#${Math.floor(Math.random() * 16777215)
      .toString(16)
      .padStart(6, "0")}`;
    const newItem: CanvasItem = {
      id: crypto.randomUUID(),
      type: "color-swatch",
      x: 50 + Math.random() * 200,
      y: 50 + Math.random() * 200,
      width: 80,
      height: 80,
      color: randomColor,
    };
    onAddItem(newItem);
  };

  const handleColorChange = (id: string, color: string) => {
    // Use a single put/update instead of delete-then-add to avoid data loss
    // if the write fails partway through.
    onUpdateItem(id, { color });
  };

  const handleImageMouseDown = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    draggingItem.current = {
      id,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      el,
    };
    el.classList.add("dragging");

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!draggingItem.current || !canvasRef.current) return;
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const newX =
        moveEvent.clientX - canvasRect.left - draggingItem.current.offsetX;
      const newY =
        moveEvent.clientY - canvasRect.top - draggingItem.current.offsetY;
      draggingItem.current.el.style.left = `${Math.max(0, newX)}px`;
      draggingItem.current.el.style.top = `${Math.max(0, newY)}px`;
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      if (!draggingItem.current || !canvasRef.current) return;
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const finalX =
        upEvent.clientX - canvasRect.left - draggingItem.current.offsetX;
      const finalY =
        upEvent.clientY - canvasRect.top - draggingItem.current.offsetY;
      draggingItem.current.el.classList.remove("dragging");
      onUpdatePosition(
        draggingItem.current.id,
        Math.max(0, finalX),
        Math.max(0, finalY)
      );
      draggingItem.current = null;
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const imageItems = canvasItems.filter((item) => item.type === "image");
  const colorItems = canvasItems.filter((item) => item.type === "color-swatch");

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-800">Moodboard</h2>
        <button
          onClick={handleAddColorSwatch}
          className="px-3 py-1.5 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          Add Color Swatch
        </button>
      </div>
      <div
        ref={canvasRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="relative min-h-[600px] bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden"
      >
        {/* Empty state */}
        {canvasItems.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-gray-400 text-sm">
              Drop images here or add color swatches
            </p>
          </div>
        )}

        {/* Image items */}
        {imageItems.map((item) => (
          <div
            key={item.id}
            className="canvas-item absolute group"
            style={{
              left: `${item.x}px`,
              top: `${item.y}px`,
              width: `${item.width}px`,
              height: `${item.height}px`,
            }}
            onMouseDown={(e) => handleImageMouseDown(e, item.id)}
          >
            {objectUrls[item.id] && (
              <img
                src={objectUrls[item.id]}
                alt="Canvas item"
                className="w-full h-full object-cover rounded-md shadow-md pointer-events-none"
                draggable={false}
              />
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemoveItem(item.id);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
            >
              X
            </button>
          </div>
        ))}

        {/* Color swatch items */}
        {colorItems.map((item) => (
          <ColorSwatch
            key={item.id}
            id={item.id}
            color={item.color || "#6366f1"}
            position={{ x: item.x, y: item.y }}
            onColorChange={handleColorChange}
            onPositionChange={onUpdatePosition}
            onDelete={onRemoveItem}
          />
        ))}
      </div>
    </div>
  );
}
