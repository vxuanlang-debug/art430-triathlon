import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { clubQuery } from "@/lib/club.functions";
import { GrandPrixHighlightsCarousel } from "@/components/art/grand-prix-highlights-carousel";
import { YearSelector } from "@/components/art/year-selector";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { useYearContext } from "@/components/art/year-context";
import { createAthleteProfileData } from "@/lib/athlete-profile-data";
import { pageMeta } from "@/lib/route-meta";
import { AthleteAvatar, PageHeader } from "@/components/art/page-header";
import { AthleteProfileDialog } from "@/components/art/athlete-profile-dialog";
import { useAthleteProfileRankings } from "@/components/art/use-athlete-profile-rankings";
import { grandPrixStandings, totalGrandPrixPoints } from "@/lib/dashboard-metrics";
import type { PublicAthlete as Athlete, SportDetail } from "@/lib/club-types";
import { requireSignedInUser } from "@/lib/route-auth";

const SPORTS = [
  { key: "total", label: "Tổng" },
  { key: "run", label: "Chạy" },
  { key: "ride", label: "Đạp" },
  { key: "swim", label: "Bơi" },
] as const;
type SportKey = (typeof SPORTS)[number]["key"];
const GENDERS = ["Tất cả", "Nam", "Nữ"] as const;

const searchSchema = z.object({ sport: z.string().optional(), gender: z.string().optional() });
const toSport = (v: string | undefined): SportKey =>
  SPORTS.find((s) => s.key === v)?.key ?? "total";

export const Route = createFileRoute("/grand-prix")({
  ssr: false,
  beforeLoad: requireSignedInUser,
  validateSearch: searchSchema,
  head: () =>
    pageMeta("Grand Prix x3", "Bảng điểm Grand Prix ba môn Chạy, Đạp, Bơi của CLB ART 4.30."),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQuery()),
  component: GrandPrixPage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được dữ liệu.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

function points(a: Athlete, sport: SportKey): number {
  if (sport === "run") {
    return a.gpRun;
  }
  if (sport === "ride") {
    return a.gpBike;
  }
  if (sport === "swim") {
    return a.gpSwim;
  }
  return totalGrandPrixPoints(a);
}

function detailOf(a: Athlete, sport: SportKey): SportDetail | null {
  if (sport === "run") {
    return a.runDetail;
  }
  if (sport === "ride") {
    return a.rideDetail;
  }
  if (sport === "swim") {
    return a.swimDetail;
  }
  return null;
}

function GrandPrixPage() {
  const { selectedYear } = useYearContext();
  const { data } = useSuspenseQuery(clubQuery(selectedYear));
  const hasYearData = data.hasSeasonData;
  const [selectedAthlete, setSelectedAthlete] = useState<{
    athlete: Athlete;
    rank: number;
  } | null>(null);
  const { rankings, profileAthletes, canViewFullProfile, rankingsError, avatarError } =
    useAthleteProfileRankings(selectedYear);
  const yearAthletes = data.athletes;
  const search = Route.useSearch();
  const sport = toSport(search.sport);
  const sportLabel = SPORTS.find((item) => item.key === sport)?.label ?? "Tổng";
  const gender = search.gender ?? "Tất cả";
  const genderAthletes = yearAthletes.filter(
    (athlete) => gender === "Tất cả" || athlete.gender === gender,
  );
  const list =
    sport === "total"
      ? grandPrixStandings(genderAthletes)
      : genderAthletes.toSorted((a, b) => points(b, sport) - points(a, sport));

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <PageHeader kicker="Run · Bike · Swim" title="Grand Prix x3" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <YearSelector dataYears={data.races.map((race) => Number(race.date.slice(0, 4)))} />
      </div>
      <SeasonDataNotice year={selectedYear} hasData={hasYearData} />
      <GrandPrixHighlightsCarousel />

      <div className="grid grid-cols-4 rounded-full bg-secondary p-1" role="tablist">
        {SPORTS.map((s) => (
          <Link
            key={s.key}
            to="/grand-prix"
            search={(prev) => ({ ...prev, sport: s.key })}
            role="tab"
            aria-selected={sport === s.key}
            className={`rounded-full py-1.5 text-center text-sm font-semibold ${sport === s.key ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            {s.label}
          </Link>
        ))}
      </div>
      <div className="flex gap-2">
        {GENDERS.map((g) => (
          <Link
            key={g}
            to="/grand-prix"
            search={(prev) => ({ ...prev, gender: g })}
            className={`rounded-full border px-3 py-1 text-xs ${gender === g ? "border-primary text-primary" : "text-muted-foreground"}`}
          >
            {g}
          </Link>
        ))}
      </div>

      <ol className="space-y-2">
        {list.map((a, i) => {
          const d = detailOf(a, sport);
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedAthlete({ athlete: a, rank: i + 1 });
                }}
                aria-label={`Xem hồ sơ ${a.name}`}
                className="grid w-full grid-cols-[1.75rem_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 text-left hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  className={`font-display text-xl font-bold ${i === 0 ? "text-gold" : i < 3 ? "text-primary" : "text-muted-foreground"}`}
                >
                  {i + 1}
                </span>
                <AthleteAvatar
                  name={a.name}
                  avatar={profileAthletes?.find((item) => item.id === a.id)?.avatar || a.avatar}
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{a.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {d === null
                      ? `Chạy ${a.gpRun} · Đạp ${a.gpBike} · Bơi ${a.gpSwim}`
                      : `${d.workouts} bài · ${d.km.toLocaleString("vi-VN")} km · best ${d.best === "" ? "—" : d.best}`}
                  </span>
                </span>
                <span className="font-display text-2xl font-bold tabular-nums">
                  {points(a, sport)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <AthleteProfileDialog
        athlete={
          selectedAthlete === null
            ? null
            : createAthleteProfileData(
                profileAthletes?.find((item) => item.id === selectedAthlete.athlete.id) ??
                  selectedAthlete.athlete,
                selectedAthlete.rank,
                sport === "total" ? "Grand Prix tổng" : `Grand Prix ${sportLabel}`,
                hasYearData ? rankings : undefined,
              )
        }
        canViewFullProfile={canViewFullProfile && hasYearData}
        rankingsError={rankingsError}
        avatarError={avatarError}
        open={selectedAthlete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAthlete(null);
          }
        }}
      />
    </main>
  );
}
