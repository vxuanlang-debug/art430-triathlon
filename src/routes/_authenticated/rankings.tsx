import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement } from "react";
import { clubQuery, rankingsQuery } from "@/lib/club.functions";
import { createAthleteProfileData } from "@/lib/athlete-profile-data";
import type { AthleteProfileData } from "@/lib/athlete-profile-data";
import type { RankingKey } from "@/lib/rankings";
import { AthleteAvatar, PageHeader } from "@/components/art/page-header";
import { AthleteProfileDialog } from "@/components/art/athlete-profile-dialog";
import { pageMeta } from "@/lib/route-meta";
import { YearSelector } from "@/components/art/year-selector";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { useYearContext } from "@/components/art/year-context";

export const Route = createFileRoute("/_authenticated/rankings")({
  head: () =>
    pageMeta(
      "Thứ hạng thành tích",
      "Thứ hạng tất cả VĐV ART 4.30 ở 5K, 10K, 21K, 42K, bơi 100m và đạp 1km.",
    ),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(rankingsQuery()),
      context.queryClient.ensureQueryData(clubQuery()),
    ]),
  component: RankingsPage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được thứ hạng.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

const LABELS: Record<RankingKey, { title: string; unit: string; color: string }> = {
  pr5k: { title: "5 km", unit: "", color: "text-run" },
  pr10k: { title: "10 km", unit: "", color: "text-run" },
  prHm: { title: "21 km · Half Marathon", unit: "", color: "text-run" },
  prFm: { title: "42 km · Full Marathon", unit: "", color: "text-run" },
  bestSwim100: { title: "Bơi 100 m", unit: "phút/100m", color: "text-swim" },
  bestRide1k: { title: "Đạp nhanh nhất 1 km", unit: "", color: "text-ride" },
};

function RankingsPage(): ReactElement {
  const { selectedYear } = useYearContext();
  const { data } = useSuspenseQuery(rankingsQuery(selectedYear));
  const { data: club } = useSuspenseQuery(clubQuery(selectedYear));
  const hasYearData = club.hasSeasonData;
  const [selectedAthlete, setSelectedAthlete] = useState<AthleteProfileData | null>(null);
  if (!hasYearData) {
    return (
      <main className="club-page space-y-6">
        <PageHeader kicker="Bảng xếp hạng CLB" title="Thứ hạng thành tích" />
        <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
        <SeasonDataNotice year={selectedYear} hasData={hasYearData} />
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          Chưa có thành tích PR được ghi nhận cho mùa giải {selectedYear}.
        </p>
      </main>
    );
  }
  if (data.reason !== "ok") {
    return (
      <main className="club-page space-y-4">
        <PageHeader kicker="ART 4.30" title="Thứ hạng" />
        <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
        <p>
          {data.reason === "locked"
            ? "Tài khoản đã bị khóa."
            : "Tài khoản đang chờ quản trị viên duyệt."}
        </p>
      </main>
    );
  }
  return (
    <main className="club-page space-y-6">
      <PageHeader kicker="Bảng xếp hạng CLB" title="Thứ hạng thành tích" />
      <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
      {data.avatarError && (
        <p role="status" className="text-sm text-muted-foreground">
          Đã tải thứ hạng; một số ảnh đại diện chưa tải được.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.boards.map((board) => {
          const label = LABELS[board.key];
          return (
            <section key={board.key} className="rounded-2xl border bg-card p-4">
              <h2 className={`mb-3 font-display text-xl font-bold uppercase ${label.color}`}>
                {label.title}
              </h2>
              {board.entries.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có thành tích.</p>
              ) : (
                <ol className="space-y-1">
                  {board.entries.map((entry, i) => {
                    const athlete = data.athletes.find((item) => item.id === entry.id);
                    return (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (athlete !== undefined) {
                              setSelectedAthlete(
                                createAthleteProfileData(athlete, i + 1, label.title, data.boards),
                              );
                            }
                          }}
                          aria-label={`Xem hồ sơ ${entry.name}`}
                          className="grid w-full grid-cols-[2rem_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span
                            className={`font-display text-lg font-bold ${i === 0 ? "text-gold" : i < 5 ? "text-primary" : "text-muted-foreground"}`}
                          >
                            {i + 1}
                          </span>
                          <AthleteAvatar name={entry.name} avatar={entry.avatar} size="size-8" />
                          <span className="truncate font-medium">{entry.name}</span>
                          <span className="font-display font-bold tabular-nums">
                            {entry.display}
                            {label.unit === "" ? (
                              ""
                            ) : (
                              <span className="ml-1 text-xs font-normal text-muted-foreground">
                                {label.unit}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>
      <AthleteProfileDialog
        athlete={selectedAthlete}
        canViewFullProfile={data.reason === "ok"}
        rankingsError={false}
        avatarError={data.avatarError}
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
