import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, MapPin } from "lucide-react";
import { clubQuery } from "@/lib/club.functions";
import { pageMeta } from "@/lib/route-meta";
import { PageHeader } from "@/components/art/page-header";
import { PaceCalculatorDialog } from "@/components/art/pace-calculator-dialog";
import { requireSignedInUser } from "@/lib/route-auth";

export const Route = createFileRoute("/schedule")({
  ssr: false,
  beforeLoad: requireSignedInUser,
  head: () =>
    pageMeta("Lịch tập", "Giáo án tập luyện hàng tuần của CLB ART 4.30, 4h30 sáng mỗi ngày."),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQuery()),
  component: SchedulePage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được dữ liệu.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

function SchedulePage() {
  const { data } = useSuspenseQuery(clubQuery());
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <PageHeader kicker="Giáo án tuần" title="Lịch tập" />
      <PaceCalculatorDialog />
      <ul className="space-y-3">
        {data.schedule.map((s) => {
          const together = s.note.toLowerCase().includes("tập trung");
          return (
            <li key={s.day} className="rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold uppercase tracking-widest text-muted-foreground">
                  {s.day}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${together ? "bg-accent/15 text-accent" : "bg-secondary text-muted-foreground"}`}
                >
                  {s.note}
                </span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold">{s.activity}</h2>
              <p className="mt-1 text-sm text-foreground/90">{s.plan}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" /> {s.start} – {s.end}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" /> {s.location}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
