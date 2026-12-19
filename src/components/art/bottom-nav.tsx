import { Link } from "@tanstack/react-router";
import { Award, BarChart3, CalendarClock, Home, Newspaper, Trophy } from "lucide-react";
import type { ReactElement } from "react";

const ITEMS = [
  { to: "/", label: "Tổng quan", icon: Home },
  { to: "/grand-prix", label: "Grand Prix", icon: Trophy },
  { to: "/weekly", label: "Tuần", icon: BarChart3 },
  { to: "/hall-of-fame", label: "Vinh danh", icon: Award },
  { to: "/schedule", label: "Lịch tập", icon: CalendarClock },
  { to: "/news", label: "Bảng tin", icon: Newspaper },
] as const;

export function BottomNav(): ReactElement {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg"
    >
      <ul className="mx-auto grid max-w-6xl grid-cols-6">
        {ITEMS.map((item) => (
          <li key={item.to} className="min-w-0">
            <Link
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-[11px] text-muted-foreground transition-colors data-[status=active]:text-primary"
            >
              <item.icon className="size-5" />
              <span className="min-h-9 w-full whitespace-normal break-words text-center text-[10px] leading-3 sm:text-[11px] sm:leading-4">
                {item.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
