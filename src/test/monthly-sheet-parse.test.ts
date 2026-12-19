import { describe, expect, it } from "vitest";
import { createAthleteProfileData } from "@/lib/athlete-profile-data";
import { rankAthletes, type RankingKey } from "@/lib/rankings";
import { parseAthletes, recordsForYear } from "@/lib/sheet-parse";
import type { SheetTabs } from "@/lib/sheet-parse";
import { aggregateAthleteMonthlyActivity } from "@/lib/monthly-activity";

const tabs: SheetTabs = {
  overview: "runner name\nTester",
  grandPrix: "vận động viên,giới tính,tổng điểm grand prix\nTester,Nam,10",
  weekly:
    "vận động viên,ytd run,T1 Run,T2 Run\nTester,1200,100,200",
  calendar: "",
  run: "vận động viên,T1,T2\nTester,20,30",
  ride: "vận động viên,T1,T2\nTester,40,50",
  swim: "vận động viên,T1,T2\nTester,1,2",
  ranking: "vận động viên,avatar\nTester,",
  performance: "vận động viên\nTester",
};

describe("monthly workout source parsing", () => {
  it("reads sport-specific month columns from weekly and activity sheets", () => {
    const [athlete] = parseAthletes(tabs);

    expect(athlete?.run.monthly?.slice(0, 3)).toEqual([100, 200, null]);
    expect(athlete?.ride.monthly?.slice(0, 3)).toEqual([40, 50, null]);
    expect(athlete?.swim.monthly?.slice(0, 3)).toEqual([1, 2, null]);
  });

  it("derives the overall Grand Prix score from sport points when the total cell is zero", () => {
    const tabsWithMissingGrandTotal: SheetTabs = {
      ...tabs,
      grandPrix:
        "vận động viên,giới tính,tổng điểm grand prix - running,tổng điểm grand prix - bike,tổng điểm grand prix - swim,tổng điểm grand prix\nTester,Nam,40,30,14,0",
    };

    expect(parseAthletes(tabsWithMissingGrandTotal)[0]?.gpTotal).toBe(84);
  });

  it("maps PR values from the actual OVERVIEW headers for the selected year", () => {
    const overview =
      "THỐNG KÊ THÀNH TÍCH\n\n,Runner Name,BEST 5KM,BEST 10KM,BEST HALF MARATHON (21KM),BEST FULL MARATHON (42KM),G,H,I,J,K,BEST BƠI (100M),BEST ĐẠP (1KM),Năm\n,Tester,20:14,42:02,01:33:07,03:30:24,,,,,,01:45,\"32,5\",2026";
    const [athlete] = parseAthletes({ ...tabs, overview }, 2026);

    if (athlete === undefined) {
      throw new Error("Expected the selected-year athlete row to parse");
    }

    const rankingKeys: Array<RankingKey> = [
      "pr5k",
      "pr10k",
      "prHm",
      "prFm",
      "bestSwim100",
      "bestRide1k",
    ];
    const rankings = rankingKeys.map((key) => ({
      key,
      entries: rankAthletes([athlete], key),
    }));
    const profile = createAthleteProfileData(athlete, 1, "Grand Prix X3", rankings);
    const directProfile = createAthleteProfileData(athlete, 1, "Grand Prix X3");

    expect(athlete).toMatchObject({
      pr5k: "20:14",
      pr10k: "42:02",
      prHm: "01:33:07",
      prFm: "03:30:24",
      bestSwim100: "01:45",
      bestRide1k: "32,5",
    });
    expect(profile).toMatchObject({
      pr5k: "20:14",
      pr10k: "42:02",
      prHm: "01:33:07",
      prFm: "03:30:24",
      bestSwim100: "01:45",
      bestRide1k: "32,5",
    });
    expect(directProfile).toMatchObject({
      pr5k: "20:14",
      pr10k: "42:02",
      prHm: "01:33:07",
      prFm: "03:30:24",
      bestSwim100: "01:45",
      bestRide1k: "32,5",
    });
  });

  it("uses the athlete-and-year monthly volume rows for the personal chart", () => {
    const monthlyVolume = [
      "BẢNG THEO DÕI KHỐI LƯỢNG TẬP LUYỆN CÁ NHÂN",
      ",,Vận động viên,Môn tập",
      ",2026,Tester,Run,1,2,3,4,5,6,7,8,9,10,11,12,78",
      ",2026,Tester,Ride,0,0,0,0,0,0,0,0,0,0,0,0",
      ',2026,Tester,Swim,0,0,0,0,0,0,0,0,0,0,0,"0,5"',
      ",2026,Tester,Tổng 3 môn,1,2,3,4,5,6,7,8,9,10,11,12,78",
      ",2027,Tester,Run,99,99,99,99,99,99,99,99,99,99,99,99,1188",
    ].join("\n");

    const [season2026] = parseAthletes({ ...tabs, monthlyVolume }, 2026);
    const [season2028] = parseAthletes({ ...tabs, monthlyVolume }, 2028);

    expect(season2026?.run.monthly).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(season2026?.ride.monthly).toEqual(Array.from({ length: 12 }, () => 0));
    expect(season2026?.swim.monthly?.[11]).toBe(0.5);
    expect(season2028?.run.monthly).toEqual(Array.from({ length: 12 }, () => 0));
    expect(season2028?.ride.monthly).toEqual(Array.from({ length: 12 }, () => 0));
    expect(season2028?.swim.monthly).toEqual(Array.from({ length: 12 }, () => 0));
  });
});

