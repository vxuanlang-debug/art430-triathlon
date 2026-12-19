import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { CalendarDays, ChevronRight, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { PublicAthlete, Race } from "@/lib/club-types";
import { RaceRegistrationPanel } from "@/components/art/race-registration-panel";

function parts(ms: number): Array<{ label: string; value: number }> {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    { label: "Ngày", value: Math.floor(s / 86_400) },
    { label: "Giờ", value: Math.floor((s % 86_400) / 3600) },
    { label: "Phút", value: Math.floor((s % 3600) / 60) },
    { label: "Giây", value: s % 60 },
  ];
}

export function Countdown({
  race,
  athletes = [],
}: {
  race: Race | null;
  athletes?: Array<PublicAthlete>;
}): ReactElement {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(t);
    };
  }, []);

  if (race === null) {
    return (
      <section className="rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
        <p className="font-display text-xl font-bold text-muted-foreground">
          Chưa có giải chạy sắp tới.
        </p>
        <Link
          to="/news"
          className="mt-3 inline-flex items-center text-sm font-semibold text-primary"
        >
          Xem tất cả giải đấu <ChevronRight className="size-4" />
        </Link>
      </section>
    );
  }
  const target = new Date(race.date);
  const left = now === null ? null : parts(target.getTime() - now);
  return (
    <section className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
        Giải chạy tiếp theo
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold leading-tight">{race.name}</h2>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="size-4" />
          {target.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            timeZone: "Asia/Ho_Chi_Minh",
          })}
        </span>
        {race.distance !== "" && (
          <span className="font-semibold text-primary">{race.distance}</span>
        )}
        {race.location !== "" && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-4" />
            {race.location}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {(left ?? parts(0)).map((p) => (
          <div key={p.label} className="rounded-xl bg-secondary py-3 text-center">
            <div className="font-display text-3xl font-extrabold tabular-nums text-primary">
              {left === null ? "--" : String(p.value).padStart(2, "0")}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {p.label}
            </div>
          </div>
        ))}
      </div>
      <RaceRegistrationPanel race={race} athletes={athletes} />
      <Link
        to="/news"
        className="mt-4 inline-flex items-center text-sm font-semibold text-primary"
      >
        Xem tất cả giải đấu <ChevronRight className="size-4" />
      </Link>
    </section>
  );
}
