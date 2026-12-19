import type { ClubData, PublicAthlete, Race, ScheduleItem } from "./club-types";
import { parseClubMonthlyTrend } from "./dashboard-metrics";
import type { ClubMonthlyTrend } from "./dashboard-metrics";

/**
 * Safe preview/mock data shaped exactly like the real club dataset, used as a
 * graceful fallback whenever the Google Sheet fetch fails or returns HTML.
 * Headline numbers match the club's real season: ~23,986.1 total km
 * (Run 22,698 · Ride 1,104.1 · Swim 184), 14 completed races, 2,905 sessions,
 * next race: Can Tho Heritage Marathon 2026.
 */

interface MockAthleteSpec {
  name: string;
  gender: string;
  runYtd: number;
  rideYtd: number;
  swimYtd: number;
  runWeek: number;
  rideWeek: number;
  swimWeek: number;
  runLast: number;
  rideLast: number;
  swimLast: number;
  runWorkouts: number;
  rideWorkouts: number;
  swimWorkouts: number;
  gpRun: number;
  gpBike: number;
  gpSwim: number;
}

// run YTD sum = 22,698 · ride YTD sum = 1,104.1 · swim YTD sum = 184
const ATHLETE_SPECS: Array<MockAthleteSpec> = [
  { name: "Nguyễn Văn An", gender: "Nam", runYtd: 4200, rideYtd: 260, swimYtd: 40, runWeek: 42.5, rideWeek: 30.2, swimWeek: 1.8, runLast: 38.4, rideLast: 26.5, swimLast: 2, runWorkouts: 380, rideWorkouts: 60, swimWorkouts: 45, gpRun: 480, gpBike: 120, gpSwim: 60 },
  { name: "Trần Thị Bích", gender: "Nữ", runYtd: 3850, rideYtd: 220.5, swimYtd: 32, runWeek: 38.2, rideWeek: 0, swimWeek: 2.1, runLast: 35, rideLast: 0, swimLast: 1.5, runWorkouts: 355, rideWorkouts: 54, swimWorkouts: 40, gpRun: 430, gpBike: 95, gpSwim: 48 },
  { name: "Lê Hoàng Cường", gender: "Nam", runYtd: 3210, rideYtd: 180, swimYtd: 28, runWeek: 25.4, rideWeek: 18.6, swimWeek: 0, runLast: 30.2, rideLast: 15.4, swimLast: 0, runWorkouts: 330, rideWorkouts: 48, swimWorkouts: 36, gpRun: 390, gpBike: 80, gpSwim: 30 },
  { name: "Phạm Minh Dũng", gender: "Nam", runYtd: 2980, rideYtd: 150.6, swimYtd: 24, runWeek: 18.6, rideWeek: 12.4, swimWeek: 1.2, runLast: 22, rideLast: 18, swimLast: 0.8, runWorkouts: 310, rideWorkouts: 42, swimWorkouts: 32, gpRun: 340, gpBike: 70, gpSwim: 26 },
  { name: "Vũ Thị Hạnh", gender: "Nữ", runYtd: 2640, rideYtd: 120, swimYtd: 20, runWeek: 15.2, rideWeek: 0, swimWeek: 0, runLast: 18.4, rideLast: 0, swimLast: 0, runWorkouts: 290, rideWorkouts: 36, swimWorkouts: 28, gpRun: 300, gpBike: 40, gpSwim: 18 },
  { name: "Đặng Quốc Khánh", gender: "Nam", runYtd: 2315, rideYtd: 90, swimYtd: 16, runWeek: 12.8, rideWeek: 22.5, swimWeek: 0.6, runLast: 14.2, rideLast: 20.1, swimLast: 0, runWorkouts: 275, rideWorkouts: 30, swimWorkouts: 24, gpRun: 265, gpBike: 55, gpSwim: 14 },
  { name: "Bùi Thanh Long", gender: "Nam", runYtd: 1980, rideYtd: 50, swimYtd: 13, runWeek: 10.4, rideWeek: 8.2, swimWeek: 0, runLast: 12.6, rideLast: 6.4, swimLast: 0, runWorkouts: 250, rideWorkouts: 24, swimWorkouts: 20, gpRun: 210, gpBike: 25, gpSwim: 10 },
  { name: "Hồ Thị Mai", gender: "Nữ", runYtd: 1523, rideYtd: 33, swimYtd: 11, runWeek: 8.6, rideWeek: 0, swimWeek: 0.9, runLast: 9.8, rideLast: 0, swimLast: 0.5, runWorkouts: 220, rideWorkouts: 18, swimWorkouts: 16, gpRun: 160, gpBike: 12, gpSwim: 8 },
];

