import { describe, expect, it } from "vitest";
import {
  activeRaces,
  daysUntilRace,
  nextRace,
  num,
  parseAthletes,
  parsePrizes,
  parseRaces,
  parseRules,
  raceIsOngoing,
} from "@/lib/sheet-parse";

describe("club rules", () => {
  it("adds a new member listed in OVERVIEW and joins other tabs by name", () => {
    const athletes = parseAthletes({
      overview:
        '"STT","Runner Name","BEST 5KM","BEST 10KM"\n"13","Thanh Thuy","25:56","00:00:00"\n',
      grandPrix:
        '"Vận động viên","Giới tính","TỔNG ĐIỂM GRAND PRIX - Running","TỔNG ĐIỂM GRAND PRIX - Bike","TỔNG ĐIỂM GRAND PRIX - Swim","TỔNG ĐIỂM GRAND PRIX"\n"Thanh Thuy","Nữ","20","9","8","37"\n',
      weekly:
        '"Vận động viên","Tuần trước Run","Tuần này Run","YTD Run"\n"Thanh thuy","34,8","32,0","396"\n',
      calendar: "",
      run: "",
      ride: "",
      swim: "",
      ranking: "",
      performance:
        '"Vận động viên","Pace Interval (100%)","Pace Tempo (90%)","Dự đoán HM, sau khi cải thiện 3%"\n"Thanh Thuy","05:10","05:50","01:59:00"\n',
    });
    expect(athletes[0]).toMatchObject({
      name: "Thanh Thuy",
      gpRun: 20,
      gpBike: 9,
      gpSwim: 8,
      gpTotal: 37,
      pr5k: "25:56",
      pr10k: "",
      run: { lastWeek: 34.8, thisWeek: 32, ytd: 396 },
      paces: { interval: "05:10", tempo: "05:50", hmPrediction: "01:59:00" },
    });
  });

  it("reads Vietnamese number format", () => {
    expect(num("1.086")).toBe(1086);
    expect(num("5,5")).toBe(5.5);
  });

  it("preserves prize quantities and empty rule columns for aligned tables", () => {
    const [prize] = parsePrizes(
      '"Mã giải (Ref)","Phân nhóm","Hạng mục giải thưởng","Đối tượng","Số lượng","Tiêu chí xét giải","Hình thức khen thưởng & Ghi chú"\n"GP-01","Grand Prix Toàn diện","Top 1","Nam & Nữ","1","Điểm tổng cao nhất","Cúp vô địch"\n',
    );
    expect(prize).toMatchObject({ ref: "GP-01", target: "Nam & Nữ", quantity: "1" });
    expect(parseRules('"Section","","Note"\n"Run","","10 điểm"\n')).toEqual([
      ["Section", "", "Note"],
      ["Run", "", "10 điểm"],
    ]);
  });

  it("picks the nearest future race from the calendar", () => {
    const races = parseRaces(
      '"Ngày thi đấu","Sự kiện / Giải đấu CLB","Cự ly","Ghi chú"\n"29/11/2026","Đồng Nai","42km",""\n"17/01/2027","HCMC 2027","42km",""\n"06/12/2026","Techcombank","42km","TP.HCM"\n',
    );
    expect(nextRace(races, new Date("2026-12-05T10:00:00+07:00"))?.name).toBe("Techcombank");
  });

  it("parses race date ranges and registration links when provided by the sheet", () => {
    const [race] = parseRaces(
      '"Ngày thi đấu","Sự kiện / Giải đấu CLB","Cự ly","Ghi chú","Ngày kết thúc","Link đăng ký/chi tiết"\n"28/03/2026","Dalat Ultra Trail 2026 (26-28/03)","5km - 160km","Đà Lạt","28/03/2026","https://example.com/register"\n',
    );
    expect(race).toMatchObject({
      date: "2026-03-26T05:00:00+07:00",
      endDate: "2026-03-28T05:00:00+07:00",
      registrationUrl: "https://example.com/register",
    });
  });

  it("shows ongoing and upcoming races but hides races that ended before today", () => {
    const races = parseRaces(
      '"Ngày thi đấu","Sự kiện / Giải đấu CLB","Cự ly","Ghi chú"\n"12/12/2026","Race ended","10km","TP.HCM"\n"12/12/2026","Race ongoing (12-13/12)","21km","Đà Lạt"\n"20/12/2026","Race upcoming","42km","Cần Thơ"\n',
    );
    const today = new Date("2026-12-13T01:00:00Z");
    const visible = activeRaces(races, today);
    expect(visible.map((race) => race.name)).toEqual(["Race ongoing (12-13/12)", "Race upcoming"]);
    const ongoingRace = visible[0];
    const upcomingRace = visible[1];
    if (ongoingRace === undefined || upcomingRace === undefined) {
      throw new Error("Expected both an ongoing and upcoming race.");
    }
    expect(raceIsOngoing(ongoingRace, today)).toBe(true);
    expect(daysUntilRace(upcomingRace, today)).toBe(7);
  });
});
