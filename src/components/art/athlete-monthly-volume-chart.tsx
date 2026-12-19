import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { YearSelector } from "@/components/art/year-selector";
import { useYearContext } from "@/components/art/year-context";
import { accountQuery } from "@/lib/account";
import { clubQuery } from "@/lib/club.functions";
import { findAthleteByIdentifier } from "@/lib/athlete-lookup";
import { aggregateAthleteMonthlyActivity } from "@/lib/monthly-activity";
import type { AthleteMonthlyActivityMonth } from "@/lib/monthly-activity";

type ActivityFilter = "all" | "run" | "ride" | "swim";
type TrendMonth = AthleteMonthlyActivityMonth & { trend: number | null };

const FILTERS: Array<{ key: ActivityFilter; label: string }> = [
  { key: "all", label: "Tất cả 3 môn" },
  { key: "run", label: "Run" },
  { key: "ride", label: "Ride" },
  { key: "swim", label: "Swim" },
];

const SERIES = [
  { key: "runKm", label: "Run", color: "#a3e635" },
  { key: "rideKm", label: "Ride", color: "#fb923c" },
  { key: "swimKm", label: "Swim", color: "#38bdf8" },
] as const;

function isActivityMonth(value: unknown): value is TrendMonth {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "monthLabel" in value &&
    typeof value.monthLabel === "string" &&
    "runKm" in value &&
    (typeof value.runKm === "number" || value.runKm === null) &&
    "rideKm" in value &&
    (typeof value.rideKm === "number" || value.rideKm === null) &&
    "swimKm" in value &&
    (typeof value.swimKm === "number" || value.swimKm === null) &&
    "totalKm" in value &&
    (typeof value.totalKm === "number" || value.totalKm === null) &&
    "sessionsCount" in value &&
    value.sessionsCount === null &&
    "totalHours" in value &&
    value.totalHours === null &&
    "trend" in value &&
    (typeof value.trend === "number" || value.trend === null)
  );
}

