import type { ReactElement } from "react";
import { clubYearOptions } from "@/lib/club-years";
import { useYearContext } from "@/components/art/year-context";

export function YearSelector({
  dataYears,
}: {
  dataYears?: Array<number>;
}): ReactElement {
  const yearContext = useYearContext();
  const years = clubYearOptions([
    ...(dataYears ?? []),
    yearContext.selectedYear,
  ]);

  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/80 px-3 py-1.5 text-sm shadow-sm backdrop-blur">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Năm
      </span>
      <select
        aria-label="Chọn năm dữ liệu"
        className="cursor-pointer bg-transparent font-display font-bold text-foreground outline-none"
        value={yearContext.selectedYear}
        onChange={(event) => {
          yearContext.setSelectedYear(Number(event.target.value));
        }}
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </label>
  );
}
