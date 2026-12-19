import { describe, expect, it } from "vitest";
import {
  comparisonScore,
  createComparisonMetric,
  parseSwimDuration,
} from "@/lib/compare-metrics";

describe("comparison metrics", () => {
  it("uses A minus B and shows higher-is-better metrics in A's favor", () => {
    const metric = createComparisonMetric("Điểm Grand Prix X3", "Tổng điểm", 142, 100, "đ");

    expect(metric.status).toBe("ahead");
    expect(metric.difference).toBe("▲ +42 đ");
    expect(metric.firstShare).toBeCloseTo(58.68, 1);
  });

  it("treats a lower PR time as an A lead and formats the gap", () => {
    const metric = createComparisonMetric(
      "Thành tích cá nhân (PR)",
      "10K",
      42 * 60 + 15,
      44 * 60 + 30,
      "",
      true,
    );

    expect(metric.status).toBe("ahead");
    expect(metric.difference).toBe("▲ Nhanh hơn 02:15");
    expect(metric.firstShare).toBeGreaterThan(50);
  });

  it("shows a loss with a negative delta and a slower PR with a down arrow", () => {
    const volume = createComparisonMetric(
      "Khối lượng Tuần này",
      "Chạy",
      5,
      20,
      "km",
    );
    const slowerPr = createComparisonMetric(
      "Thành tích cá nhân (PR)",
      "10K",
      44 * 60 + 30,
      42 * 60,
      "",
      true,
    );

    expect(volume.status).toBe("behind");
    expect(volume.difference).toBe("▼ -15 km");
    expect(slowerPr.status).toBe("behind");
    expect(slowerPr.difference).toBe("▼ Chậm hơn 02:30");
  });

  it("marks missing data as amber-eligible and excludes it from the score", () => {
    const missing = createComparisonMetric(
      "Thành tích cá nhân (PR)",
      "5K",
      null,
      20 * 60,
      "",
      true,
    );
    const tie = createComparisonMetric("Điểm Grand Prix X3", "Bơi", 10, 10, "đ");
    const lead = createComparisonMetric("Điểm Grand Prix X3", "Đạp", 12, 8, "đ");

    expect(missing.status).toBe("missing");
    expect(missing.difference).toBe("= Chưa đủ dữ liệu");
    expect(tie.difference).toBe("= 0 đ");
    expect(comparisonScore([missing, tie, lead])).toEqual({
      firstLeads: 1,
      secondLeads: 0,
      comparable: 2,
    });
  });

  it("parses swim PR values expressed as minutes and seconds", () => {
    expect(parseSwimDuration("1,56")).toBe(116);
  });
});
