import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { CalendarDays, ExternalLink, MapPin } from "lucide-react";
import { activeRaces, daysUntilRace, raceIsOngoing } from "@/lib/sheet-parse";
import type { PublicAthlete, Race } from "@/lib/club-types";
import { RaceRegistrationPanel } from "@/components/art/race-registration-panel";

function formatRaceDate(value: string): string {
  return new Date(value).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function validRegistrationUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
    return null;
  } catch (error) {
    if (error instanceof TypeError) {
      return null;
    }
    throw error;
  }
}

export function RaceBoard({
  races,
  athletes = [],
}: {
  races: Array<Race>;
  athletes?: Array<PublicAthlete>;
}): ReactElement {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const visibleRaces = activeRaces(races, now);
  return (
    <section className="space-y-3">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Races</p>
          <h2 className="font-display text-2xl font-bold uppercase">Bảng tin Giải chạy</h2>
        </div>
        <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
          {visibleRaces.length} giải
        </span>
      </header>

      {visibleRaces.length === 0 ? (
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          Hiện không có giải sắp diễn ra hoặc đang diễn ra.
        </p>
      ) : (
        <ol className="space-y-3">
          {visibleRaces.map((race) => {
            const ongoing = raceIsOngoing(race, now);
            const startDate = formatRaceDate(race.date);
            const endDate = formatRaceDate(race.endDate);
            const registrationUrl = validRegistrationUrl(race.registrationUrl);
            return (
              <li
                key={`${race.date}-${race.name}`}
                className="rounded-2xl border bg-card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    {startDate === endDate ? startDate : `${startDate} – ${endDate}`}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      ongoing ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary"
                    }`}
                  >
                    {ongoing ? "Đang diễn ra" : "Sắp diễn ra"}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold leading-tight">{race.name}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                  {race.distance !== "" && (
                    <span className="font-semibold text-primary">{race.distance}</span>
                  )}
                  {race.location !== "" && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {race.location}
                    </span>
                  )}
                  {!ongoing && (
                    <span className="font-semibold text-accent">
                      Còn {daysUntilRace(race, now)} ngày
                    </span>
                  )}
                </div>
                {registrationUrl !== null && (
                  <div className="mt-3 border-t border-border/70 pt-3">
                    <a
                      href={registrationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      Chi tiết / Đăng ký
                      <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                )}
                <RaceRegistrationPanel race={race} athletes={athletes} />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
