import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { clubQuery } from "@/lib/club.functions";
import { createAthleteProfileData } from "@/lib/athlete-profile-data";
import { pageMeta } from "@/lib/route-meta";
import { AthleteAvatar, PageHeader } from "@/components/art/page-header";
import { AthleteProfileDialog } from "@/components/art/athlete-profile-dialog";
import { useAthleteProfileRankings } from "@/components/art/use-athlete-profile-rankings";
import type { PublicAthlete, SportWeek } from "@/lib/club-types";
import { YearSelector } from "@/components/art/year-selector";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { useYearContext } from "@/components/art/year-context";
import { requireSignedInUser } from "@/lib/route-auth";

export const Route = createFileRoute("/weekly")({
  ssr: false,
  beforeLoad: requireSignedInUser,
  head: () =>
    pageMeta(
      "Thống kê tuần",
      "Khối lượng Chạy, Đạp, Bơi tuần này, tuần trước và từ đầu năm của từng VĐV.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQuery()),
  component: WeeklyPage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được dữ liệu.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

function Cell({
  label,
  w,
  color,
  hasYearData,
}: {
  label: string;
  w: SportWeek;
  color: string;
  hasYearData: boolean;
}) {
  const up = w.thisWeek >= w.lastWeek;
  return (
    <div className="rounded-xl bg-secondary px-2 py-2">
      <div className={`text-[10px] font-semibold uppercase tracking-widest ${color}`}>{label}</div>
      <div className="flex items-baseline gap-1">
        <span className="font-display text-lg font-bold tabular-nums">
          {w.thisWeek.toLocaleString("vi-VN")}
        </span>
        {hasYearData &&
          (up ? (
            <ArrowUpRight className="size-3 text-primary" />
          ) : (
            <ArrowDownRight className="size-3 text-destructive" />
          ))}
      </div>
      <div className="text-[10px] text-muted-foreground">
        trước {w.lastWeek.toLocaleString("vi-VN")} · YTD {w.ytd.toLocaleString("vi-VN")}
      </div>
    </div>
  );
}

function WeeklyPage() {
  const { selectedYear } = useYearContext();
  const { data } = useSuspenseQuery(clubQuery(selectedYear));
  const hasYearData = data.hasSeasonData;
  const [selectedAthlete, setSelectedAthlete] = useState<{
    athlete: PublicAthlete;
    rank: number;
  } | null>(null);
  const { rankings, profileAthletes, canViewFullProfile, rankingsError, avatarError } =
    useAthleteProfileRankings(selectedYear);
  const list = data.athletes.toSorted(
      (a, b) =>
        b.run.thisWeek +
        b.ride.thisWeek +
        b.swim.thisWeek -
        (a.run.thisWeek + a.ride.thisWeek + a.swim.thisWeek),
    );
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <PageHeader kicker="Khối lượng tập luyện" title="Thống kê tuần" />
      <YearSelector dataYears={data.races.map((race) => Number(race.date.slice(0, 4)))} />
      <SeasonDataNotice year={selectedYear} hasData={hasYearData} />
      <ul className="space-y-3">
        {list.map((a, i) => (
          <li key={a.id} className="rounded-2xl border bg-card p-3">
            <button
              type="button"
              onClick={() => {
                setSelectedAthlete({ athlete: a, rank: i + 1 });
              }}
              aria-label={`Xem hồ sơ ${a.name}`}
              className="mb-2 flex w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <AthleteAvatar
                name={a.name}
                avatar={profileAthletes?.find((item) => item.id === a.id)?.avatar ?? a.avatar}
                size="size-8"
              />
              <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
              {hasYearData && i === 0 && (
                <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  VĐV chăm chỉ
                </span>
              )}
            </button>
            <div className="grid grid-cols-3 gap-2">
              <Cell label="Run" w={a.run} color="text-run" hasYearData={hasYearData} />
              <Cell label="Ride" w={a.ride} color="text-ride" hasYearData={hasYearData} />
              <Cell label="Swim" w={a.swim} color="text-swim" hasYearData={hasYearData} />
            </div>
          </li>
        ))}
      </ul>
      <AthleteProfileDialog
        athlete={
          selectedAthlete === null
            ? null
            : createAthleteProfileData(
                profileAthletes?.find((item) => item.id === selectedAthlete.athlete.id) ??
                  selectedAthlete.athlete,
                selectedAthlete.rank,
                "Tuần này · tổng khối lượng",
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
