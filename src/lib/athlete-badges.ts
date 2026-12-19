import { timeToSeconds } from "./rankings";

export interface AthleteBadgeInput {
  pr5k: string;
  pr10k: string;
  prHm: string;
  prFm: string;
  ytdRunKm: number;
  gpRun: number;
  gpBike: number;
  gpSwim: number;
}

export function athleteBadges(athlete: AthleteBadgeInput): Array<string> {
  const badges: Array<string> = [];
  const prs = [
    { value: athlete.pr5k, threshold: 20 * 60, label: "Sub-20 5K" },
    { value: athlete.pr5k, threshold: 25 * 60, label: "Sub-25 5K" },
    { value: athlete.pr10k, threshold: 45 * 60, label: "Sub-45 10K" },
    { value: athlete.pr10k, threshold: 50 * 60, label: "Sub-50 10K" },
    { value: athlete.prHm, threshold: 105 * 60, label: "Sub-1:45 HM" },
    { value: athlete.prHm, threshold: 120 * 60, label: "Sub-2:00 HM" },
    { value: athlete.prFm, threshold: 3.5 * 60 * 60, label: "Sub-3:30 FM" },
    { value: athlete.prFm, threshold: 4 * 60 * 60, label: "Sub-4:00 FM" },
  ];
  for (const pr of prs) {
    const seconds = timeToSeconds(pr.value);
    if (seconds > 0 && seconds < pr.threshold) {
      badges.push(pr.label);
    }
  }
  if (athlete.ytdRunKm >= 1000) {
    badges.push("CLB 1.000km+");
  }
  if (athlete.ytdRunKm >= 2000) {
    badges.push("CLB 2.000km+");
  }
  if (athlete.gpRun > 0 && athlete.gpBike > 0 && athlete.gpSwim > 0) {
    badges.push("Đa môn X3");
  } else if (athlete.gpRun > 0 && athlete.gpBike > 0) {
    badges.push("Chạy & Đạp");
  }
  return badges;
}
