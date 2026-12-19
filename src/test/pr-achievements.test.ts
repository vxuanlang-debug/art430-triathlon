import { describe, expect, it } from "vitest";
import { parseClubPrAchievements } from "@/lib/pr-achievements";

describe("PR tab parsing", () => {
  it("parses dated athlete records and skips invalid or incomplete rows", () => {
    const records = parseClubPrAchievements(
      [
        '"BẢNG GHI NHẬN THÀNH TÍCH Ngày thi đấu","Vận động viên","Thứ hạng / Đạt bục","Cự ly","Sự kiện / Giải đấu","Ảnh thành tích","Thành tích hiện tại thời điểm xác lập PR mới","Thành tích PR mới được xác nhận (Chip Time)","Điểm cộng tích lũy","Ghi chú / PR"',
        '"01/09/2026","Minh Thu","Hoàn thành cự ly","42km","Green Marathon","https://images.example.com/green-marathon.jpg","03:20:00","03:13:49","3","Phá PR"',
        '"not-a-date","Minh Thu","Hoàn thành cự ly","21km","Race","","","01:37:12","3","Phá PR"',
        '"11/10/2026","","Top 3","7km","Run","","","","5","Top 3 chung cuộc"',
      ].join("\n"),
    );

    expect(records).toEqual([
      {
        id: "2026-09-01-minh-thu-0",
        date: "2026-09-01",
        athleteName: "Minh Thu",
        achievement: "Hoàn thành cự ly",
        distance: "42km",
        event: "Green Marathon",
        imageUrl: "https://images.example.com/green-marathon.jpg",
        previousResult: "03:20:00",
        newResult: "03:13:49",
        points: 3,
        note: "Phá PR",
      },
    ]);
  });

  it("accepts public HTTPS image links and converts shared Google Drive file links", () => {
    const records = parseClubPrAchievements(
      [
        '"Ngày thi đấu","Vận động viên","Ảnh thành tích"',
        '"01/09/2026","Minh Thu","https://drive.google.com/file/d/abc_123/view?usp=sharing"',
        '"02/09/2026","Minh Thu","http://images.example.com/private.jpg"',
      ].join("\n"),
    );

    expect(records.map((record) => record.imageUrl)).toEqual([
      "",
      "https://drive.google.com/uc?export=view&id=abc_123",
    ]);
  });

  it("reports when the PR tab no longer has the expected headers", () => {
    expect(() => parseClubPrAchievements("Tên,Thành tích\nMinh Thu,03:13:49")).toThrow(
      "Tab PR không có dòng tiêu đề cột Vận động viên.",
    );
  });
});
