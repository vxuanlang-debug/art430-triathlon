import type { Athlete } from "./club-types";

export type ComparisonCategory =
  | "Số bài tập"
  | "Điểm Grand Prix X3"
  | "Khối lượng Tuần này"
  | "Lũy kế Năm (YTD)"
  | "Thành tích cá nhân (PR)";

export type ComparisonStatus = "ahead" | "behind" | "tie" | "missing";

export interface ComparisonMetric {
  category: ComparisonCategory;
  label: string;
  first: string;
  second: string;
  difference: string;
  firstValue: number | null;
  secondValue: number | null;
  firstShare: number | null;
  status: ComparisonStatus;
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

export function parseDuration(value: string): number | null {
  const parts = value.trim().split(":").map(Number);
  if (
    value.trim() === "" ||
    (parts.length !== 2 && parts.length !== 3) ||
    parts.some((part) => !Number.isFinite(part))
  ) {
    return null;
  }
  const seconds = parts.reduce((total, part) => total * 60 + part, 0);
  return seconds > 0 ? seconds : null;
}

export function parseSwimDuration(value: string): number | null {
  const parts = value.trim().split(/[,.]/u);
  if (parts.length !== 2) {
    return parseDuration(value);
  }
  const [minuteText = "", secondText = ""] = parts;
  const minutes = Number(minuteText);
  const seconds = Number(secondText.padEnd(2, "0"));
  if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) {
    return null;
  }
  const total = minutes * 60 + seconds;
  return total > 0 ? total : null;
}

function parseSpeed(value: string): number | null {
  const speed = Number(value.replace(",", "."));
  return Number.isFinite(speed) && speed > 0 ? speed : null;
}

function formatNumber(value: number): string {
  return value.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
}

export function createComparisonMetric(
  category: ComparisonCategory,
  label: string,
  firstValue: number | null,
  secondValue: number | null,
  unit: string,
  isTime = false,
): ComparisonMetric {
  const format = (value: number | null): string => {
    if (value === null) {
      return isTime ? "--:--" : "—";
    }
    const formatted = isTime ? formatDuration(value) : formatNumber(value);
    return unit === "" ? formatted : `${formatted} ${unit}`;
  };
  if (firstValue === null || secondValue === null) {
    return {
      category,
      label,
      first: format(firstValue),
      second: format(secondValue),
      difference: "= Chưa đủ dữ liệu",
      firstValue,
      secondValue,
      firstShare: null,
      status: "missing",
    };
  }

  const rawDelta = firstValue - secondValue;
  const status =
    rawDelta === 0
      ? "tie"
      : (isTime ? rawDelta < 0 : rawDelta > 0)
        ? "ahead"
        : "behind";
  const delta = Math.abs(rawDelta);
  const deltaText = isTime
    ? formatDuration(delta)
    : `${formatNumber(delta)}${unit === "" ? "" : ` ${unit}`}`;
  const difference =
    status === "tie"
      ? `= ${isTime ? "Ngang nhau" : `0${unit === "" ? "" : ` ${unit}`}`}`
      : isTime
        ? `${status === "ahead" ? "▲ Nhanh hơn" : "▼ Chậm hơn"} ${deltaText}`
        : `${status === "ahead" ? "▲ +" : "▼ -"}${deltaText}`;
  const comparableFirst = isTime ? 1 / firstValue : firstValue;
  const comparableSecond = isTime ? 1 / secondValue : secondValue;
  const combined = comparableFirst + comparableSecond;
  const firstShare =
    combined === 0 ? 50 : (comparableFirst / combined) * 100;

  return {
    category,
    label,
    first: format(firstValue),
    second: format(secondValue),
    difference,
    firstValue,
    secondValue,
    firstShare,
    status,
  };
}

function totalWeek(athlete: Athlete): number {
  return athlete.run.thisWeek + athlete.ride.thisWeek + athlete.swim.thisWeek;
}

function totalYtd(athlete: Athlete): number {
  return athlete.run.ytd + athlete.ride.ytd + athlete.swim.ytd;
}

