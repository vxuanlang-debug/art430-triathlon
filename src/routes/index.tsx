import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import {
  Bike,
  CalendarDays,
  ChevronRight,
  Clock,
  Crown,
  Flag,
  Footprints,
  MapPin,
  Trophy,
  Waves,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { clubQuery } from "@/lib/club.functions";
import { mockClubData, mockClubMonthlyTrend } from "@/lib/club-mock-data";
import { YearSelector } from "@/components/art/year-selector";
import { nextRace } from "@/lib/sheet-parse";
import { Countdown } from "@/components/art/countdown";
import { AthleteAvatar } from "@/components/art/page-header";
import {
  grandPrixStandings,
  clubWeeklyVolumes,
  clubYearHighlights,
  topWeeklyAthlete,
  totalClubWorkoutSessions,
  totalGrandPrixPoints,
} from "@/lib/dashboard-metrics";
import { useYearContext } from "@/components/art/year-context";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { HeroCarousel } from "@/components/art/hero-carousel";
import { CountUp } from "@/components/art/count-up";
import { ClubGallery, ClubLightbox } from "@/components/art/club-gallery";
import type { ClubMediaItem } from "@/lib/club-media";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ART 4.30 — Bảng xếp hạng & thống kê tuần" },
      {
        name: "description",
        content: "Grand Prix, thống kê Run/Ride/Swim và giải chạy tiếp theo của CLB ART 4.30.",
      },
      { property: "og:title", content: "ART 4.30 — Bảng xếp hạng & thống kê tuần" },
      {
        property: "og:description",
        content: "Grand Prix, thống kê Run/Ride/Swim và giải chạy tiếp theo của CLB ART 4.30.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => {
    // Bolt Preview blocks the internal data API and returns an HTML error page,
    // so the home page renders straight from hardcoded sample club data.
    context.queryClient.setQueryData(["club", 2026], mockClubData(2026));
    context.queryClient.setQueryData(["club-media"], []);
    context.queryClient.setQueryData(["club-monthly-trend", 2026], mockClubMonthlyTrend(2026));
  },
  component: Index,
  errorComponent: ({ reset }) => (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-8">
      <p role="alert" className="text-destructive">
        Không tải được dữ liệu CLB. Vui lòng thử lại.
      </p>
      <button
        type="button"
        className="rounded-md border px-4 py-2 text-sm"
        onClick={reset}
      >
        Thử tải lại
      </button>
    </main>
  ),
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

const WEEKDAYS: Record<string, string> = {
  Sun: "Chủ Nhật",
  Mon: "Thứ 2",
  Tue: "Thứ 3",
  Wed: "Thứ 4",
  Thu: "Thứ 5",
  Fri: "Thứ 6",
  Sat: "Thứ 7",
};

function ActualMonthDot({
  cx,
  cy,
  payload,
}: {
  cx?: number;
  cy?: number;
  payload?: { hasActualData?: boolean };
}): ReactElement | null {
  if (
    typeof cx !== "number" ||
    typeof cy !== "number" ||
    payload?.hasActualData !== true
  ) {
    return null;
  }
  return <circle cx={cx} cy={cy} r={3.5} fill="#facc15" stroke="var(--card)" strokeWidth={2} />;
}

function Index(): ReactElement {
  const { selectedYear } = useYearContext();
  const { data } = useSuspenseQuery(clubQuery(2026));
  const mockGalleryItems: Array<ClubMediaItem> = [
    {
      id: "mock-run",
      title: "Bứt phá trên đường chạy",
      description: "Các VĐV ART 4.30 trong một giải marathon sớm sương mù",
      url: "https://images.unsplash.com/photo-1552674605-db6769d064d2?auto=format&fit=crop&w=1600&q=80",
      category: "race",
      showOnBanner: true,
      sortOrder: 0,
    },
    {
      id: "mock-ride",
      title: "Quãng đường dài cuối tuần",
      description: "Đoàn đạp xe của câu lạc bộ trên cung đường rừng",
      url: "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1600&q=80",
      category: "training",
      showOnBanner: true,
      sortOrder: 1,
    },
    {
      id: "mock-swim",
      title: "Vắt mình qua sóng nước",
      description: "Khoảnh khắc bơi trong giải 3 môn phối hợp",
      url: "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=1600&q=80",
      category: "moment",
      showOnBanner: true,
      sortOrder: 2,
    },
  ];
  const bannerSlides = mockGalleryItems.filter((item) => item.showOnBanner);
  const [lightboxItem, setLightboxItem] = useState<ClubMediaItem | null>(null);
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const updateToday = (): void => {
      const weekday = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Ho_Chi_Minh",
        weekday: "short",
      }).format(new Date());
      setToday(WEEKDAYS[weekday] ?? null);
    };
    updateToday();
    const timer = setInterval(updateToday, 60_000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const todayWorkout = data.schedule.find((session) => {
    return (
      today !== null &&
      session.day.trim().toLocaleLowerCase("vi-VN") === today.toLocaleLowerCase("vi-VN")
    );
  });
  const hasYearData = data.hasSeasonData;
  const yearRaces = data.races.filter((race) => Number(race.date.slice(0, 4)) === selectedYear);
  const yearHighlights = clubYearHighlights(
    data.athletes,
    data.races,
    selectedYear,
    data.hasSeasonData,
  );
  const weeklyTrend = clubWeeklyVolumes(data.athletes);
  const monthlyTrend = {
    isPending: false,
    isError: false,
    isSuccess: true,
    data: mockClubMonthlyTrend(selectedYear),
  };
  const totals = [
    {
      label: "Chạy",
      value: weeklyTrend[1]?.run ?? 0,
      icon: Footprints,
      color: "text-run",
    },
    {
      label: "Đạp",
      value: weeklyTrend[1]?.ride ?? 0,
      icon: Bike,
      color: "text-ride",
    },
    {
      label: "Bơi",
      value: weeklyTrend[1]?.swim ?? 0,
      icon: Waves,
      color: "text-swim",
    },
  ];
  const weeklyTotal = totals.reduce((total, sport) => total + sport.value, 0);
  const weeklyLeaders: Array<{
    label: string;
    sport: "total" | "ride" | "swim";
    athlete: ReturnType<typeof topWeeklyAthlete>;
  }> = [
    {
      label: "Dẫn đầu tuần",
      sport: "total",
      athlete: topWeeklyAthlete(data.athletes, "total"),
    },
    {
      label: "Top 1 Ride tuần này",
      sport: "ride",
      athlete: topWeeklyAthlete(data.athletes, "ride"),
    },
    {
      label: "Top 1 Swim tuần này",
      sport: "swim",
      athlete: topWeeklyAthlete(data.athletes, "swim"),
    },
  ];
  const grandPrixTop = hasYearData
    ? grandPrixStandings(data.athletes).slice(0, 3)
    : [];
  const podium = [
    { athlete: grandPrixTop[1], rank: 2 },
    { athlete: grandPrixTop[0], rank: 1 },
    { athlete: grandPrixTop[2], rank: 3 },
  ].flatMap(({ athlete, rank }) => (athlete === undefined ? [] : [{ athlete, rank }]));
  const podiumColors: Record<number, string> = {
    1: "border-gold/70 bg-gold/5 shadow-gold/10",
    2: "border-slate-300/50 bg-slate-300/5 shadow-slate-300/10",
    3: "border-amber-700/60 bg-amber-700/5 shadow-amber-700/10",
  };
  const raceForYear = nextRace(yearRaces, new Date());

  return (
    <main className="relative isolate mx-auto max-w-6xl space-y-6 overflow-hidden px-4 pb-8 pt-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem]"
        style={{ backgroundImage: "var(--gradient-hero)" }}
      />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
            Running Club
          </p>
          <h1 className="font-display text-4xl font-extrabold italic leading-none">
            ART <span className="text-primary">4.30</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="rounded-full border bg-card/70 px-3 py-1 text-xs text-muted-foreground">
            {data.athletes.length} VĐV
          </span>
          <YearSelector dataYears={data.races.map((race) => Number(race.date.slice(0, 4)))} />
        </div>
      </header>

      <SeasonDataNotice year={selectedYear} hasData={hasYearData} />

      <HeroCarousel slides={bannerSlides} onOpenSlide={setLightboxItem} />

      {data.error !== null && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Không tải được dữ liệu thực tế. Đang hiển thị dữ liệu mẫu.
        </p>
      )}

      <section
        aria-label={`Cột mốc CLB năm ${selectedYear}`}
        className="rounded-3xl border border-primary/20 bg-card/75 p-4 shadow-lg shadow-primary/5 backdrop-blur-md sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-accent">
              ART 4.30 · Mùa giải {selectedYear}
            </p>
            <h2 className="font-display text-xl font-bold uppercase sm:text-2xl">
              Cột mốc toàn CLB
            </h2>
          </div>
          <Flag className="size-6 shrink-0 text-primary" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-primary/15 bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tổng km lũy kế
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-primary">
              <CountUp value={yearHighlights.ytdKm} />
              <span className="ml-1 text-sm font-semibold">km</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {!hasYearData
                ? "Chưa có số liệu tập luyện cho năm này."
                : "Chạy · Đạp · Bơi"}
            </p>
          </div>
          <div className="rounded-2xl border border-run/20 bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-run/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tổng km lũy kế Run
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-run">
              <CountUp value={yearHighlights.ytdRunKm} />
              <span className="ml-1 text-sm font-semibold">km</span>
            </p>
          </div>
          <div className="rounded-2xl border border-ride/20 bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-ride/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tổng km lũy kế Ride
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-ride">
              <CountUp value={yearHighlights.ytdRideKm} />
              <span className="ml-1 text-sm font-semibold">km</span>
            </p>
          </div>
          <div className="rounded-2xl border border-swim/20 bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-swim/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tổng km lũy kế Swim
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-swim">
              <CountUp value={yearHighlights.ytdSwimKm} />
              <span className="ml-1 text-sm font-semibold">km</span>
            </p>
          </div>
          <div className="rounded-2xl border border-accent/20 bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-accent/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Giải đã hoàn thành
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-accent">
              <CountUp value={yearHighlights.completedRaces} format={(current) => String(Math.round(current))} />
            </p>
            <p className="text-xs text-muted-foreground">Theo lịch giải của CLB</p>
          </div>
          <div className="rounded-2xl border border-gold/20 bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-gold/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tổng buổi tập toàn CLB
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-gold">
              {hasYearData ? (
                <CountUp
                  value={totalClubWorkoutSessions(data.athletes)}
                  format={(current) => Math.round(current).toLocaleString("vi-VN")}
                />
              ) : (
                0
              )}
              <span className="ml-1 text-sm font-semibold">buổi</span>
            </p>
            <p className="text-xs text-muted-foreground">Run · Ride · Swim trong mùa giải</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Countdown race={raceForYear} athletes={data.athletes} />

        <section
          className="club-fade-in-up rounded-2xl border bg-card/85 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/20"
          style={{ animationDelay: "60ms" }}
        >
          <div className="mb-3 flex items-center gap-2">
            <CalendarDays className="size-5 text-primary" />
            <h2 className="font-display text-xl font-bold uppercase">Bài tập hôm nay</h2>
          </div>
          {todayWorkout === undefined ? (
            <p className="text-sm text-muted-foreground">
              {today === null ? "Đang xác định lịch tập hôm nay…" : "Hôm nay chưa có giáo án."}
            </p>
          ) : (
            <>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                {todayWorkout.day}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold">{todayWorkout.activity}</h3>
              <p className="mt-2 text-sm text-foreground/90">{todayWorkout.plan}</p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-4" />
                  {todayWorkout.start} – {todayWorkout.end}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-4" />
                  {todayWorkout.location}
                </span>
              </div>
            </>
          )}
          <Link
            to="/schedule"
            className="mt-4 inline-flex items-center text-sm font-semibold text-primary"
          >
            Xem lịch tập <ChevronRight className="size-4" />
          </Link>
        </section>

        <section
          className="club-fade-in-up rounded-2xl border bg-card/85 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-ride/40 hover:shadow-xl hover:shadow-ride/20"
          style={{ animationDelay: "140ms" }}
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Tuần này · toàn CLB
              </p>
              <h2 className="font-display text-xl font-bold uppercase">Sản lượng tập luyện</h2>
            </div>
            <div className="text-right">
              <div className="font-display text-2xl font-extrabold tabular-nums">
                {weeklyTotal.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
              </div>
              <div className="text-xs text-muted-foreground">km tổng</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {totals.map((sport) => (
              <div
                key={sport.label}
                className="rounded-xl bg-secondary p-3 transition-colors hover:bg-secondary/80"
              >
                <sport.icon className={`size-5 ${sport.color}`} />
                <div className="mt-2 font-display text-xl font-bold tabular-nums">
                  {sport.value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
                </div>
                <div className="text-xs text-muted-foreground">km · {sport.label}</div>
              </div>
            ))}
          </div>
          {hasYearData && (
            <div className="mt-4 space-y-2">
              {weeklyLeaders.map(({ label, sport, athlete }) =>
                athlete === undefined ? (
                  <p key={label} className="rounded-xl border p-3 text-sm text-muted-foreground">
                    {label}: Chưa có hoạt động ghi nhận tuần này.
                  </p>
                ) : (
                  <Link
                    key={label}
                    to="/athletes/$athleteId"
                    params={{ athleteId: athlete.id }}
                    className="flex items-center gap-3 rounded-xl border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:bg-secondary"
                  >
                    <AthleteAvatar name={athlete.name} avatar={athlete.avatar} size="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted-foreground">{label}</span>
                      <span className="block truncate font-semibold">{athlete.name}</span>
                    </span>
                    <span className="font-display font-bold tabular-nums">
                      {(sport === "total"
                        ? athlete.run.thisWeek + athlete.ride.thisWeek + athlete.swim.thisWeek
                        : athlete[sport].thisWeek
                      ).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}{" "}
                      km
                    </span>
                  </Link>
                ),
              )}
            </div>
          )}
        </section>

        <section
          className="club-fade-in-up rounded-2xl border bg-card/85 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-xl hover:shadow-gold/20"
          style={{ animationDelay: "220ms" }}
        >
          <header className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase">
              <Trophy className="size-5 text-gold" /> Grand Prix X3
            </h2>
            <Link
              to="/grand-prix"
              className="inline-flex shrink-0 items-center text-sm font-semibold text-primary"
            >
              Xem toàn bộ <ChevronRight className="size-4" />
            </Link>
          </header>
          {grandPrixTop.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {hasYearData
                ? "Chưa có dữ liệu xếp hạng."
                : `0 điểm Grand Prix · Mùa giải ${selectedYear} chưa có dữ liệu thi đấu.`}
            </p>
          ) : (
            <div className="grid grid-cols-3 items-end gap-2">
              {podium.map(({ athlete, rank }) => {
                const progress =
                  grandPrixTop[0] !== undefined && totalGrandPrixPoints(grandPrixTop[0]) > 0
                    ? Math.round(
                        (totalGrandPrixPoints(athlete) / totalGrandPrixPoints(grandPrixTop[0])) *
                          100,
                      )
                    : 0;
                const height = rank === 1 ? "min-h-56" : rank === 2 ? "min-h-48" : "min-h-44";

                return (
                  <Link
                    key={athlete.id}
                    to="/athletes/$athleteId"
                    params={{ athleteId: athlete.id }}
                    className={`flex ${height} flex-col items-center justify-end rounded-2xl border p-2 text-center shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-3 ${podiumColors[rank] ?? "border-border bg-card"}`}
                    aria-label={`Hạng ${rank}: ${athlete.name}, ${totalGrandPrixPoints(athlete)} điểm`}
                  >
                    {rank === 1 && <Crown className="mb-1 size-6 text-gold" />}
                    <span className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Hạng {rank}
                    </span>
                    <AthleteAvatar
                      name={athlete.name}
                      avatar={athlete.avatar}
                      size="size-10"
                    />
                    <span className="mt-2 w-full truncate text-xs font-semibold sm:text-sm">
                      {athlete.name}
                    </span>
                    <span className="mt-1 font-display text-xl font-extrabold tabular-nums">
                      {totalGrandPrixPoints(athlete)}
                      <span className="ml-1 text-xs font-semibold text-muted-foreground">đ</span>
                    </span>
                    <div className="mt-2 w-full rounded-full bg-background/70">
                      <span
                        className="block h-1.5 rounded-full bg-primary transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="mt-1 text-[10px] text-muted-foreground">{progress}% điểm</span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ClubGallery items={mockGalleryItems} onOpenLightbox={setLightboxItem} />

      <section
        className="club-fade-in-up rounded-2xl border bg-card/85 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-swim/40 hover:shadow-xl hover:shadow-swim/20 lg:col-span-2"
        style={{ animationDelay: "300ms" }}
      >
        <header className="mb-2 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Phong độ toàn đội
            </p>
            <h2 className="font-display text-xl font-bold uppercase">Xu hướng khối lượng CLB</h2>
          </div>
          <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
            Năm {selectedYear} • 12 tháng
          </span>
        </header>
        <div className="h-72 w-full">
          {monthlyTrend.isPending ? (
            <p role="status" className="px-3 py-6 text-sm text-muted-foreground">
              Đang tải dữ liệu tháng từ tab Trend...
            </p>
          ) : monthlyTrend.isError ? (
            <p role="alert" className="px-3 py-6 text-sm text-destructive">
              Không tải được dữ liệu thực tế từ tab Trend. Vui lòng kiểm tra tab và thử lại.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyTrend.data.months}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickFormatter={(value: number) => `${value}`}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
                  formatter={(value, name) => [
                    `${Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                  }}
                />
                <Legend />
                <Bar
                  dataKey="run"
                  name="Chạy"
                  stackId="volume"
                  fill="#a3e635"
                  barSize={24}
                />
                <Bar
                  dataKey="ride"
                  name="Đạp"
                  stackId="volume"
                  fill="#fb923c"
                  barSize={24}
                />
                <Bar
                  dataKey="swim"
                  name="Bơi"
                  stackId="volume"
                  fill="#38bdf8"
                  barSize={24}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Tổng tháng"
                  stroke="#facc15"
                  strokeWidth={2.5}
                  dot={ActualMonthDot}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="linear"
                  dataKey="trend"
                  name="Đường xu hướng (Trend)"
                  stroke="#e2e8f0"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                  activeDot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {monthlyTrend.isSuccess
            ? monthlyTrend.data.note
            : `Dữ liệu tổng hợp thực tế theo tháng từ tab Trend — Mùa giải ${selectedYear}`}
        </p>
      </section>

      <ClubLightbox item={lightboxItem} onClose={() => { setLightboxItem(null); }} />
    </main>
  );
}
