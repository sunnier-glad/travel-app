import { Images, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from "react";

export function countRealImages(images: string[], placeholderImage: string) {
  return images.filter((url) => url && url !== placeholderImage).length;
}
export function canAddMoreImages(realImageCount: number, maxImages = 9) {
  return realImageCount < maxImages;
}

export function moveImage(images: string[], fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= images.length || toIndex >= images.length) {
    return images;
  }

  const next = [...images];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return images;
  next.splice(toIndex, 0, moved);
  return next;
}

export type ImageDropSlot = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export function findImageDropIndex(slots: ImageDropSlot[], clientX: number, clientY: number, fallbackIndex: number) {
  if (slots.length === 0) return 0;

  const safeFallback = fallbackIndex >= 0 && fallbackIndex < slots.length ? fallbackIndex : 0;
  let nearestIndex = safeFallback;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index];
    const isInside = clientX >= slot.left && clientX <= slot.right && clientY >= slot.top && clientY <= slot.bottom;
    if (isInside) return index;

    const centerX = slot.left + (slot.right - slot.left) / 2;
    const centerY = slot.top + (slot.bottom - slot.top) / 2;
    const distance = Math.hypot(clientX - centerX, clientY - centerY);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  }

  return nearestIndex;
}

export function isPointInsideImageDropSlot(slot: ImageDropSlot | null, clientX: number, clientY: number) {
  if (!slot) return false;
  return clientX >= slot.left && clientX <= slot.right && clientY >= slot.top && clientY <= slot.bottom;
}

interface PostImageEditorProps {
  images: string[];
  placeholderImage: string;
  isUploading: boolean;
  maxImages?: number;
  onAddClick: () => void;
  onRemove: (url: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onPreview: (url: string) => void;
}

type DragState = {
  index: number;
  x: number;
  y: number;
  url: string;
};

type PendingGesture = {
  index: number;
  startX: number;
  startY: number;
  url: string;
  active: boolean;
};

type ImageEntry = {
  key: string;
  originalIndex: number;
  url: string;
};

function moveEntry<T>(items: T[], fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= items.length || toIndex >= items.length) {
    return items;
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return items;
  next.splice(toIndex, 0, moved);
  return next;
}

export function PostImageEditor({
  images,
  placeholderImage,
  isUploading,
  maxImages = 9,
  onAddClick,
  onRemove,
  onReorder,
  onPreview
}: PostImageEditorProps) {
  const realImages = useMemo(() => images.filter((url) => url && url !== placeholderImage), [images, placeholderImage]);
  const canAdd = canAddMoreImages(realImages.length, maxImages);

  const longPressTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const pendingGestureRef = useRef<PendingGesture | null>(null);
  const dragOverIndexRef = useRef<number | null>(null);
  const isOverDeleteTargetRef = useRef(false);
  const suppressClickRef = useRef(false);
  const lastTouchAtRef = useRef(0);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const deleteTargetRef = useRef<HTMLDivElement | null>(null);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragPreview, setDragPreview] = useState<DragState | null>(null);
  const [isOverDeleteTarget, setIsOverDeleteTarget] = useState(false);

  const imageEntries = useMemo<ImageEntry[]>(() => {
    if (realImages.length === 0) {
      return [{ key: "placeholder", originalIndex: 0, url: placeholderImage }];
    }

    return realImages.map((url, index) => ({
      key: `${index}-${url}`,
      originalIndex: index,
      url
    }));
  }, [placeholderImage, realImages]);

  const renderedEntries = useMemo(() => {
    if (dragIndex === null || dragOverIndex === null || realImages.length === 0) {
      return imageEntries;
    }
    return moveEntry(imageEntries, dragIndex, dragOverIndex);
  }, [dragIndex, dragOverIndex, imageEntries, realImages.length]);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const getDropSlots = () => {
    return slotRefs.current.slice(0, imageEntries.length).flatMap((slot) => {
      if (!slot) return [];
      const rect = slot.getBoundingClientRect();
      return [
        {
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom
        }
      ];
    });
  };

  const findDropIndex = (clientX: number, clientY: number) => {
    return findImageDropIndex(getDropSlots(), clientX, clientY, dragOverIndexRef.current ?? dragStateRef.current?.index ?? 0);
  };

