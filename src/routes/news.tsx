import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { clubQuery } from "@/lib/club.functions";
import { pageMeta } from "@/lib/route-meta";
import { nextRace } from "@/lib/sheet-parse";
import { Countdown } from "@/components/art/countdown";
import { RaceBoard } from "@/components/art/race-board";
import { YearSelector } from "@/components/art/year-selector";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { useYearContext } from "@/components/art/year-context";
import { requireSignedInUser } from "@/lib/route-auth";

export const Route = createFileRoute("/news")({
  ssr: false,
  beforeLoad: requireSignedInUser,
  head: () =>
    pageMeta("Bảng tin Giải chạy", "Các giải chạy sắp diễn ra và đang diễn ra của CLB ART 4.30."),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQuery()),
  component: NewsPage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được dữ liệu.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

function NewsPage() {
  const { selectedYear } = useYearContext();
  const { data } = useSuspenseQuery(clubQuery(selectedYear));
  const yearRaces = data.races.filter((race) => Number(race.date.slice(0, 4)) === selectedYear);
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold uppercase">Mùa giải {selectedYear}</h1>
        <YearSelector dataYears={data.races.map((race) => Number(race.date.slice(0, 4)))} />
      </div>
      <SeasonDataNotice year={selectedYear} hasData={data.hasSeasonData} />
      <Countdown race={nextRace(yearRaces, new Date())} athletes={data.athletes} />
      <RaceBoard races={yearRaces} athletes={data.athletes} />
    </main>
  );
}
