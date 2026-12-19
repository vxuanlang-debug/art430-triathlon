import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Medal,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

const SLIDES = [
  {
    eyebrow: "CƠ CẤU GIẢI THƯỞNG MÙA GIẢI",
    title: "Mỗi nỗ lực đều có vinh danh",
    description:
      "Cúp Grand Prix tổng thể Top 1–3, áo đấu ART 4.30 độc quyền cho Top 1 Run Nam/Nữ và huy chương Top 1 các cự ly 5K–42K.",
    icon: Trophy,
    accent: "text-gold",
    glow: "from-gold/15",
    tag: "TỔNG THỂ · RUN · CỰ LY",
  },
  {
    eyebrow: "CÔNG THỨC TÍNH ĐIỂM ĐA MÔN X3",
    title: "Ba môn · một bảng điểm",
    description:
      "Đồng bộ 100% dữ liệu thực tế từ Strava. Mỗi môn được xét độc lập, không quy đổi cự ly.",
    formula: "Tổng Điểm GP = Run + Bike + Swim",
    icon: ShieldCheck,
    accent: "text-primary",
    glow: "from-primary/15",
    tag: "RUN + BIKE + SWIM",
  },
  {
    eyebrow: "ĐIỂM THƯỞNG PR & ROAD RACE",
    title: "Bứt phá thành tích, nhận điểm thưởng",
    description:
      "Cộng +3đ / +2đ / +1đ cho Top 3 thành tích tốt nhất ở các cự ly chuẩn trên bảng Nam & Nữ.",
    icon: Medal,
    accent: "text-accent",
    glow: "from-accent/15",
    tag: "TOP 3 · NAM & NỮ",
  },
] as const;

export function GrandPrixHighlightsCarousel(): ReactElement {
  const [activeIndex, setActiveIndex] = useState(0);
  const slide = SLIDES[activeIndex] ?? SLIDES[0];
  const Icon = slide.icon;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % SLIDES.length);
    }, 5000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const move = (offset: number): void => {
    setActiveIndex((index) => (index + offset + SLIDES.length) % SLIDES.length);
  };

  return (
    <section
      aria-label="Điểm nổi bật Grand Prix"
      aria-roledescription="carousel"
      className="relative overflow-hidden rounded-3xl border border-primary/25 bg-card shadow-lg shadow-primary/5"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${slide.glow} via-transparent to-gold/5`}
      />
      <div className="relative min-h-64 p-5 sm:min-h-60 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-3 py-1.5">
            <Sparkles className="size-3.5 text-primary" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              ART 4.30 · GRAND PRIX X3
            </span>
          </div>
          <span className={`rounded-full border border-border/70 bg-background/60 px-2.5 py-1 text-[10px] font-bold tracking-wider ${slide.accent}`}>
            {slide.tag}
          </span>
        </div>

        <div className="mt-5 flex items-start gap-3">
          <span className={`grid size-11 shrink-0 place-items-center rounded-2xl border border-current/20 bg-background/60 ${slide.accent}`}>
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className={`text-[10px] font-extrabold uppercase tracking-[0.2em] ${slide.accent}`}>
              {slide.eyebrow}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              {slide.title}
            </h2>
          </div>
        </div>

        {("formula" in slide) && (
          <p className="mt-4 rounded-xl border border-primary/20 bg-background/70 px-3 py-2 text-center font-display text-lg font-extrabold text-primary sm:text-xl">
            {slide.formula}
          </p>
        )}
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {slide.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/rules"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-lime-400 px-5 py-2.5 text-sm font-extrabold text-black shadow-lg shadow-lime-400/15 transition hover:-translate-y-0.5 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Xem chi tiết điều lệ & Bảng điểm →
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                move(-1);
              }}
              aria-label="Slide trước"
              className="grid size-9 place-items-center rounded-full border border-border/80 bg-background/70 text-foreground transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                move(1);
              }}
              aria-label="Slide tiếp theo"
              className="grid size-9 place-items-center rounded-full border border-border/80 bg-background/70 text-foreground transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Chọn slide">
          {SLIDES.map((item, index) => (
            <button
              key={item.eyebrow}
              type="button"
              onClick={() => {
                setActiveIndex(index);
              }}
              aria-label={`Đi tới slide ${index + 1}: ${item.eyebrow}`}
              aria-current={index === activeIndex ? "true" : undefined}
              className={`h-1.5 rounded-full transition-all ${
                index === activeIndex ? "w-7 bg-primary" : "w-1.5 bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
