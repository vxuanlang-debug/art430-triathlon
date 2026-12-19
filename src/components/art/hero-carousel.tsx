import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import { categoryLabel } from "@/lib/club-media";
import type { ClubMediaItem } from "@/lib/club-media";
import { cn } from "@/lib/utils";

const SLIDE_INTERVAL_MS = 5_000;

interface HeroCarouselProps {
  slides: Array<ClubMediaItem>;
  onOpenSlide?: (item: ClubMediaItem) => void;
}

export function HeroCarousel({ slides, onOpenSlide }: HeroCarouselProps): ReactElement {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (active >= count) {
      setActive(0);
    }
  }, [active, count]);

  useEffect(() => {
    if (paused || count < 2) {
      return;
    }
    const timer = setInterval(() => {
      setActive((current) => (current + 1) % count);
    }, SLIDE_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [paused, count]);

  if (count === 0) {
    return (
      <section
        aria-label="Ảnh CLB"
        className="flex h-56 items-center justify-center rounded-2xl border bg-card/60 text-sm text-muted-foreground sm:h-80"
      >
        <span className="inline-flex items-center gap-2">
          <Images className="size-5" /> Chưa có ảnh banner. Hãy thêm ảnh trong trang Quản trị.
        </span>
      </section>
    );
  }

  const go = (delta: number): void => {
    setActive((current) => (current + delta + count) % count);
  };

  return (
    <section
      aria-label="Ảnh CLB nổi bật"
      aria-roledescription="carousel"
      className="group relative h-[280px] overflow-hidden rounded-2xl border shadow-lg shadow-primary/10 sm:h-[380px]"
      onMouseEnter={() => {
        setPaused(true);
      }}
      onMouseLeave={() => {
        setPaused(false);
      }}
      onFocus={() => {
        setPaused(true);
      }}
      onBlur={() => {
        setPaused(false);
      }}
    >
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          aria-hidden={index !== active}
          className={cn(
            "absolute inset-0 transition-opacity duration-1000 ease-out",
            index === active ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <img
            src={slide.url}
            alt={slide.title}
            loading={index === 0 ? "eager" : "lazy"}
            className={cn(
              "size-full object-cover transition-transform duration-[6000ms] ease-out",
              index === active ? "scale-105" : "scale-100",
            )}
          />
        </div>
      ))}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10"
      />

      {onOpenSlide !== undefined && slides[active] !== undefined && (
        <button
          type="button"
          onClick={() => {
            onOpenSlide(slides[active]!);
          }}
          className="absolute inset-0 cursor-zoom-in"
          aria-label={`Xem ảnh lớn: ${slides[active].title}`}
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-primary">
            {slides[active] === undefined ? "" : categoryLabel(slides[active].category)}
          </p>
          <h2 className="mt-1 truncate font-display text-2xl font-extrabold uppercase text-white drop-shadow-md sm:text-4xl">
            {slides[active] === undefined ? "" : slides[active].title}
          </h2>
          {slides[active]?.description !== undefined && slides[active]?.description !== "" && (
            <p className="mt-1 hidden max-w-lg truncate text-sm text-white/80 sm:block">
              {slides[active]?.description}
            </p>
          )}
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              go(-1);
            }}
            aria-label="Ảnh trước"
            className="rounded-full border border-white/20 bg-black/40 p-2 text-white/90 backdrop-blur transition hover:bg-black/60 hover:text-white"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              go(1);
            }}
            aria-label="Ảnh kế tiếp"
            className="rounded-full border border-white/20 bg-black/40 p-2 text-white/90 backdrop-blur transition hover:bg-black/60 hover:text-white"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="absolute right-4 top-4 flex gap-1.5 sm:right-6 sm:top-6">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Chuyển đến ảnh ${index + 1}`}
            onClick={() => {
              setActive(index);
            }}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              index === active
                ? "w-6 bg-primary"
                : "w-3 bg-white/40 hover:bg-white/70",
            )}
          />
        ))}
      </div>
    </section>
  );
}