// Top up the first athlete's run sessions so the club total is exactly 2,905.
const sessionsSum = ATHLETE_SPECS.reduce(
  (total, spec) => total + spec.runWorkouts + spec.rideWorkouts + spec.swimWorkouts,
  0,
);
ATHLETE_SPECS[0]!.runWorkouts += 2_905 - sessionsSum;

const MONTHLY_RUN = [2500, 2400, 2300, 2200, 2150, 2050, 1950, 1850, 1750, 1650, 1000, 898];
const MONTHLY_RIDE = [140, 120, 110, 100, 95, 90, 85, 80, 75, 70, 72, 67.1];
const MONTHLY_SWIM = [20, 18, 17, 16, 15, 15, 14, 14, 13, 13, 12, 17];

function mockRace(
  name: string,
  date: string,
  distance: string,
  location: string,
  status: string,
): Race {
  return { name, date, endDate: date, distance, location, status, registrationUrl: "" };
}

const COMPLETED_RACES: Array<Race> = [
  ["Về đích đầu năm ART 4.30", "2026-01-11", "5K · 10K", "Công viên Thống Nhất, TP.HCM"],
  ["Spring Emoji Run 2026", "2026-01-25", "21K", "Quận 7, TP.HCM"],
  ["Hanoi Marathon Heritage 2026", "2026-02-15", "42K · 21K", "Hoàn Kiếm, Hà Nội"],
  ["Mekong Delta Run 2026", "2026-03-08", "21K · 10K", "Cần Thơ"],
  ["VTV8 Đà Nẵng Marathon 2026", "2026-03-29", "42K · 21K", "Đà Nẵng"],
  ["Bửu Phong Mountain Trail 2026", "2026-04-12", "15K trail", "Bình Phước"],
  ["HCMC Youth Run 2026", "2026-05-03", "10K · 5K", "TP.HCM"],
  ["Vịnh Nha Trang Night Run 2026", "2026-05-24", "21K", "Nha Trang"],
  ["Da Nang International Marathon 2026", "2026-06-14", "42K · 21K", "Đà Nẵng"],
  ["Highland Trail Lâm Đồng 2026", "2026-07-05", "21K trail", "Đà Lạt"],
  ["Rung River Run 2026", "2026-08-16", "10K · 5K", "Tiền Giang"],
  ["Côn Đảo Autumn Marathon 2026", "2026-09-06", "42K · 21K", "Côn Đảo"],
  ["IMC Hải Phòng 2026", "2026-09-27", "21K · 10K", "Hải Phòng"],
  ["VnExpress Huế Marathon 2026", "2026-10-18", "42K · 21K", "Huế"],
].map(([name, date, distance, location]) =>
  mockRace(name as string, `${date as string}T05:00:00+07:00`, distance as string, location as string, "Hoàn thành"),
);

const UPCOMING_RACES: Array<Race> = [
  mockRace(
    "Can Tho Heritage Marathon 2026",
    "2026-12-27T05:00:00+07:00",
    "42K · 21K · 10K",
    "Cần Thơ",
    "Mở đăng ký",
  ),
];

