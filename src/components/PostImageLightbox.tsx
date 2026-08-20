import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

interface PostImageLightboxProps {
  images: string[];
  activeIndex: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

export function PostImageLightbox({ images, activeIndex, onClose, onIndexChange }: PostImageLightboxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollLeft = container.clientWidth * activeIndex;
  }, [activeIndex]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container || container.clientWidth === 0) return;
    const nextIndex = Math.round(container.scrollLeft / container.clientWidth);
    if (nextIndex !== activeIndex) {
      onIndexChange(nextIndex);
    }
  };

  const goPrev = () => {
    if (activeIndex <= 0) return;
    onIndexChange(activeIndex - 1);
  };

  const goNext = () => {
    if (activeIndex >= images.length - 1) return;
    onIndexChange(activeIndex + 1);
  };

  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/95">
      <div className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-[480px] items-center justify-between p-4 pt-[calc(env(safe-area-inset-top)+12px)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭图集"
          className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-white backdrop-blur">
          {activeIndex + 1} / {images.length}
        </span>
      </div>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto"
        style={{
          WebkitOverflowScrolling: "touch",
          overscrollBehaviorX: "contain",
          touchAction: "pan-x pinch-zoom",
          scrollBehavior: "smooth"
        }}
      >
        {images.map((image, index) => (
          <div key={`${image}-${index}`} className="h-full w-full shrink-0 snap-center">
            <img src={image} alt={`帖子图片 ${index + 1}`} draggable={false} className="h-full w-full object-contain" />
          </div>
        ))}
      </div>

      {images.length > 1 ? (
        <>
          <button
            type="button"
            onClick={goPrev}
            disabled={activeIndex === 0}
            aria-label="查看上一张图片"
            className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={goNext}
            disabled={activeIndex === images.length - 1}
            aria-label="查看下一张图片"
            className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      ) : null}
    </div>
  );
}
