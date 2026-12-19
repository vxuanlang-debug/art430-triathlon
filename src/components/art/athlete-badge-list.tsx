import { Award, Medal, Trophy } from "lucide-react";
import type { ReactElement } from "react";

const GOLD_BADGES = new Set(["CLB 1.000km+", "CLB 2.000km+", "Đa môn X3"]);

function badgeIcon(badge: string): ReactElement {
  if (badge.startsWith("Sub-")) {
    return <Medal aria-hidden="true" className="size-4 shrink-0" />;
  }
  if (GOLD_BADGES.has(badge)) {
    return <Trophy aria-hidden="true" className="size-4 shrink-0" />;
  }
  return <Award aria-hidden="true" className="size-4 shrink-0" />;
}

export function AthleteBadgeList({ badges }: { badges: Array<string> }): ReactElement {
  if (badges.length === 0) {
    return <p className="text-sm text-muted-foreground">Chưa có huy hiệu.</p>;
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {badges.map((badge) => {
        const isGold = GOLD_BADGES.has(badge);
        return (
          <li
            key={badge}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isGold
                ? "border-gold/60 bg-gold/10 text-gold"
                : "border-primary/50 bg-primary/10 text-primary"
            }`}
          >
            {badgeIcon(badge)}
            {badge}
          </li>
        );
      })}
    </ul>
  );
}
