export type ClubMediaCategory = "race" | "training" | "moment";

export interface ClubMediaItem {
  id: string;
  title: string;
  description: string;
  url: string;
  category: ClubMediaCategory;
  showOnBanner: boolean;
  sortOrder: number;
}

export const CLUB_MEDIA_CATEGORIES: Array<{
  value: ClubMediaCategory;
  label: string;
}> = [
  { value: "race", label: "Giải đấu" },
  { value: "training", label: "Buổi tập" },
  { value: "moment", label: "Khoảnh khắc" },
];

export function categoryLabel(category: ClubMediaCategory): string {
  return CLUB_MEDIA_CATEGORIES.find((entry) => entry.value === category)?.label ?? "Khoảnh khắc";
}

export const clubMediaFields = {
  id: "id",
  title: "title",
  description: "description",
  url: "url",
  category: "category",
  showOnBanner: "show_on_banner",
  sortOrder: "sort_order",
} as const;

export function toClubMediaItem(row: {
  id: string;
  title: string;
  description: string;
  url: string;
  category: string;
  show_on_banner: boolean;
  sort_order: number;
}): ClubMediaItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    url: row.url,
    category: (CLUB_MEDIA_CATEGORIES.some((entry) => entry.value === row.category)
      ? row.category
      : "moment") as ClubMediaCategory,
    showOnBanner: row.show_on_banner,
    sortOrder: row.sort_order,
  };
}
