import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import type { PublicAthlete as Athlete, ScheduleItem } from "@/lib/club-types";
import { AthleteAvatar } from "./page-header";

interface Slide {
  kicker: string;
  title: string;
  rows: Array<{ athlete: Athlete; value: string }>;
}

const DAYS = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export function HighlightSlides({
  athletes,
  schedule,
}: {
  athletes: Array<Athlete>;
  schedule: Array<ScheduleItem>;
}): ReactElement {
  const top = (f: (a: Athlete) => number, unit: string): Slide["rows"] =>
    athletes
      .toSorted((a, b) => f(b) - f(a))
      .slice(0, 3)
      .map((a) => ({ athlete: a, value: `${f(a).toLocaleString("vi-VN")} ${unit}` }));
  const slides: Array<Slide> = [
    { kicker: "Tuần này", title: "VĐV chăm chỉ", rows: top((a) => a.run.thisWeek, "km chạy") },
    { kicker: "Từ đầu năm", title: "Top quãng đường", rows: top((a) => a.run.ytd, "km") },
    { kicker: "Đa môn", title: "Top Grand Prix x3", rows: top((a) => a.gpTotal, "điểm") },
  ];
  const today = DAYS[new Date().getDay()] ?? "";
  const session = schedule.find((s) => s.day === today);

  return (
    <section aria-label="Điểm nổi bật" className="-mx-4">
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {session !== undefined && (
          <article className="w-[85%] shrink-0 snap-center rounded-2xl border bg-primary p-4 text-primary-foreground">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">
              Buổi tập hôm nay · {session.day}
            </p>
            <h3 className="mt-1 font-display text-2xl font-extrabold">{session.activity}</h3>
            <p className="mt-2 text-sm">{session.plan}</p>
            <p className="mt-3 text-xs font-semibold opacity-80">
              {session.start} · {session.location}
            </p>
          </article>
        )}
        {slides.map((s) => (
          <article
            key={s.title}
            className="w-[85%] shrink-0 snap-center rounded-2xl border bg-card p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              {s.kicker}
            </p>
            <h3 className="font-display text-2xl font-extrabold">{s.title}</h3>
            <ol className="mt-3 space-y-2">
              {s.rows.map((r, i) => (
                <li key={r.athlete.id}>
                  <Link
                    to="/athletes/$athleteId"
                    params={{ athleteId: r.athlete.id }}
                    className="flex items-center gap-3"
                  >
                    <span
                      className={`w-4 font-display font-bold ${i === 0 ? "text-gold" : "text-muted-foreground"}`}
                    >
                      {i + 1}
                    </span>
                    <AthleteAvatar name={r.athlete.name} avatar={r.athlete.avatar} size="size-8" />
                    <span className="min-w-0 flex-1 truncate text-sm">{r.athlete.name}</span>
                    <span className="shrink-0 font-display font-bold tabular-nums">{r.value}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
      <p className="px-4 text-[11px] text-muted-foreground">Vuốt ngang để xem thêm →</p>
    </section>
  );
}
