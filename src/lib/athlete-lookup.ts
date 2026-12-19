import { slugify } from "./sheet-parse";

export function findAthleteByIdentifier<T extends { id: string; name: string }>(
  athletes: Array<T>,
  identifier: string,
): T | undefined {
  const value = identifier.trim();
  if (value === "") {
    return undefined;
  }
  const normalized = slugify(value);
  return athletes.find(
    (athlete) =>
      athlete.id === value ||
      slugify(athlete.id) === normalized ||
      slugify(athlete.name) === normalized,
  );
}