export function athleteComparisonMetrics(
  first: Athlete,
  second: Athlete,
): Array<ComparisonMetric> {
  const gp: ComparisonCategory = "Điểm Grand Prix X3";
  const weekly: ComparisonCategory = "Khối lượng Tuần này";
  const ytd: ComparisonCategory = "Lũy kế Năm (YTD)";
  const personal: ComparisonCategory = "Thành tích cá nhân (PR)";

  return [
    createComparisonMetric(gp, "Tổng điểm", first.gpTotal, second.gpTotal, "đ"),
    createComparisonMetric(gp, "Chạy", first.gpRun, second.gpRun, "đ"),
    createComparisonMetric(gp, "Đạp", first.gpBike, second.gpBike, "đ"),
    createComparisonMetric(gp, "Bơi", first.gpSwim, second.gpSwim, "đ"),
    createComparisonMetric(weekly, "Tổng", totalWeek(first), totalWeek(second), "km"),
    createComparisonMetric(weekly, "Chạy", first.run.thisWeek, second.run.thisWeek, "km"),
    createComparisonMetric(weekly, "Đạp", first.ride.thisWeek, second.ride.thisWeek, "km"),
    createComparisonMetric(weekly, "Bơi", first.swim.thisWeek, second.swim.thisWeek, "km"),
    createComparisonMetric(ytd, "Tổng", totalYtd(first), totalYtd(second), "km"),
    createComparisonMetric(ytd, "Chạy", first.run.ytd, second.run.ytd, "km"),
    createComparisonMetric(ytd, "Đạp", first.ride.ytd, second.ride.ytd, "km"),
    createComparisonMetric(ytd, "Bơi", first.swim.ytd, second.swim.ytd, "km"),
    createComparisonMetric(personal, "5K", parseDuration(first.pr5k), parseDuration(second.pr5k), "", true),
    createComparisonMetric(personal, "10K", parseDuration(first.pr10k), parseDuration(second.pr10k), "", true),
    createComparisonMetric(personal, "21.1K", parseDuration(first.prHm), parseDuration(second.prHm), "", true),
    createComparisonMetric(personal, "42.2K", parseDuration(first.prFm), parseDuration(second.prFm), "", true),
    createComparisonMetric(
      personal,
      "Bơi 100 m",
      parseSwimDuration(first.bestSwim100),
      parseSwimDuration(second.bestSwim100),
      "",
      true,
    ),
    createComparisonMetric(
      personal,
      "Tốc độ đạp 1 km",
      parseSpeed(first.bestRide1k),
      parseSpeed(second.bestRide1k),
      "km/h",
    ),
  ];
}

export function selfYearSnapshotComparisonMetrics(
  first: Athlete,
  second: Athlete,
): Array<ComparisonMetric> {
  const metrics = athleteComparisonMetrics(first, second).filter(
    (metric) =>
      metric.category !== "Khối lượng Tuần này" &&
      (metric.category !== "Thành tích cá nhân (PR)" ||
        ["5K", "10K", "21.1K", "42.2K"].includes(metric.label)),
  );
  const totalWorkouts = (athlete: Athlete): number =>
    athlete.runDetail.workouts + athlete.rideDetail.workouts + athlete.swimDetail.workouts;
  const workoutMetrics = [
    createComparisonMetric("Số bài tập", "Tổng", totalWorkouts(first), totalWorkouts(second), "bài"),
    createComparisonMetric(
      "Số bài tập",
      "Chạy",
      first.runDetail.workouts,
      second.runDetail.workouts,
      "bài",
    ),
    createComparisonMetric(
      "Số bài tập",
      "Đạp",
      first.rideDetail.workouts,
      second.rideDetail.workouts,
      "bài",
    ),
    createComparisonMetric(
      "Số bài tập",
      "Bơi",
      first.swimDetail.workouts,
      second.swimDetail.workouts,
      "bài",
    ),
  ];
  return [...metrics, ...workoutMetrics].map((metric) => {
    let status = metric.status;
    let difference = metric.difference;
    if (metric.status === "ahead") {
      status = "behind";
    } else if (metric.status === "behind") {
      status = "ahead";
    }

    if (metric.status === "ahead" || metric.status === "behind") {
      const { firstValue, secondValue } = metric;
      if (firstValue !== null && secondValue !== null) {
        const magnitude = Math.abs(firstValue - secondValue);
        const isTime = metric.category === "Thành tích cá nhân (PR)";
        const unit =
          metric.category === "Điểm Grand Prix X3"
            ? "đ"
            : metric.category === "Số bài tập"
              ? "bài"
              : "km";
        const valueText = isTime
          ? formatDuration(magnitude)
          : `${formatNumber(magnitude)} ${unit}`;
        difference =
          metric.status === "ahead"
            ? `▼ Thấp hơn · ${valueText}`
            : `▲ Tiến bộ hơn · ${valueText}`;
      }
    } else if (metric.status === "tie") {
      difference = "= Giữ nguyên";
    } else {
      difference = "= Chưa đủ dữ liệu";
    }

    return { ...metric, status, difference };
  });
}

export function comparisonScore(metrics: Array<ComparisonMetric>): {
  firstLeads: number;
  secondLeads: number;
  comparable: number;
} {
  return metrics.reduce(
    (score, item) => {
      if (item.status === "missing") {
        return score;
      }
      if (item.status === "ahead") {
        score.firstLeads += 1;
      } else if (item.status === "behind") {
        score.secondLeads += 1;
      }
      score.comparable += 1;
      return score;
    },
    { firstLeads: 0, secondLeads: 0, comparable: 0 },
  );
}