function formatMonthKm(value: number | null): string {
  return value === null
    ? "Chưa có dữ liệu"
    : `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;
}

function MonthlyActivityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: unknown }>;
}): ReactElement | null {
  const month = payload?.[0]?.payload;
  if (active !== true || !isActivityMonth(month)) {
    return null;
  }
  return (
    <div className="rounded-xl border border-border/80 bg-popover p-3 text-xs shadow-xl">
      <p className="mb-2 font-bold text-foreground">{month.monthLabel}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
        <dt className="text-muted-foreground">Tổng tháng</dt>
        <dd className="text-right font-semibold">{formatMonthKm(month.totalKm)}</dd>
        <dt className="text-muted-foreground">Run</dt>
        <dd className="text-right">{formatMonthKm(month.runKm)}</dd>
        <dt className="text-muted-foreground">Ride</dt>
        <dd className="text-right">{formatMonthKm(month.rideKm)}</dd>
        <dt className="text-muted-foreground">Swim</dt>
        <dd className="text-right">{formatMonthKm(month.swimKm)}</dd>
        <dt className="text-muted-foreground">Số buổi tập</dt>
        <dd className="text-right">Chưa có theo tháng</dd>
        <dt className="text-muted-foreground">Tổng giờ tập</dt>
        <dd className="text-right">Chưa có theo tháng</dd>
      </dl>
    </div>
  );
}

function monthVolume(month: AthleteMonthlyActivityMonth, filter: ActivityFilter): number | null {
  if (filter === "run") {
    return month.runKm;
  }
  if (filter === "ride") {
    return month.rideKm;
  }
  if (filter === "swim") {
    return month.swimKm;
  }
  return month.totalKm;
}

function trendline(
  months: Array<AthleteMonthlyActivityMonth>,
  filter: ActivityFilter,
): Array<number | null> {
  const points = months.flatMap((month, index) => {
    const value = monthVolume(month, filter);
    return value === null ? [] : [{ x: index + 1, y: value }];
  });
  if (points.length === 0) {
    return months.map(() => null);
  }
  const averageX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const averageY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const numerator = points.reduce(
    (sum, point) => sum + (point.x - averageX) * (point.y - averageY),
    0,
  );
  const denominator = points.reduce((sum, point) => sum + (point.x - averageX) ** 2, 0);
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = averageY - slope * averageX;
  const firstMonth = points[0]?.x ?? 1;
  const lastMonth = points[points.length - 1]?.x ?? 0;

  return months.map((_, index) =>
    index + 1 >= firstMonth && index + 1 <= lastMonth
      ? Math.max(0, intercept + slope * (index + 1))
      : null,
  );
}

function formatKm(value: number): string {
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;
}

export function AthleteMonthlyVolumeChart({ athleteId }: { athleteId: string }): ReactElement {
  const { selectedYear } = useYearContext();
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const account = useQuery(accountQuery);
  const canViewData =
    account.data !== undefined &&
    account.data !== null &&
    (account.data.isAdmin || account.data.status === "approved");
  const club = useQuery({
    ...clubQuery(selectedYear),
    enabled: canViewData,
  });
  const athlete =
    club.data === undefined ? undefined : findAthleteByIdentifier(club.data.athletes, athleteId);
  const activity = aggregateAthleteMonthlyActivity(athlete);

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-bold uppercase">Khối lượng tập luyện cá nhân</h2>
        <p className="text-xs text-muted-foreground">Tổng hợp 12 tháng · Run, Ride và Swim</p>
      </div>
      <YearSelector />
    </div>
  );

  if (account.isPending) {
    return (
      <section className="space-y-4 rounded-2xl border bg-card p-4">
        {header}
        <p role="status" className="text-sm text-muted-foreground">
          Đang xác minh quyền xem biểu đồ...
        </p>
      </section>
    );
  }
  if (account.isError) {
    return (
      <section className="space-y-4 rounded-2xl border bg-card p-4">
        {header}
        <p role="alert" className="text-sm text-destructive">
          Không xác minh được quyền xem hồ sơ VĐV.
        </p>
      </section>
    );
  }
  if (!canViewData) {
    return (
      <section className="space-y-4 rounded-2xl border bg-card p-4">
        {header}
        <p className="text-sm text-muted-foreground">
          Biểu đồ chỉ dành cho thành viên đã được duyệt.
        </p>
      </section>
    );
  }
  if (club.isPending) {
    return (
      <section className="space-y-4 rounded-2xl border bg-card p-4">
        {header}
        <p role="status" className="text-sm text-muted-foreground">
          Đang tải số liệu tháng năm {selectedYear}...
        </p>
      </section>
    );
  }
  if (club.isError || club.data.error !== null) {
    return (
      <section className="space-y-4 rounded-2xl border bg-card p-4">
        {header}
        <p role="alert" className="text-sm text-destructive">
          Không tải được dữ liệu tháng công khai của CLB.
        </p>
      </section>
    );
  }
  if (athlete === undefined) {
    return (
      <section className="space-y-4 rounded-2xl border bg-card p-4">
        {header}
        <p className="text-sm text-muted-foreground">
          Không tìm thấy dữ liệu tháng của VĐV trong mùa giải {selectedYear}.
        </p>
      </section>
    );
  }

  const trend = trendline(activity.months, filter);
  const chartData: Array<TrendMonth> = activity.months.map((month, index) => ({
    ...month,
    trend: trend[index] ?? null,
  }));
  const knownTotals = activity.months.flatMap((month) =>
    month.totalKm === null ? [] : [month.totalKm],
  );
  const totalKm = knownTotals.reduce((sum, value) => sum + value, 0);
  const averageKm = knownTotals.length === 0 ? null : totalKm / knownTotals.length;
  const peakMonth = activity.months.reduce<AthleteMonthlyActivityMonth | null>(
    (peak, month) =>
      month.totalKm !== null && (peak === null || peak.totalKm === null || month.totalKm > peak.totalKm)
        ? month
        : peak,
    null,
  );
  const hasIncompleteTotals = activity.months.some(
    (month) =>
      month.totalKm !== null &&
      (month.runKm === null || month.rideKm === null || month.swimKm === null),
  );

  return (
    <section className="space-y-4 rounded-2xl border border-primary/20 bg-card p-4 shadow-[0_0_24px_rgba(163,230,53,0.06)]">
      {header}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc biểu đồ theo môn">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => {
              setFilter(item.key);
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === item.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="h-64 min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="monthLabel"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <YAxis
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={46}
              tickFormatter={(value: number) => value.toLocaleString("vi-VN")}
            />
            <Tooltip
              content={<MonthlyActivityTooltip />}
              cursor={{ fill: "rgba(255,255,255,0.05)" }}
            />
            {filter === "all" ? (
              <>
                <Bar
                  dataKey="runKm"
                  name="Run"
                  stackId="volume"
                  fill="#a3e635"
                  barSize={20}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="rideKm"
                  name="Ride"
                  stackId="volume"
                  fill="#fb923c"
                  barSize={20}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="swimKm"
                  name="Swim"
                  stackId="volume"
                  fill="#38bdf8"
                  barSize={20}
                  radius={[4, 4, 0, 0]}
                />
              </>
            ) : (
              <Bar
                dataKey={filter === "run" ? "runKm" : filter === "ride" ? "rideKm" : "swimKm"}
                name={filter === "run" ? "Run" : filter === "ride" ? "Ride" : "Swim"}
                fill={filter === "run" ? "#a3e635" : filter === "ride" ? "#fb923c" : "#38bdf8"}
                barSize={20}
                radius={[4, 4, 0, 0]}
              />
            )}
            <Line
              dataKey="trend"
              name="Đường xu hướng (Trend)"
              type="linear"
              stroke="#facc15"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
        {(filter === "all" ? SERIES : SERIES.filter((series) => series.key === `${filter}Km`)).map(
          (series) => (
            <span key={series.key} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ backgroundColor: series.color }} />
              {series.label}
            </span>
          ),
        )}
        <span className="inline-flex items-center gap-1.5 text-gold">
          <span className="w-4 border-t-2 border-dashed border-gold" />
          Đường xu hướng (Trend)
        </span>
      </div>
      {!activity.hasMonthlyData ? (
        <p className="text-xs text-muted-foreground">
          Các tab công khai chưa có số km theo tháng cho VĐV này; không phân bổ ước tính từ YTD.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Nguồn là các cột tháng công khai của CLB.
          {hasIncompleteTotals
            ? " Tổng tháng chỉ cộng các môn đã có số liệu."
            : ""}
          {" "}Số buổi và giờ tập chưa có dữ liệu phân theo tháng.
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-xl bg-secondary/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Tháng cao điểm nhất
          </p>
          <p className="mt-1 font-display font-bold">
            {peakMonth === null || peakMonth.totalKm === null
              ? "—"
              : `${peakMonth.monthLabel} · ${formatKm(peakMonth.totalKm)}`}
          </p>
        </div>
        <div className="rounded-xl bg-secondary/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Trung bình km/tháng có dữ liệu
          </p>
          <p className="mt-1 font-display font-bold">
            {averageKm === null ? "—" : formatKm(averageKm)}
          </p>
        </div>
        <div className="rounded-xl bg-secondary/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Tổng số buổi tập trong năm
          </p>
          <p className="mt-1 font-display font-bold">
            {activity.yearSessionsCount.toLocaleString("vi-VN")}
          </p>
        </div>
      </div>
    </section>
  );
}
