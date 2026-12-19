import { describe, expect, it } from "vitest";
import { athleteBadges } from "@/lib/athlete-badges";

describe("athlete badges", () => {
  it("awards all running performance, YTD and multisport milestones", () => {
    expect(
      athleteBadges({
        pr5k: "19:59",
        pr10k: "44:59",
        prHm: "1:44:59",
        prFm: "3:29:59",
        ytdRunKm: 2000,
        gpRun: 1,
        gpBike: 1,
        gpSwim: 1,
      }),
    ).toEqual([
      "Sub-20 5K",
      "Sub-25 5K",
      "Sub-45 10K",
      "Sub-50 10K",
      "Sub-1:45 HM",
      "Sub-2:00 HM",
      "Sub-3:30 FM",
      "Sub-4:00 FM",
      "CLB 1.000km+",
      "CLB 2.000km+",
      "Đa môn X3",
    ]);
  });

  it("awards the lower time and mileage tiers at their thresholds", () => {
    expect(
      athleteBadges({
        pr5k: "20:00",
        pr10k: "45:00",
        prHm: "1:45:00",
        prFm: "3:30:00",
        ytdRunKm: 1000,
        gpRun: 1,
        gpBike: 1,
        gpSwim: 0,
      }),
    ).toEqual([
      "Sub-25 5K",
      "Sub-50 10K",
      "Sub-2:00 HM",
      "Sub-4:00 FM",
      "CLB 1.000km+",
      "Chạy & Đạp",
    ]);
  });
});
