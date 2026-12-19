import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  CLUB_MEDIA_CATEGORIES,
  toClubMediaItem,
} from "./club-media";
import type { ClubMediaCategory, ClubMediaItem } from "./club-media";

const CATEGORY_VALUES = CLUB_MEDIA_CATEGORIES.map((entry) => entry.value) as [
  ClubMediaCategory,
  ...Array<ClubMediaCategory>,
];

export const mediaInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Cần nhập tiêu đề.").max(120),
  description: z.string().trim().max(400).default(""),
  url: z.string().trim().url("Đường dẫn ảnh không hợp lệ.").max(2_000),
  category: z.enum(CATEGORY_VALUES),
  showOnBanner: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9_999).default(0),
});

export type ClubMediaInput = z.infer<typeof mediaInputSchema>;

async function assertAdmin(userId: string): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (error !== null) {
    throw new Error("Không kiểm tra được quyền quản trị.");
  }
  if (!(data ?? []).some((row) => row.role === "admin")) {
    throw new Error("Bạn không có quyền quản trị.");
  }
}

const FALLBACK_MEDIA: Array<ClubMediaItem> = [
  {
    id: "fallback-run",
    title: "Bứt phá trên đường chạy",
    description: "Các VĐV ART 4.30 trong một giải marathon sớm sương mù",
    url: "https://images.pexels.com/photos/29840320/pexels-photo-29840320.jpeg?auto=compress&cs=tinysrgb&w=1600",
    category: "race",
    showOnBanner: true,
    sortOrder: 0,
  },
  {
    id: "fallback-ride",
    title: "Quãng đường dài cuối tuần",
    description: "Đoàn đạp xe của câu lạc bộ trên cung đường rừng",
    url: "https://images.pexels.com/photos/5807683/pexels-photo-5807683.jpeg?auto=compress&cs=tinysrgb&w=1600",
    category: "training",
    showOnBanner: true,
    sortOrder: 1,
  },
  {
    id: "fallback-swim",
    title: "Vắt mình qua sóng nước",
    description: "Khoảnh khắc bơi trong giải 3 môn phối hợp",
    url: "https://images.pexels.com/photos/32351530/pexels-photo-32351530.jpeg?auto=compress&cs=tinysrgb&w=1600",
    category: "moment",
    showOnBanner: true,
    sortOrder: 2,
  },
];

export const getClubMedia = createServerFn({ method: "GET" }).handler(
  async (): Promise<Array<ClubMediaItem>> => {
    try {
      const { data, error } = await supabaseAdmin
        .from("club_media")
        .select(
          "id, title, description, url, category, show_on_banner, sort_order",
        )
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error !== null) {
        return FALLBACK_MEDIA;
      }
      return (data ?? []).map(toClubMediaItem);
    } catch {
      // Database unreachable (e.g. preview env): show sample media instead of crashing.
      return FALLBACK_MEDIA;
    }
  },
);

export const clubMediaQuery = () =>
  queryOptions({
    queryKey: ["club-media"],
    queryFn: () => getClubMedia(),
    staleTime: 60_000,
  });

export const saveClubMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(mediaInputSchema)
  .handler(async ({ data, context }): Promise<void> => {
    await assertAdmin(context.userId);
    const payload = {
      title: data.title,
      description: data.description,
      url: data.url,
      category: data.category,
      show_on_banner: data.showOnBanner,
      sort_order: data.sortOrder,
    };
    const request = data.id === undefined
      ? supabaseAdmin.from("club_media").insert(payload)
      : supabaseAdmin.from("club_media").update(payload).eq("id", data.id);
    const { error } = await request;
    if (error !== null) {
      throw new Error("Không lưu được ảnh. Vui lòng thử lại.");
    }
  });

export const deleteClubMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.string().uuid())
  .handler(async ({ data, context }): Promise<void> => {
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin.from("club_media").delete().eq("id", data);
    if (error !== null) {
      throw new Error("Không xóa được ảnh. Vui lòng thử lại.");
    }
  });
