import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AthleteAvatar, PageHeader } from "@/components/art/page-header";
import { SeasonDataNotice } from "@/components/art/season-data-notice";
import { useYearContext } from "@/components/art/year-context";
import { YearSelector } from "@/components/art/year-selector";
import { comparisonQuery } from "@/lib/members.functions";
import { clubQuery } from "@/lib/club.functions";
import { clubYearOptions } from "@/lib/club-years";
import {
  athleteComparisonMetrics,
  comparisonScore,
  selfYearSnapshotComparisonMetrics,
} from "@/lib/compare-metrics";
import type { ComparisonCategory, ComparisonMetric } from "@/lib/compare-metrics";
import { pageMeta } from "@/lib/route-meta";

export const Route = createFileRoute("/_authenticated/compare")({
  head: () =>
    pageMeta(
      "So sánh VĐV",
      "So sánh thành tích cá nhân, Grand Prix và khối lượng tập với các bạn CLB ART 4.30.",
    ),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(comparisonQuery([], 2026)),
      context.queryClient.ensureQueryData(clubQuery()),
    ]),
  component: ComparePage,
});

interface ChartMetric {
  metric: string;
  first: number | null;
  second: number | null;
}

function formatDuration(seconds: number): string {
  const wholeSeconds = Math.trunc(seconds);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const remainder = wholeSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function formatNumber(value: number): string {
  return value.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
}

function AthleteMetricChart({
  title,
  data,
  firstName,
  secondName,
  timeValues = false,
}: {
  title: string;
  data: Array<ChartMetric>;
  firstName: string;
  secondName: string;
  timeValues?: boolean;
}): ReactElement {
  const formatAxisValue = (value: number): string =>
    timeValues ? formatDuration(value) : formatNumber(value);
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis
              dataKey="metric"
              stroke="var(--muted-foreground)"
              tick={{ fontSize: 11 }}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              width={timeValues ? 64 : 48}
              tickFormatter={(value) => formatAxisValue(Number(value))}
            />
            <Tooltip
              contentStyle={{ background: "var(--card)", border: "1px solid var(--border)" }}
              formatter={(value) => formatAxisValue(Number(value))}
            />
            <Legend />
            <Bar dataKey="first" name={firstName} fill="#a3e635" radius={[4, 4, 0, 0]} />
            <Bar dataKey="second" name={secondName} fill="#fb7185" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function statusStyle(status: ComparisonMetric["status"]): string {
  if (status === "ahead") {
    return "border-emerald-400/25 bg-emerald-400/10 text-emerald-400";
  }
  if (status === "behind") {
    return "border-rose-500/25 bg-rose-500/10 text-rose-500";
  }
  return "border-amber-400/25 bg-amber-400/10 text-amber-400";
}

function ComparisonTable({
  category,
  metrics,
  firstName,
  secondName,
}: {
  category: ComparisonCategory;
  metrics: Array<ComparisonMetric>;
  firstName: string;
  secondName: string;
}): ReactElement {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <h2 className="border-b px-4 py-3 font-display text-lg font-bold uppercase text-primary">
        {category}
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-secondary/70">
              <th className="min-w-52 p-3 text-left">Chỉ số</th>
              <th className="min-w-32 p-3 text-left">{firstName} (A)</th>
              <th className="min-w-32 p-3 text-left">{secondName} (B)</th>
              <th className="min-w-56 p-3 text-left">Chênh lệch (Bạn vs Đối thủ)</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric) => (
              <tr key={metric.label} className="border-t border-border/70">
                <th className="p-3 text-left font-medium">
                  <span>{metric.label}</span>
                  {metric.firstShare === null ? (
                    <p className="mt-2 text-[11px] font-normal text-muted-foreground">
                      Chưa đủ dữ liệu để so sánh
                    </p>
                  ) : (
                    <>
                      <div
                        role="img"
                        aria-label={`Tỷ trọng: ${firstName} ${formatNumber(metric.firstShare)}%, ${secondName} ${formatNumber(100 - metric.firstShare)}%`}
                        className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-rose-500/80"
                      >
                        <span
                          className="h-full bg-lime-400 transition-[width]"
                          style={{ width: `${metric.firstShare}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[10px] font-normal text-muted-foreground">
                        A {formatNumber(metric.firstShare)}% · B {formatNumber(100 - metric.firstShare)}%
                      </p>
                    </>
                  )}
                </th>
                <td className="p-3 font-medium tabular-nums">{metric.first}</td>
                <td className="p-3 font-medium tabular-nums">{metric.second}</td>
                <td className="p-3">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${statusStyle(metric.status)}`}
                  >
                    {metric.difference}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ComparePage(): ReactElement {
  const { selectedYear } = useYearContext();
  const [mode, setMode] = useState<"head-to-head" | "self-comparison">("head-to-head");
  const [opponentId, setOpponentId] = useState("");
  const [selfComparisonAthleteId, setSelfComparisonAthleteId] = useState("");
  const [yearA, setYearA] = useState(selectedYear);
  const [yearB, setYearB] = useState(selectedYear < 2030 ? selectedYear + 1 : selectedYear - 1);
  const selectedAthleteId =
    mode === "head-to-head" ? opponentId : selfComparisonAthleteId;
  const { data } = useSuspenseQuery(
    comparisonQuery(selectedAthleteId === "" ? [] : [selectedAthleteId], selectedYear),
  );
  const { data: club } = useSuspenseQuery(clubQuery(selectedYear));
  const selectedIds = selectedAthleteId === "" ? [] : [selectedAthleteId];
  const { data: yearDataA } = useSuspenseQuery(comparisonQuery(selectedIds, yearA));
  const { data: yearDataB } = useSuspenseQuery(comparisonQuery(selectedIds, yearB));

  useEffect(() => {
    if (data.reason !== "ok") {
      return;
    }
    if (mode === "head-to-head" && opponentId === "") {
      const defaultOpponent = club.athletes.find((athlete) => athlete.id !== data.selfId);
      if (defaultOpponent !== undefined) {
        setOpponentId(defaultOpponent.id);
      }
    } else if (mode === "self-comparison" && selfComparisonAthleteId === "") {
      setSelfComparisonAthleteId(data.selfId ?? "");
    }
  }, [
    club.athletes,
    data.reason,
    data.selfId,
    mode,
    opponentId,
    selfComparisonAthleteId,
  ]);

  const years = clubYearOptions([
    ...club.races.map((race) => Number(race.date.slice(0, 4))),
    selectedYear,
  ]);

  if (data.reason !== "ok") {
    const message =
      data.reason === "unlinked"
        ? "Hồ sơ chưa liên kết với VĐV nên chưa có mốc cá nhân để so sánh. Hãy liên hệ quản trị viên để cập nhật hồ sơ."
        : data.reason === "pending"
          ? "Tài khoản đang chờ quản trị viên duyệt."
          : data.reason === "locked"
            ? "Tài khoản đã bị khóa."
            : "Chưa tìm thấy hồ sơ của bạn trong Google Sheet.";
    return (
      <main className="club-page space-y-4">
        <PageHeader kicker="ART 4.30" title="So sánh VĐV" />
        <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
        <SeasonDataNotice year={selectedYear} hasData={club.hasSeasonData} />
        <p>{message}</p>
        <Link to="/account" className="text-primary">
          Về tài khoản →
        </Link>
      </main>
    );
  }

  const accountAthlete = data.athletes.find((athlete) => athlete.id === data.selfId);
  const opponent = data.athletes.find((athlete) => athlete.id === opponentId);
  const selfCompareAthleteA = yearDataA.athletes.find(
    (athlete) => athlete.id === selfComparisonAthleteId,
  );
  const selfCompareAthleteB = yearDataB.athletes.find(
    (athlete) => athlete.id === selfComparisonAthleteId,
  );
  const selfCompareAthlete = selfCompareAthleteA ?? selfCompareAthleteB;
  if (accountAthlete === undefined) {
    return (
      <main className="club-page space-y-4">
        <PageHeader kicker="ART 4.30" title="So sánh VĐV" />
        <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
        <p>Không tìm thấy VĐV đã liên kết với tài khoản của bạn.</p>
      </main>
    );
  }

  const headToHeadMetrics =
    opponent === undefined
      ? []
      : athleteComparisonMetrics(
          accountAthlete,
          opponent,
        );
  const selfMetrics =
    selfCompareAthleteA === undefined || selfCompareAthleteB === undefined
      ? []
      : selfYearSnapshotComparisonMetrics(selfCompareAthleteA, selfCompareAthleteB);
  const activeMetrics = mode === "head-to-head" ? headToHeadMetrics : selfMetrics;
  const score = comparisonScore(activeMetrics);
  const leader =
    score.firstLeads > score.secondLeads
      ? mode === "head-to-head"
        ? accountAthlete.name
        : `Năm ${yearB}`
      : score.secondLeads > score.firstLeads
        ? mode === "head-to-head"
          ? opponent?.name
          : `Năm ${yearA}`
        : null;
  const scoreSummary =
    score.comparable === 0
      ? "Chưa đủ dữ liệu đối đầu"
      : leader === null
        ? `Đối đầu cân bằng · ${score.comparable} chỉ số hợp lệ`
        : mode === "head-to-head"
          ? `${leader} dẫn trước ${Math.max(score.firstLeads, score.secondLeads)} / ${score.comparable} chỉ số`
          : `${leader} tiến bộ hơn ở ${Math.max(score.firstLeads, score.secondLeads)} / ${score.comparable} chỉ số`;
  const headToHeadCategories: Array<ComparisonCategory> = [
    "Điểm Grand Prix X3",
    "Khối lượng Tuần này",
    "Lũy kế Năm (YTD)",
    "Thành tích cá nhân (PR)",
  ];
  const selfComparisonCategories: Array<ComparisonCategory> = [
    "Số bài tập",
    "Điểm Grand Prix X3",
    "Lũy kế Năm (YTD)",
    "Thành tích cá nhân (PR)",
  ];
  const categories =
    mode === "head-to-head" ? headToHeadCategories : selfComparisonCategories;
  const rankA = (athleteId: string): number =>
    club.athletes
      .toSorted((left, right) => right.gpTotal - left.gpTotal)
      .findIndex((athlete) => athlete.id === athleteId) + 1;
  const chartData = (category: ComparisonCategory): Array<ChartMetric> =>
    activeMetrics
      .filter((metric) => metric.category === category)
      .map((metric) => ({
        metric: metric.label,
        first: metric.firstValue,
        second: metric.secondValue,
      }));
  const prChartData = chartData("Thành tích cá nhân (PR)").filter(
    (metric) => !metric.metric.startsWith("Tốc độ"),
  );
  const bikeSpeedChartData = chartData("Thành tích cá nhân (PR)").filter((metric) =>
    metric.metric.startsWith("Tốc độ"),
  );
  const selfPrUnavailable =
    mode === "self-comparison" &&
    !activeMetrics.some(
      (metric) =>
        metric.category === "Thành tích cá nhân (PR)" &&
        metric.firstValue !== null &&
        metric.secondValue !== null,
    );
  const bothSelfYearsUnavailable =
    mode === "self-comparison" && !yearDataA.hasSeasonData && !yearDataB.hasSeasonData;

  return (
    <main className="club-page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader kicker="ART 4.30 · Cá nhân" title="So sánh VĐV" />
        <YearSelector dataYears={club.races.map((race) => Number(race.date.slice(0, 4)))} />
      </div>
      <SeasonDataNotice year={selectedYear} hasData={club.hasSeasonData} />
      {data.avatarError && (
        <p role="status" className="text-sm text-muted-foreground">
          Đã tải dữ liệu so sánh; một số ảnh đại diện chưa tải được.
        </p>
      )}

      <div
        className="grid grid-cols-2 rounded-full bg-secondary p-1"
        role="tablist"
        aria-label="Chế độ so sánh"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "head-to-head"}
          onClick={() => {
            setMode("head-to-head");
          }}
          className={`rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
            mode === "head-to-head" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
          }`}
        >
          So sánh 2 VĐV
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "self-comparison"}
          onClick={() => {
            setMode("self-comparison");
          }}
          className={`rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
            mode === "self-comparison"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          }`}
        >
          Tự so sánh qua các năm
        </button>
      </div>

      {mode === "head-to-head" ? (
        <section className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2">
          <div className="space-y-2 text-sm font-medium">
            VĐV của bạn (A)
            <p className="rounded-md border bg-background px-3 py-2">{accountAthlete.name}</p>
          </div>
          <label className="space-y-2 text-sm font-medium">
            Đối thủ (B)
            <select
              aria-label="Chọn đối thủ để so sánh"
              value={opponentId}
              onChange={(event) => {
                setOpponentId(event.target.value);
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="">Chọn VĐV</option>
              {club.athletes
                .filter((athlete) => athlete.id !== data.selfId)
                .map((athlete) => (
                  <option key={athlete.id} value={athlete.id}>
                    {athlete.name}
                  </option>
                ))}
            </select>
          </label>
        </section>
      ) : (
        <section className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-3">
          <label className="space-y-2 text-sm font-medium">
            VĐV
            <select
              aria-label="Chọn VĐV tự so sánh"
              value={selfComparisonAthleteId}
              onChange={(event) => {
                setSelfComparisonAthleteId(event.target.value);
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="">Chọn VĐV</option>
              {club.athletes.map((athlete) => (
                <option key={athlete.id} value={athlete.id}>
                  {athlete.name}
                  {athlete.id === data.selfId ? " · Bạn" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm font-medium">
            Mốc Năm A
            <select
              aria-label="Mốc Năm A"
              value={yearA}
              onChange={(event) => {
                setYearA(Number(event.target.value));
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm font-medium">
            Mốc Năm B
            <select
              aria-label="Mốc Năm B"
              value={yearB}
              onChange={(event) => {
                setYearB(Number(event.target.value));
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
        </section>
      )}

      {mode === "self-comparison" ? (
        <div className="flex flex-wrap gap-2">
          <SeasonDataNotice year={yearA} hasData={yearDataA.hasSeasonData} />
          <SeasonDataNotice year={yearB} hasData={yearDataB.hasSeasonData} />
        </div>
      ) : null}

      {mode === "head-to-head" && opponent === undefined ? (
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          Chọn một VĐV để xem bảng so sánh trong mùa giải {selectedYear}.
        </p>
      ) : mode === "self-comparison" && selfCompareAthlete === undefined ? (
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          Đang tải dữ liệu VĐV đã chọn…
        </p>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-3xl border border-primary/25 bg-card p-4 shadow-lg shadow-primary/5 sm:p-6">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(163,230,53,0.12),transparent_65%)]" />
            {mode === "head-to-head" && opponent !== undefined ? (
              <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-6">
                <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
                  <AthleteAvatar
                    name={accountAthlete.name}
                    avatar={accountAthlete.avatar}
                    size="size-16 sm:size-20"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                      VĐV của bạn · A
                    </p>
                    <h2 className="break-words font-display text-lg font-extrabold sm:text-2xl">
                      {accountAthlete.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {club.hasSeasonData
                        ? `Hạng Grand Prix #${rankA(accountAthlete.id)}`
                        : "Chưa có thứ hạng mùa giải này"}
                    </p>
                  </div>
                </div>
                <div className="font-display text-2xl font-black italic text-primary sm:text-4xl">
                  VS
                </div>
                <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row-reverse sm:text-right">
                  <AthleteAvatar
                    name={opponent.name}
                    avatar={opponent.avatar}
                    size="size-16 sm:size-20"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400">
                      Đối thủ · B
                    </p>
                    <h2 className="break-words font-display text-lg font-extrabold sm:text-2xl">
                      {opponent.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {club.hasSeasonData
                        ? `Hạng Grand Prix #${rankA(opponent.id)}`
                        : "Chưa có thứ hạng mùa giải này"}
                    </p>
                  </div>
                </div>
              </div>
            ) : selfCompareAthlete !== undefined ? (
              <div className="relative flex flex-wrap items-center justify-center gap-4 text-center">
                <AthleteAvatar
                  name={selfCompareAthlete.name}
                  avatar={selfCompareAthlete.avatar}
                  size="size-16 sm:size-20"
                />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                    Tự đối đầu qua các mùa
                  </p>
                  <h2 className="font-display text-xl font-extrabold sm:text-2xl">
                    {selfCompareAthlete.name}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Năm {yearA} <span className="px-2 text-primary">VS</span> Năm {yearB}
                  </p>
                </div>
              </div>
            ) : null}
            <p className="relative mx-auto mt-5 w-fit rounded-full border border-primary/25 bg-background/70 px-4 py-2 text-center text-sm font-bold text-foreground">
              {bothSelfYearsUnavailable
                ? `Chưa có dữ liệu thi đấu cho mốc năm ${yearA} và ${yearB}`
                : mode === "self-comparison"
                ? score.firstLeads > score.secondLeads
                  ? `Năm ${yearB} tiến bộ hơn ở ${score.firstLeads} / ${score.comparable} chỉ số`
                  : score.secondLeads > score.firstLeads
                    ? `Năm ${yearB} thấp hơn ở ${score.secondLeads} / ${score.comparable} chỉ số`
                    : `Giữ nguyên hoặc cân bằng · ${score.comparable} chỉ số hợp lệ`
                : scoreSummary}
            </p>
          </section>

          <div className="space-y-4">
            {categories.map((category) => (
              <ComparisonTable
                key={category}
                category={category}
                metrics={activeMetrics.filter((metric) => metric.category === category)}
                firstName={mode === "self-comparison" ? `Năm ${yearA}` : accountAthlete.name}
                secondName={mode === "self-comparison" ? `Năm ${yearB}` : (opponent?.name ?? "")}
              />
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {categories
              .filter((category) => category !== "Thành tích cá nhân (PR)")
              .map((category) => (
                <AthleteMetricChart
                  key={category}
                  title={category}
                  data={chartData(category)}
                  firstName={mode === "self-comparison" ? `Năm ${yearA}` : accountAthlete.name}
                  secondName={mode === "self-comparison" ? `Năm ${yearB}` : (opponent?.name ?? "")}
                />
              ))}
            <AthleteMetricChart
              title="Thành tích PR (thời gian)"
              data={prChartData}
              firstName={mode === "self-comparison" ? `Năm ${yearA}` : accountAthlete.name}
              secondName={mode === "self-comparison" ? `Năm ${yearB}` : (opponent?.name ?? "")}
              timeValues
            />
            <AthleteMetricChart
              title="Tốc độ đạp 1 km (km/h)"
              data={bikeSpeedChartData}
              firstName={mode === "self-comparison" ? `Năm ${yearA}` : accountAthlete.name}
              secondName={mode === "self-comparison" ? `Năm ${yearB}` : (opponent?.name ?? "")}
            />
            {mode === "self-comparison" && selfPrUnavailable && (
              <p className="rounded-xl border bg-secondary p-3 text-sm text-muted-foreground lg:col-span-2">
                Chưa có đủ dữ liệu PR theo năm để so sánh hai mốc đã chọn.
              </p>
            )}
          </div>
        </>
      )}
    </main>
  );
}