  const getDeleteTargetSlot = () => {
    const slot = deleteTargetRef.current;
    if (!slot) return null;
    const rect = slot.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom
    };
  };

  const restoreDragPageStyles = () => {
    document.body.style.userSelect = "";
    document.body.style.touchAction = "";
    document.documentElement.style.overscrollBehavior = "";
  };

  const activateDrag = () => {
    const pending = pendingGestureRef.current;
    if (!pending) return;

    pending.active = true;
    const nextDrag = { index: pending.index, x: pending.startX, y: pending.startY, url: pending.url };
    dragStateRef.current = nextDrag;
    dragOverIndexRef.current = pending.index;
    isOverDeleteTargetRef.current = false;
    setDragIndex(pending.index);
    setDragOverIndex(pending.index);
    setDragPreview(nextDrag);
    setIsOverDeleteTarget(false);
    document.body.style.userSelect = "none";
    document.body.style.touchAction = "none";
    document.documentElement.style.overscrollBehavior = "none";
  };

  const startPendingDrag = (index: number, url: string, clientX: number, clientY: number) => {
    clearLongPress();
    pendingGestureRef.current = { index, startX: clientX, startY: clientY, url, active: false };
    longPressTimerRef.current = window.setTimeout(activateDrag, 260);
  };

  const updateActiveDrag = (clientX: number, clientY: number) => {
    const currentDrag = dragStateRef.current;
    if (!currentDrag) return;

    const nextDrag = { ...currentDrag, x: clientX, y: clientY };
    dragStateRef.current = nextDrag;
    setDragPreview(nextDrag);

    const nextIsOverDeleteTarget = isPointInsideImageDropSlot(getDeleteTargetSlot(), clientX, clientY);
    isOverDeleteTargetRef.current = nextIsOverDeleteTarget;
    setIsOverDeleteTarget(nextIsOverDeleteTarget);

    const nextIndex = nextIsOverDeleteTarget ? currentDrag.index : findDropIndex(clientX, clientY);
    if (nextIndex !== dragOverIndexRef.current) {
      dragOverIndexRef.current = nextIndex;
      setDragOverIndex(nextIndex);
    }
  };

  const cancelPendingDragIfMoved = (clientX: number, clientY: number) => {
    const pending = pendingGestureRef.current;
    if (!pending || pending.active) return;

    const movedDistance = Math.hypot(clientX - pending.startX, clientY - pending.startY);
    if (movedDistance > 10) {
      clearLongPress();
      pendingGestureRef.current = null;
    }
  };

  const finishDrag = () => {
    clearLongPress();

    const currentDrag = dragStateRef.current;
    const currentDropIndex = dragOverIndexRef.current;
    const shouldDelete = currentDrag && isOverDeleteTargetRef.current;
    if (shouldDelete) {
      onRemove(currentDrag.url);
    } else if (currentDrag && currentDropIndex !== null && currentDropIndex !== currentDrag.index) {
      onReorder(currentDrag.index, currentDropIndex);
    }

    if (currentDrag) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 220);
    }

    pendingGestureRef.current = null;
    dragStateRef.current = null;
    dragOverIndexRef.current = null;
    isOverDeleteTargetRef.current = false;
    setDragIndex(null);
    setDragOverIndex(null);
    setDragPreview(null);
    setIsOverDeleteTarget(false);
    restoreDragPageStyles();
  };

  useEffect(() => {
    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;

      if (dragStateRef.current) {
        event.preventDefault();
        updateActiveDrag(touch.clientX, touch.clientY);
        return;
      }

      cancelPendingDragIfMoved(touch.clientX, touch.clientY);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (dragStateRef.current) {
        event.preventDefault();
        updateActiveDrag(event.clientX, event.clientY);
        return;
      }

      cancelPendingDragIfMoved(event.clientX, event.clientY);
    };

    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", finishDrag);
    window.addEventListener("touchcancel", finishDrag);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", finishDrag);

    return () => {
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", finishDrag);
      window.removeEventListener("touchcancel", finishDrag);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", finishDrag);
      clearLongPress();
      pendingGestureRef.current = null;
      dragStateRef.current = null;
      dragOverIndexRef.current = null;
      isOverDeleteTargetRef.current = false;
      setIsOverDeleteTarget(false);
      restoreDragPageStyles();
    };
  }, [onRemove, onReorder]);

  const handleTouchStart = (index: number, url: string, event: ReactTouchEvent<HTMLButtonElement>) => {
    if (realImages.length === 0 || url === placeholderImage || event.touches.length !== 1) return;

    lastTouchAtRef.current = Date.now();
    const touch = event.touches[0];
    startPendingDrag(index, url, touch.clientX, touch.clientY);
  };

  const handleMouseDown = (index: number, url: string, event: ReactMouseEvent<HTMLButtonElement>) => {
    if (realImages.length === 0 || url === placeholderImage || event.button !== 0 || Date.now() - lastTouchAtRef.current < 600) return;

    startPendingDrag(index, url, event.clientX, event.clientY);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {renderedEntries.map((entry, slotIndex) => {
          const isPlaceholder = entry.url === placeholderImage && realImages.length === 0;
          const isDragging = dragIndex !== null && imageEntries[dragIndex]?.originalIndex === entry.originalIndex;
          const isDragTarget = dragOverIndex === slotIndex && dragIndex !== null && dragIndex !== slotIndex;

          return (
            <div
              key={entry.key}
              data-post-image-slot={slotIndex}
              ref={(node) => {
                slotRefs.current[slotIndex] = node;
              }}
              className={`relative aspect-square overflow-hidden rounded-2xl bg-slate-100 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDragTarget ? "scale-[0.98] ring-2 ring-slate-900/70" : ""
              } ${isDragging ? "scale-95 opacity-35" : ""}`}
            >
              <button
                type="button"
                onTouchStart={(event) => handleTouchStart(entry.originalIndex, entry.url, event)}
                onMouseDown={(event) => handleMouseDown(entry.originalIndex, entry.url, event)}
                onTouchEnd={() => {
                  if (!dragStateRef.current) {
                    clearLongPress();
                    pendingGestureRef.current = null;
                  }
                }}
                onMouseUp={() => {
                  if (!dragStateRef.current) {
                    clearLongPress();
                    pendingGestureRef.current = null;
                  }
                }}
                onContextMenu={(event) => event.preventDefault()}
                onClick={() => {
                  if (!isPlaceholder && !suppressClickRef.current) {
                    onPreview(entry.url);
                  }
                }}
                className="h-full w-full select-none"
              >
                <img src={entry.url} alt={`帖子图片 ${slotIndex + 1}`} draggable={false} className="h-full w-full object-cover" />
                {isPlaceholder ? (
                  <div className="absolute inset-0 grid place-items-center bg-slate-100/85 text-center text-[11px] font-bold text-slate-400">
                    <div>
                      <Images className="mx-auto mb-1 h-5 w-5" />
                      暂无图片
                    </div>
                  </div>
                ) : null}
              </button>

              {!isPlaceholder && slotIndex === 0 ? (
                <span className="absolute left-2 top-2 rounded-full bg-slate-950/80 px-2 py-1 text-[10px] font-bold text-white">
                  封面
                </span>
              ) : null}
            </div>
          );
        })}

        {canAdd ? (
          <button
            type="button"
            onClick={onAddClick}
            disabled={isUploading}
            className="grid aspect-square place-items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-bold text-slate-500 active:scale-[0.99] disabled:opacity-60"
          >
            <span>
              <Upload className="mx-auto mb-2 h-5 w-5" />
              {isUploading ? "上传中..." : "添加图片"}
            </span>
          </button>
        ) : null}
      </div>

      <div
        ref={deleteTargetRef}
        className={`mt-3 grid overflow-hidden rounded-2xl transition-all duration-200 ease-out ${
          dragPreview ? "max-h-24 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div
          className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-4 text-sm font-extrabold transition-all duration-200 ease-out ${
            isOverDeleteTarget
              ? "scale-[1.01] border-red-500 bg-red-600 text-white shadow-lg shadow-red-200"
              : "border-red-100 bg-red-50 text-red-500"
          }`}
        >
          <Trash2 className="h-5 w-5" />
          拖到这里删除图片
        </div>
      </div>

      {dragPreview ? (
        <div
          className="pointer-events-none fixed z-[90] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rotate-1 scale-105 overflow-hidden rounded-2xl shadow-2xl ring-2 ring-white transition-transform duration-150 ease-out"
          style={{ left: dragPreview.x, top: dragPreview.y }}
        >
          <img src={dragPreview.url} alt="" draggable={false} className="h-full w-full object-cover" />
        </div>
      ) : null}

      <p className="mt-3 text-xs font-semibold text-slate-400">支持 3-9 张图，第 1 张自动作为封面。长按图片可拖动排序，点击图片可预览。</p>
    </div>
  );
}
