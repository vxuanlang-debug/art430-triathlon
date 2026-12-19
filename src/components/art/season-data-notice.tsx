import type { ReactElement } from "react";

export function SeasonDataNotice({
  year,
  hasData,
}: {
  year: number;
  hasData: boolean;
}): ReactElement | null {
  if (hasData) {
    return null;
  }
  return (
    <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-sm font-medium text-amber-300">
      Mùa giải {year} — Chưa có dữ liệu thi đấu
    </p>
  );
}
