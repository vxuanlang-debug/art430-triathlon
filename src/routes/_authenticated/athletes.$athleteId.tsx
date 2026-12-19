import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import type { ReactElement } from "react";
import { AthleteBadgeList } from "@/components/art/athlete-badge-list";
import { AthleteMonthlyVolumeChart } from "@/components/art/athlete-monthly-volume-chart";
import { AthleteAvatar } from "@/components/art/page-header";
import { athleteBadges } from "@/lib/athlete-badges";
import { createAthleteProfileData } from "@/lib/athlete-profile-data";
import { findAthleteByIdentifier } from "@/lib/athlete-lookup";
import { athleteProfileQuery, clubQuery } from "@/lib/club.functions";
import { pageMeta } from "@/lib/route-meta";
import { YearSelector } from "@/components/art/year-selector";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { useYearContext } from "@/components/art/year-context";

export const Route = createFileRoute("/_authenticated/athletes/$athleteId")({
  loader: async ({ context, params }) => {
    const club = await context.queryClient.ensureQueryData(clubQuery());
    if (club.error !== null) {
      throw new Error(club.error);
    }
    const athlete = findAthleteByIdentifier(club.athletes, params.athleteId);
    if (athlete === undefined) {
      throw notFound();
    }
    return { name: athlete.name };
  },
  head: ({ loaderData }) =>
    pageMeta(
      loaderData === undefined ? "Hồ sơ VĐV" : loaderData.name,
      "Thành tích, khối lượng tập luyện và huy hiệu của VĐV CLB ART 4.30.",
    ),
  component: AthletePage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được hồ sơ VĐV.</p>,
  notFoundComponent: () => (
    <div className="space-y-3 p-6">
      <p>Không tìm thấy VĐV.</p>
      <Link to="/" className="text-primary">
        Về trang chủ
      </Link>
    </div>
  ),
});

function formatKm(value: number): string {
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;
}

function AthletePage(): ReactElement {
  const { athleteId } = Route.useParams();
  const { selectedYear } = useYearContext();
  const { data: club } = useSuspenseQuery(clubQuery(selectedYear));
  const hasYearData = club.hasSeasonData;
  const { data: profileResult } = useSuspenseQuery(
    athleteProfileQuery(athleteId, selectedYear),
  );

  if (profileResult.reason !== "ok" || profileResult.athlete === null) {
    const message =
      profileResult.reason === "pending"
        ? "Tài khoản đang chờ quản trị viên duyệt."
        : profileResult.reason === "locked"
          ? "Tài khoản đã bị khóa."
          : profileResult.reason === "forbidden"
            ? "Bạn không có quyền xem hồ sơ này."
            : "Không tìm thấy VĐV.";
    return (
      <main className="club-page">
        <p role="alert">{message}</p>
      </main>
    );
  }

  const athlete = profileResult.athlete;
  const rank = club.athletes
    .toSorted((left, right) => right.gpTotal - left.gpTotal)
    .findIndex((item) => item.id === athlete.id) + 1;
  const profile = createAthleteProfileData(
    athlete,
    rank,
    "Grand Prix X3",
  );
  const badges = athleteBadges({
    pr5k: profile.pr5k,
    pr10k: profile.pr10k,
    prHm: profile.prHm,
    prFm: profile.prFm,
    ytdRunKm: profile.run.ytd,
    gpRun: profile.gpRun,
    gpBike: profile.gpBike,
    gpSwim: profile.gpSwim,
  });
  const prs = [
    { label: "5K", value: profile.pr5k },
    { label: "10K", value: profile.pr10k },
    { label: "21.1K", value: profile.prHm },
    { label: "42.2K", value: profile.prFm },
    { label: "Bơi 100 m", value: profile.bestSwim100 },
    { label: "Đạp 1 km", value: profile.bestRide1k },
  ];
  const weekly = [
    { label: "Chạy", value: profile.run.thisWeek },
    { label: "Đạp", value: profile.ride.thisWeek },
    { label: "Bơi", value: profile.swim.thisWeek },
  ];
  const ytd = [
    { label: "Chạy", value: profile.run.ytd },
    { label: "Đạp", value: profile.ride.ytd },
    { label: "Bơi", value: profile.swim.ytd },
  ];

  return (
    <main className="club-page space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Quay lại
        </Link>
        <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
      </div>
      <SeasonDataNotice year={selectedYear} hasData={hasYearData} />

      <header className="flex items-center gap-4">
        <AthleteAvatar name={profile.name} avatar={profile.avatar} size="size-16" />
        <div className="min-w-0">
          <h1 className="break-words font-display text-3xl font-extrabold">{profile.name}</h1>
          <p className="text-sm text-muted-foreground">
            {profile.gender} ·{" "}
            {hasYearData ? `Hạng ${profile.rank} Grand Prix X3` : "Chưa có thứ hạng mùa giải này"}
          </p>
        </div>
      </header>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold uppercase">Grand Prix X3</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Tổng điểm", value: profile.gpTotal },
            { label: "Chạy", value: profile.gpRun },
            { label: "Đạp", value: profile.gpBike },
            { label: "Bơi", value: profile.gpSwim },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border bg-card p-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold uppercase">Thành tích PR</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {prs.map((pr) => (
            <div key={pr.label} className="rounded-2xl border bg-card p-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                {pr.label}
              </p>
              <p className="mt-1 break-words font-display text-lg font-bold tabular-nums">
                {pr.value === "" ? "--:--" : pr.value}
              </p>
            </div>
          ))}
        </div>
        {!hasYearData && (
          <p className="mt-2 text-xs text-muted-foreground">
            Chưa có thành tích PR theo năm cho mùa giải {selectedYear}.
          </p>
        )}
        {profileResult.avatarError && (
          <p className="mt-2 text-xs text-muted-foreground">
            Đã tải hồ sơ; ảnh đại diện chưa tải được.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold uppercase">Khối lượng tuần này</h2>
        <div className="grid grid-cols-3 gap-2">
          {weekly.map((item) => (
            <div key={item.label} className="rounded-xl border bg-card p-3 text-center">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="font-display text-lg font-bold tabular-nums">
                {formatKm(item.value)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold uppercase">Lũy kế năm (YTD)</h2>
        <div className="grid grid-cols-3 gap-2">
          {ytd.map((item) => (
            <div key={item.label} className="rounded-xl border bg-card p-3 text-center">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="font-display text-lg font-bold tabular-nums">
                {formatKm(item.value)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <h2 className="mb-3 font-display text-xl font-bold uppercase">Huy hiệu thành tích</h2>
        <AthleteBadgeList badges={badges} />
      </section>
      <AthleteMonthlyVolumeChart athleteId={profile.id} />
    </main>
  );
}
