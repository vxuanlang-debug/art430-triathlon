import { createContext, useContext, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { currentClubYear } from "@/lib/club-years";

interface YearContextValue {
  selectedYear: number;
  setSelectedYear: (year: number) => void;
}

const YearContext = createContext<YearContextValue | null>(null);

export function YearProvider({ children }: { children: ReactNode }): ReactElement {
  const [selectedYear, setSelectedYear] = useState(currentClubYear);
  const value = useMemo(() => ({ selectedYear, setSelectedYear }), [selectedYear]);

  return <YearContext.Provider value={value}>{children}</YearContext.Provider>;
}

export function useYearContext(): YearContextValue {
  const context = useContext(YearContext);
  if (context === null) {
    throw new Error("YearContext must be used inside YearProvider.");
  }
  return context;
}
