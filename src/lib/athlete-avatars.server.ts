import type { Athlete } from "./club-types";

export async function withSignedAthleteAvatars(
  athletes: Array<Athlete>,
): Promise<Array<Athlete>> {
  if (athletes.length === 0) {
    return athletes;
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: profiles, error } = await supabaseAdmin
    .from("profiles")
    .select("athlete_id, avatar_path")
    .in(
      "athlete_id",
      athletes.map((athlete) => athlete.id),
    );
  if (error !== null) {
    throw new Error("Không tải được thông tin ảnh đại diện thành viên.");
  }

  const signedEntries = await Promise.all(
    (profiles ?? []).map(async (profile) => {
      if (profile.athlete_id === null || profile.avatar_path === null || profile.avatar_path === "") {
        return null;
      }
      const { data, error: signedError } = await supabaseAdmin.storage
        .from("avatars")
        .createSignedUrl(profile.avatar_path, 3600);
      if (signedError !== null) {
        throw new Error("Không tạo được liên kết ảnh đại diện thành viên.");
      }
      return { athleteId: profile.athlete_id, avatar: data.signedUrl };
    }),
  );
  const avatarsByAthleteId = new Map<string, string>();
  for (const entry of signedEntries) {
    if (entry !== null) {
      avatarsByAthleteId.set(entry.athleteId, entry.avatar);
    }
  }

  return athletes.map((athlete) => ({
    ...athlete,
    avatar: avatarsByAthleteId.get(athlete.id) ?? athlete.avatar,
  }));
}

export async function withOptionalSignedAthleteAvatars(
  athletes: Array<Athlete>,
): Promise<{ athletes: Array<Athlete>; avatarError: boolean }> {
  const [result] = await Promise.allSettled([withSignedAthleteAvatars(athletes)]);
  if (result === undefined) {
    throw new Error("Không xác định được kết quả tải ảnh đại diện.");
  }
  return result.status === "fulfilled"
    ? { athletes: result.value, avatarError: false }
    : { athletes, avatarError: true };
}