const MOCK_SCHEDULE: Array<ScheduleItem> = [
  { day: "Thứ 2", activity: "Chạy phục hồi", start: "05:30", end: "06:30", location: "Công viên Lê Văn Tám", plan: "Easy 6km · pace 6:30/km", note: "" },
  { day: "Thứ 3", activity: "Interval chạy", start: "05:00", end: "06:30", location: "Sân vận động Thống Nhất", plan: "8×800m · pace 4:40/km", note: "Khởi động kỹ" },
  { day: "Thứ 4", activity: "Đạp xe NHXH", start: "05:30", end: "07:30", location: "Hầm Thủ Thiêm", plan: "40km nhóm chậm", note: "" },
  { day: "Thứ 5", activity: "Tempo run", start: "05:00", end: "06:15", location: "Bến bạch Đằng", plan: "10km · pace 5:00/km", note: "" },
  { day: "Thứ 6", activity: "Bơi kỹ thuật", start: "19:00", end: "20:30", location: "Hồ bơi Văn Đới", plan: "2km drill", note: "Mang kính bơi dự phòng" },
  { day: "Thứ 7", activity: "Long run cuối tuần", start: "05:00", end: "07:30", location: "Đại lộ Võ Văn Kiệt", plan: "18–25km theo nhóm", note: "Điểm tiếp nước tại km 10" },
  { day: "Chủ Nhật", activity: "Đạpxe dài + bơi", start: "05:30", end: "09:00", location: "Vũng Tàu", plan: "60km đạp · 1km bơi biển", note: "Xe đưa đón tại clubhouse" },
];

function mockAthlete(spec: MockAthleteSpec): PublicAthlete {
  return {
    id: spec.name
      .normalize("NFD")
      .replaceAll(/[\u0300-\u036F]/gu, "")
      .replaceAll("đ", "d")
      .replaceAll(" ", "-")
      .toLowerCase(),
    name: spec.name,
    gender: spec.gender,
    gpRun: spec.gpRun,
    gpBike: spec.gpBike,
    gpSwim: spec.gpSwim,
    gpTotal: spec.gpRun + spec.gpBike + spec.gpSwim,
    run: { lastWeek: spec.runLast, thisWeek: spec.runWeek, ytd: spec.runYtd, monthly: MONTHLY_RUN },
    ride: { lastWeek: spec.rideLast, thisWeek: spec.rideWeek, ytd: spec.rideYtd, monthly: MONTHLY_RIDE },
    swim: { lastWeek: spec.swimLast, thisWeek: spec.swimWeek, ytd: spec.swimYtd, monthly: MONTHLY_SWIM },
    avatar: "",
    runDetail: { workouts: spec.runWorkouts, km: spec.runYtd, time: spec.runYtd * 6, best: "4:12", points: 0 },
    rideDetail: { workouts: spec.rideWorkouts, km: spec.rideYtd, time: spec.rideYtd * 2.5, best: "38:40", points: 0 },
    swimDetail: { workouts: spec.swimWorkouts, km: spec.swimYtd, time: spec.swimYtd * 30, best: "1:32", points: 0 },
  };
}

export function mockClubData(selectedYear: number): ClubData {
  return {
    athletes: ATHLETE_SPECS.map(mockAthlete),
    races: [...COMPLETED_RACES, ...UPCOMING_RACES],
    schedule: MOCK_SCHEDULE,
    prizes: [],
    rules: [],
    selectedYear,
    hasSeasonData: true,
    error: null,
  };
}

export function mockClubMonthlyTrend(year: number): ClubMonthlyTrend {
  const csv = [
    `2026,Run,${MONTHLY_RUN.join(",")}`,
    `2026,Ride,${MONTHLY_RIDE.join(",")}`,
    `2026,Swim,${MONTHLY_SWIM.join(",")}`,
  ].join("\n");
  return parseClubMonthlyTrend(csv, year);
}