describe("year-scoped sheet parsing", () => {
  const annualTabs: SheetTabs = {
    overview:
      '"Runner Name","Năm","BEST 5KM"\n"Tester",2026,"20:00"\n"Tester",2027,"19:30"\n"Tester",,"00:00:00"\n"Tester",0,"00:00:00"\n',
    grandPrix:
      '"Vận động viên","Năm","Giới tính","Tổng điểm Grand Prix - Running","Tổng điểm Grand Prix - Bike","Tổng điểm Grand Prix - Swim","Tổng điểm Grand Prix"\n"Tester",2026,"Nam",100,20,10,130\n"Tester",2027,"Nam",150,30,20,200\n"Tester",, "Nam",999,999,999,999\n',
    weekly:
      '"Vận động viên","Năm","Tuần này run","YTD run","YTD ride","YTD swim"\n"Tester",2026,12,500,200,30\n"Tester",2027,14,700,250,40\n"Tester",,999,9999,9999,9999\n',
    calendar: "",
    run: '"Vận động viên","Năm","T1","T2"\n"Tester",2026,40,50\n"Tester",2027,70,80\n"Tester",,900,900\n',
    ride: "",
    swim: "",
    ranking: "",
    performance: "",
  };

  it("uses only exact matching years, skips blank/zero years, and keeps one roster row", () => {
    const season2026 = parseAthletes(annualTabs, 2026);
    const season2027 = parseAthletes(annualTabs, 2027);

    expect(season2026).toHaveLength(1);
    expect(season2026[0]).toMatchObject({
      pr5k: "20:00",
      gpTotal: 130,
      run: { thisWeek: 12, ytd: 500 },
    });
    expect(season2026[0]?.run.monthly?.slice(0, 2)).toEqual([40, 50]);
    expect(season2027).toHaveLength(1);
    expect(season2027[0]).toMatchObject({
      pr5k: "19:30",
      gpTotal: 200,
      run: { thisWeek: 14, ytd: 700 },
    });
    expect(season2027[0]?.run.monthly?.slice(0, 2)).toEqual([70, 80]);

    const season2030 = parseAthletes(annualTabs, 2030);
    expect(season2030).toHaveLength(1);
    expect(season2030[0]).toMatchObject({
      pr5k: "",
      gpTotal: 0,
      run: { thisWeek: 0, ytd: 0 },
      ride: { ytd: 0 },
      swim: { ytd: 0 },
    });
  });

  it("does not reuse values from the source year when a tab has no year column", () => {
    expect(recordsForYear("Name,km\nTester,12", 2026)).toHaveLength(1);
    expect(recordsForYear("Name,km\nTester,12", 2027)).toEqual([]);
    expect(recordsForYear("Name,  NĂM  \nTester,2028", 2028)).toHaveLength(1);
  });

  it("uses year-filtered overview YTD when the weekly tab has no year column", () => {
    const tabsWithoutAnnualWeekly: SheetTabs = {
      ...annualTabs,
      overview:
        '"Runner Name","Năm","Tổng km chạy thực tế","Tổng km đạp","Tổng km bơi"\n"Tester",2027,700,250,40\n',
      weekly:
        '"Vận động viên","YTD run","YTD ride","YTD swim"\n"Tester",9999,9999,9999\n',
    };

    const [athlete] = parseAthletes(tabsWithoutAnnualWeekly, 2027);

    expect(athlete?.run.ytd).toBe(700);
    expect(athlete?.ride.ytd).toBe(250);
    expect(athlete?.swim.ytd).toBe(40);
  });
});

describe("individual monthly activity from public athlete summaries", () => {
  it("uses available monthly distance values without inventing session or time breakdowns", () => {
    const source = {
      run: {
        lastWeek: 0,
        thisWeek: 0,
        ytd: 10,
        monthly: [10, ...Array.from({ length: 11 }, () => null)],
      },
      ride: {
        lastWeek: 0,
        thisWeek: 0,
        ytd: 5,
        monthly: [5, ...Array.from({ length: 11 }, () => null)],
      },
      swim: {
        lastWeek: 0,
        thisWeek: 0,
        ytd: 1,
        monthly: [1, ...Array.from({ length: 11 }, () => null)],
      },
      runDetail: { workouts: 2, km: 10, time: 0, best: "", points: 0 },
      rideDetail: { workouts: 1, km: 5, time: 0, best: "", points: 0 },
      swimDetail: { workouts: 1, km: 1, time: 0, best: "", points: 0 },
    };
    const activity = aggregateAthleteMonthlyActivity(source);

    expect(activity.months).toHaveLength(12);
    expect(activity.months[0]).toMatchObject({
      monthLabel: "T1",
      runKm: 10,
      rideKm: 5,
      swimKm: 1,
      totalKm: 16,
      sessionsCount: null,
      totalHours: null,
    });
    expect(activity.months[1]).toMatchObject({
      monthLabel: "T2",
      runKm: null,
      rideKm: null,
      swimKm: null,
      totalKm: null,
    });
    expect(activity.yearSessionsCount).toBe(4);
    expect(activity.hasMonthlyData).toBe(true);
  });
});
