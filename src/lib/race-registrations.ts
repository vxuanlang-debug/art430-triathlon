import type { Race } from "./club-types";
import { slugify } from "./sheet-parse";

export interface RaceRegistration {
  raceId: string;
  userId: string;
  athleteName: string;
  avatarUrl: string;
  distance: string;
  targetTime: string;
  registeredAt: string;
}

export const RACE_REGISTRATIONS_STORAGE_KEY = "art430_race_registrations";

export function getRaceId(race: Race): string {
  return `${slugify(race.name)}-${race.date.slice(0, 10)}`;
}

export function getRaceDistances(value: string): Array<string> {
  const found =
    value.match(/\b(?:ultra|triathlon|\d+(?:[.,]\d+)?\s*(?:km|k)\b|\d+(?:[.,]\d+)?\b)/giu) ?? [];
  const distances = [...new Set(found.map((distance) => distance.trim().replaceAll(/\s+/gu, "")))];
  return distances.length > 0 ? distances : ["Không yêu cầu cự ly"];
}

export function isRaceRegistration(value: unknown): value is RaceRegistration {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "raceId" in value &&
    typeof value.raceId === "string" &&
    "userId" in value &&
    typeof value.userId === "string" &&
    "athleteName" in value &&
    typeof value.athleteName === "string" &&
    "avatarUrl" in value &&
    typeof value.avatarUrl === "string" &&
    "distance" in value &&
    typeof value.distance === "string" &&
    "targetTime" in value &&
    typeof value.targetTime === "string" &&
    "registeredAt" in value &&
    typeof value.registeredAt === "string"
  );
}

export function mergeRaceRegistrations(
  local: Array<RaceRegistration>,
  remote: Array<RaceRegistration>,
): Array<RaceRegistration> {
  const merged = new Map<string, RaceRegistration>();
  for (const registration of remote) {
    merged.set(`${registration.raceId}:${registration.userId}`, registration);
  }
  for (const registration of local) {
    const key = `${registration.raceId}:${registration.userId}`;
    const current = merged.get(key);
    const currentTime = Date.parse(current?.registeredAt ?? "");
    const localTime = Date.parse(registration.registeredAt);
    if (
      current === undefined ||
      !Number.isFinite(currentTime) ||
      (Number.isFinite(localTime) && localTime >= currentTime)
    ) {
      merged.set(key, registration);
    }
  }
  return [...merged.values()];
}

export function pendingRaceRegistrations(
  local: Array<RaceRegistration>,
  remote: Array<RaceRegistration>,
  userId: string,
): Array<RaceRegistration> {
  const remoteByKey = new Map(
    remote.map((registration) => [
      `${registration.raceId}:${registration.userId}`,
      registration,
    ]),
  );
  return local.filter((registration) => {
    if (registration.userId !== userId) {
      return false;
    }
    const remoteRegistration = remoteByKey.get(`${registration.raceId}:${registration.userId}`);
    if (remoteRegistration === undefined) {
      return true;
    }
    const localTime = Date.parse(registration.registeredAt);
    const remoteTime = Date.parse(remoteRegistration.registeredAt);
    return (
      !Number.isFinite(remoteTime) ||
      (Number.isFinite(localTime) && localTime >= remoteTime)
    );
  });
}
