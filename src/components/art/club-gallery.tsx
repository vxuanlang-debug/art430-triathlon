import { useState } from "react";
import type { ReactElement } from "react";
import { X } from "lucide-react";
import { useEffect } from "react";
import { CLUB_MEDIA_CATEGORIES, categoryLabel } from "@/lib/club-media";
import type { ClubMediaCategory, ClubMediaItem } from "@/lib/club-media";
import { cn } from "@/lib/utils";

type CategoryFilter = "all" | ClubMediaCategory;

const FILTERS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  ...CLUB_MEDIA_CATEGORIES,
];

const CATEGORY_ACCENT: Record<ClubMediaCategory, string> = {
  race: "hover:border-run/60 hover:shadow-run/30",
  training: "hover:border-ride/60 hover:shadow-ride/30",
  moment: "hover:border-swim/60 hover:shadow-swim/30",
};

interface ClubGalleryProps {
  items: Array<ClubMediaItem>;
  onOpenLightbox: (item: ClubMediaItem) => void;
}

export function ClubGallery({ items, onOpenLightbox }: ClubGalleryProps): ReactElement {
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const visible =
    filter === "all" ? items : items.filter((item) => item.category === filter);

  return (
    <section
      id="club-gallery"
      className="rounded-2xl border bg-card/85 p-5 shadow-sm transition-all duration-300 hover:shadow-xl hover:shadow-primary/10 lg:col-span-2"
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Khoảnh khắc CLB
          </p>
          <h2 className="font-display text-xl font-bold uppercase">Thư viện ảnh</h2>
        </div>
        <div
          role="tablist"
          aria-label="Lọc ảnh theo danh mục"
          className="flex flex-wrap gap-1.5"
        >
          {FILTERS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              role="tab"
              aria-selected={filter === entry.value}
              onClick={() => {
                setFilter(entry.value);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200",
                filter === entry.value
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          Chưa có ảnh trong danh mục này.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onOpenLightbox(item);
              }}
              style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
              className={cn(
                "club-gallery-item group relative aspect-[4/3] overflow-hidden rounded-xl border text-left shadow-sm",
                "animate-in fade-in-0 slide-in-from-bottom-3 duration-500 fill-mode-both",
                "transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
                CATEGORY_ACCENT[item.category],
              )}
              aria-label={`Xem ảnh: ${item.title}`}
            >
              <img
                src={item.url}
                alt={item.title}
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90" />
              <div className="absolute inset-x-0 bottom-0 p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
                  {categoryLabel(item.category)}
                </p>
                <p className="truncate text-xs font-semibold text-white">{item.title}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

interface LightboxProps {
  item: ClubMediaItem | null;
  onClose: () => void;
}

export function ClubLightbox({ item, onClose }: LightboxProps): ReactElement | null {
  useEffect(() => {
    if (item === null) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [item, onClose]);

  if (item === null) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 animate-in fade-in-0 duration-200"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Đóng ảnh"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/50 p-2 text-white/90 transition hover:bg-black/70 hover:text-white"
      >
        <X className="size-5" />
      </button>
      <figure
        className="max-h-full max-w-5xl animate-in fade-in-0 zoom-in-95 duration-300"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <img
          src={item.url}
          alt={item.title}
          className="max-h-[78vh] w-full rounded-2xl object-contain"
        />
        <figcaption className="mt-3 text-center">
          <p className="font-display text-lg font-bold uppercase text-white">{item.title}</p>
          {item.description !== "" && (
            <p className="mt-1 text-sm text-white/70">{item.description}</p>
          )}
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
            {categoryLabel(item.category)}
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
