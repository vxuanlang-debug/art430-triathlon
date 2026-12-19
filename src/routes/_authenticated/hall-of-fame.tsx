import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Clock3, Medal, Sparkles, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { PageHeader, AthleteAvatar } from "@/components/art/page-header";
import { clubPrAchievementsQuery } from "@/lib/club.functions";
import type { ClubPrAchievement } from "@/lib/pr-achievements";
import { normalizedHeader } from "@/lib/sheet-parse";
import { pageMeta } from "@/lib/route-meta";

const MONTH_NAMES = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

export const Route = createFileRoute("/_authenticated/hall-of-fame")({
  head: () =>
    pageMeta(
      "Phòng truyền thống",
      "Vinh danh PR, thành tích cá nhân và dấu mốc thi đấu của VĐV ART 4.30 theo tháng, năm.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubPrAchievementsQuery()),
  component: HallOfFamePage,
  errorComponent: () => (
    <p role="alert" className="p-6 text-destructive">
      Không tải được thành tích từ tab PR. Vui lòng kiểm tra Google Sheet và thử lại.
    </p>
  ),
});

function formatAchievementDate(date: string): string {
  return new Date(`${date}T00:00:00+07:00`).toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

function HallOfFamePage(): ReactElement {
  const { data } = useSuspenseQuery(clubPrAchievementsQuery());
  if (data.reason !== "ok") {
    return (
      <main className="club-page space-y-4">
        <PageHeader kicker="ART 4.30" title="Phòng truyền thống" />
        <p role="status" className="rounded-2xl border bg-card p-4 text-sm">
          {data.reason === "locked"
            ? "Tài khoản đã bị khóa."
            : "Tài khoản đang chờ quản trị viên duyệt."}
        </p>
      </main>
    );
  }
  return <HallOfFameRecords achievements={data.achievements} />;
}

function HallOfFameRecords({
  achievements,
}: {
  achievements: Array<ClubPrAchievement>;
}): ReactElement {
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedAthlete, setSelectedAthlete] = useState("all");
  const years = useMemo(
    () =>
      [...new Set(achievements.map((item) => item.date.slice(0, 4)))].toSorted((a, b) =>
        b.localeCompare(a),
      ),
    [achievements],
  );
  const athletes = useMemo(
    () =>
      [...new Set(achievements.map((item) => item.athleteName))].toSorted((a, b) =>
        a.localeCompare(b, "vi"),
      ),
    [achievements],
  );
  const filtered = useMemo(
    () =>
      achievements.filter((item) => {
        return (
          (selectedYear === "all" || item.date.startsWith(`${selectedYear}-`)) &&
          (selectedMonth === "all" || item.date.slice(5, 7) === selectedMonth) &&
          (selectedAthlete === "all" || item.athleteName === selectedAthlete)
        );
      }),
    [achievements, selectedAthlete, selectedMonth, selectedYear],
  );
  const grouped = useMemo(() => {
    const groups = new Map<string, Array<(typeof filtered)[number]>>();
    for (const achievement of filtered) {
      const key = achievement.date.slice(0, 7);
      const existing = groups.get(key);
      if (existing === undefined) {
        groups.set(key, [achievement]);
      } else {
        existing.push(achievement);
      }
    }
    return [...groups.entries()];
  }, [filtered]);
  const personalRecords = filtered.filter((item) =>
    normalizedHeader(item.note).includes("pha pr"),
  ).length;

  return (
    <main className="club-page space-y-6">
      <PageHeader kicker="Dấu mốc đáng nhớ" title="Phòng truyền thống" />

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-4">
          <Trophy className="size-5 text-gold" />
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
            {filtered.length}
          </p>
          <p className="text-xs text-muted-foreground">Thành tích được vinh danh</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <Sparkles className="size-5 text-primary" />
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
            {personalRecords}
          </p>
          <p className="text-xs text-muted-foreground">Lần phá PR</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <Medal className="size-5 text-accent" />
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
            {new Set(filtered.map((item) => item.athleteName)).size}
          </p>
          <p className="text-xs text-muted-foreground">VĐV được ghi nhận</p>
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-3">
        <label className="space-y-2 text-sm font-medium">
          Năm
          <select
            aria-label="Lọc thành tích theo năm"
            value={selectedYear}
            onChange={(event) => {
              setSelectedYear(event.target.value);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">Tất cả các năm</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm font-medium">
          Tháng
          <select
            aria-label="Lọc thành tích theo tháng"
            value={selectedMonth}
            onChange={(event) => {
              setSelectedMonth(event.target.value);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">Tất cả các tháng</option>
            {MONTH_NAMES.map((month, index) => (
              <option key={month} value={String(index + 1).padStart(2, "0")}>
                {month}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm font-medium">
          Vận động viên
          <select
            aria-label="Lọc thành tích theo vận động viên"
            value={selectedAthlete}
            onChange={(event) => {
              setSelectedAthlete(event.target.value);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">Tất cả VĐV</option>
            {athletes.map((athlete) => (
              <option key={athlete} value={athlete}>
                {athlete}
              </option>
            ))}
          </select>
        </label>
      </section>

      {grouped.length === 0 ? (
        <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
          Chưa có thành tích phù hợp với bộ lọc.
        </p>
      ) : (
        grouped.map(([monthKey, monthAchievements]) => {
          const month = Number(monthKey.slice(5, 7));
          const year = monthKey.slice(0, 4);
          const monthName = MONTH_NAMES[month - 1] ?? `Tháng ${month}`;
          return (
            <section key={monthKey} className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase">
                <CalendarDays className="size-5 text-primary" />
                {monthName} {year}
              </h2>
              <ol className="space-y-3">
                {monthAchievements.map((achievement) => {
                  const isPr = normalizedHeader(achievement.note).includes("pha pr");
                  return (
                    <li
                      key={achievement.id}
                      className="rounded-2xl border bg-card p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <AthleteAvatar
                            name={achievement.athleteName}
                            avatar=""
                            size="size-10"
                          />
                          <div className="min-w-0">
                            <h3 className="truncate font-semibold">{achievement.athleteName}</h3>
                            <p className="text-xs text-muted-foreground">
                              {formatAchievementDate(achievement.date)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            isPr
                              ? "border-primary/30 bg-primary/10 text-primary"
                              : "border-gold/30 bg-gold/10 text-gold"
                          }`}
                        >
                          {isPr ? "Phá PR" : achievement.achievement || "Thành tích"}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                        {achievement.distance !== "" && (
                          <span className="rounded-md bg-secondary px-2 py-1 font-semibold">
                            {achievement.distance}
                          </span>
                        )}
                        {achievement.event !== "" && (
                          <span className="text-muted-foreground">{achievement.event}</span>
                        )}
                      </div>

                      <AchievementPhoto
                        imageUrl={achievement.imageUrl}
                        athleteName={achievement.athleteName}
                        event={achievement.event}
                      />

                      {achievement.previousResult !== "" || achievement.newResult !== "" ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-background p-3">
                          <Clock3 className="size-4 text-accent" />
                          {achievement.previousResult !== "" && (
                            <span className="text-sm text-muted-foreground line-through">
                              {achievement.previousResult}
                            </span>
                          )}
                          {achievement.previousResult !== "" && achievement.newResult !== "" && (
                            <span aria-hidden="true" className="text-primary">
                              →
                            </span>
                          )}
                          {achievement.newResult !== "" && (
                            <span className="font-display text-lg font-bold text-primary">
                              {achievement.newResult}
                            </span>
                          )}
                        </div>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{achievement.note || achievement.achievement}</span>
                        {achievement.points > 0 && (
                          <span className="rounded-full border border-gold/30 px-2 py-1 font-semibold text-gold">
                            +{achievement.points} điểm
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })
      )}
    </main>
  );
}

function AchievementPhoto({
  imageUrl,
  athleteName,
  event,
}: {
  imageUrl: string;
  athleteName: string;
  event: string;
}): ReactElement | null {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (imageUrl === "" || failedUrl === imageUrl) {
    return null;
  }
  return (
    <figure className="mt-4 overflow-hidden rounded-xl border bg-background p-2">
      <img
        src={imageUrl}
        alt={`${athleteName}${event === "" ? "" : ` tại ${event}`} nhận thành tích`}
        loading="lazy"
        className="max-h-96 w-full rounded-lg object-contain"
        onError={() => {
          setFailedUrl(imageUrl);
        }}
      />
      {event !== "" && (
        <figcaption className="mt-2 text-center text-xs text-muted-foreground">
          Hình ảnh tại {event}
        </figcaption>
      )}
    </figure>
  );
}
