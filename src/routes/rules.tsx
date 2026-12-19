import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Activity,
  Award,
  Bike,
  Flame,
  Gift,
  Medal,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Waves,
} from "lucide-react";
import type { ReactElement } from "react";
import { clubQuery } from "@/lib/club.functions";
import { pageMeta } from "@/lib/route-meta";
import type { Prize } from "@/lib/club-types";
import { PageHeader } from "@/components/art/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireSignedInUser } from "@/lib/route-auth";

export const Route = createFileRoute("/rules")({
  ssr: false,
  beforeLoad: requireSignedInUser,
  head: () =>
    pageMeta(
      "Cơ cấu & Giải thưởng",
      "Quy chế tính điểm Grand Prix 2026 và cơ cấu giải thưởng CLB ART 4.30.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQuery()),
  component: RulesPage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được dữ liệu.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

function cell(row: Array<string>, index: number): string {
  return row[index] ?? "";
}

function findRowIndex(rows: Array<Array<string>>, term: string): number {
  const search = term.toLocaleLowerCase("vi-VN");
  return rows.findIndex((row) =>
    row.some((value) => value.toLocaleLowerCase("vi-VN").includes(search)),
  );
}

function prizeIcon(group: string): ReactElement {
  const normalized = group.toLocaleLowerCase("vi-VN");
  if (normalized.includes("chạy")) {
    return <Activity className="size-5 text-run" />;
  }
  if (normalized.includes("đạp")) {
    return <Bike className="size-5 text-ride" />;
  }
  if (normalized.includes("bơi")) {
    return <Waves className="size-5 text-swim" />;
  }
  if (normalized.includes("tích lũy")) {
    return <Flame className="size-5 text-accent" />;
  }
  if (normalized.includes("tiến bộ")) {
    return <TrendingUp className="size-5 text-primary" />;
  }
  return <Award className="size-5 text-gold" />;
}

function podiumRank(prize: Prize): number | null {
  const match = /^top\s+([123])\b/iu.exec(prize.title.trim());
  return match === null ? null : Number(match[1]);
}

function PrizeCard({ prize, podium = false }: { prize: Prize; podium?: boolean }): ReactElement {
  const rank = podiumRank(prize);
  const cardStyle =
    podium && rank === 1
      ? "border-gold/60 bg-gradient-to-br from-gold/10 via-card to-card shadow-lg shadow-gold/10"
      : podium && rank === 2
        ? "border-slate-300/50 bg-gradient-to-br from-slate-300/10 via-card to-card"
        : podium && rank === 3
          ? "border-amber-700/60 bg-gradient-to-br from-amber-700/10 via-card to-card"
          : "border-border bg-card hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5";
  const rankColor =
    rank === 1
      ? "border-gold/40 bg-gold/10 text-gold"
      : rank === 2
        ? "border-slate-300/40 bg-slate-300/10 text-slate-300"
        : rank === 3
          ? "border-amber-700/40 bg-amber-700/10 text-amber-600"
          : "border-primary/20 bg-primary/5 text-primary";

  return (
    <article
      className={`flex h-full flex-col rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 ${cardStyle}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {podium ? (
            rank === 1 ? (
              <Trophy className="size-6 shrink-0 text-gold" />
            ) : (
              <Medal
                className={`size-6 shrink-0 ${rank === 2 ? "text-slate-300" : "text-amber-600"}`}
              />
            )
          ) : (
            prizeIcon(prize.group)
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {prize.ref}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">{prize.group}</p>
          </div>
        </div>
        {rank !== null && (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${rankColor}`}
          >
            Top {rank}
          </span>
        )}
      </div>

      <h3 className="mt-3 font-display text-lg font-bold leading-tight">{prize.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{prize.criteria}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {prize.target !== "" && (
          <span className="rounded-full border bg-background/70 px-2.5 py-1 text-[10px] font-medium">
            {prize.target}
          </span>
        )}
        {prize.quantity !== "" && (
          <span className="rounded-full border bg-background/70 px-2.5 py-1 text-[10px] font-medium">
            Số lượng: {prize.quantity}
          </span>
        )}
      </div>

      {(prize.reward !== "" || prize.budget !== "") && (
        <div className="mt-3 space-y-1 border-t border-border/70 pt-3">
          {prize.reward !== "" && (
            <p className="flex items-start gap-1.5 text-xs font-medium text-primary">
              <Gift className="mt-0.5 size-3.5 shrink-0" />
              <span>{prize.reward}</span>
            </p>
          )}
          {prize.budget !== "" && (
            <p className="text-xs font-semibold text-gold">Kinh phí: {prize.budget}</p>
          )}
        </div>
      )}
    </article>
  );
}

function SportTable({
  title,
  rows,
  headers,
  start,
  noteHeader,
}: {
  title: string;
  rows: Array<Array<string>>;
  headers: Array<string>;
  start: number;
  noteHeader: string;
}): ReactElement {
  const tableHeaders = [0, 1, 2, 3].map((offset) => cell(headers, start + offset));
  const bodyRows = rows.filter((row) => tableHeaders.some((_, offset) => cell(row, start + offset) !== ""));
  return (
    <div className="space-y-3">
      <h3 className="font-display text-lg font-bold uppercase">{title}</h3>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead className="bg-secondary/80">
            <tr>
              {[...tableHeaders, noteHeader || "Ghi chú"].map((header, index) => (
                <th
                  key={`${index}-${header}`}
                  scope="col"
                  className="border-b px-3 py-2.5 font-semibold text-foreground"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyRows.map((row, rowIndex) => (
              <tr
                key={`${rowIndex}-${cell(row, start)}`}
                className="border-b last:border-b-0 hover:bg-secondary/40"
              >
                {[0, 1, 2, 3].map((offset) => (
                  <td key={offset} className="px-3 py-2.5 align-top leading-relaxed">
                    {cell(row, start + offset)}
                  </td>
                ))}
                <td className="px-3 py-2.5 align-top leading-relaxed text-muted-foreground">
                  {cell(row, 14)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DataTable({
  headers,
  rows,
  start,
  count,
  rankTable = false,
}: {
  headers: Array<string>;
  rows: Array<Array<string>>;
  start: number;
  count: number;
  rankTable?: boolean;
}): ReactElement {
  const tableHeaders = Array.from({ length: count }, (_, index) => cell(headers, start + index));
  const bodyRows = rows.filter((row) =>
    tableHeaders.some((_, index) => cell(row, start + index) !== ""),
  );
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[680px] border-collapse text-left text-xs">
        <thead className="bg-secondary/80">
          <tr>
            {tableHeaders.map((header, index) => (
              <th
                key={`${index}-${header}`}
                scope="col"
                className="border-b px-3 py-2.5 font-semibold text-foreground"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, rowIndex) => {
            const firstCell = cell(row, start);
            const rankColor = firstCell.startsWith("Top 1")
              ? "border-gold/40 bg-gold/10 text-gold"
              : firstCell.startsWith("Top 2")
                ? "border-slate-300/40 bg-slate-300/10 text-slate-300"
                : firstCell.startsWith("Top 3")
                  ? "border-amber-700/40 bg-amber-700/10 text-amber-600"
                  : /^top [4-8]\b/iu.test(firstCell)
                    ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-secondary/60 text-foreground";
            return (
              <tr
                key={`${rowIndex}-${firstCell}`}
                className="border-b last:border-b-0 hover:bg-secondary/40"
              >
                {tableHeaders.map((_, index) => {
                  const value = cell(row, start + index);
                  return (
                    <td key={index} className="px-3 py-2.5 align-top leading-relaxed">
                      {rankTable && index === 0 ? (
                        <span className={`inline-flex rounded-full border px-2 py-1 font-semibold ${rankColor}`}>
                          {value}
                        </span>
                      ) : rankTable && index === 2 ? (
                        <span className={`font-bold ${rankColor.split(" ").at(-1)}`}>
                          {value}
                        </span>
                      ) : (
                        value
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RulesPage(): ReactElement {
  const { data } = useSuspenseQuery(clubQuery());
  const rules = data.rules;
  const principlesIndex = findRowIndex(rules, "nguyên tắc độc lập");
  const principlesHeading = rules[principlesIndex] ?? [];
  const principlesPrimary = rules[principlesIndex + 1] ?? [];
  const principlesSecondary = rules[principlesIndex + 2] ?? [];
  const sportTitleIndex = findRowIndex(rules, "ii.1.");
  const sportTitles = rules[sportTitleIndex] ?? [];
  const scoreHeaderIndex = findRowIndex(rules, "chỉ số thi đấu");
  const scoreHeaders = rules[scoreHeaderIndex] ?? [];
  const awardSectionIndex = findRowIndex(rules, "iii. cơ chế điểm thưởng");
  const scoreRows =
    scoreHeaderIndex < 0
      ? []
      : rules.slice(
          scoreHeaderIndex + 1,
          awardSectionIndex > scoreHeaderIndex ? awardSectionIndex : rules.length,
        );
  const bonusHeaderIndex = findRowIndex(rules, "nhóm tiêu chí");
  const awardTitles = rules[bonusHeaderIndex - 1] ?? [];
  const awardHeaders = rules[bonusHeaderIndex] ?? [];
  const awardRows = bonusHeaderIndex < 0 ? [] : rules.slice(bonusHeaderIndex + 1);
  const bonusRows = awardRows.filter((row) =>
    row.slice(1, 7).some((value) => value !== ""),
  );
  const rankingRows = awardRows.filter((row) =>
    row.slice(8, 14).some((value) => value !== ""),
  );
  const comprehensivePrizes = data.prizes.filter((prize) =>
    prize.group.toLocaleLowerCase("vi-VN").includes("grand prix toàn diện"),
  );
  const summaryPrizes = data.prizes.filter(
    (prize) => prize.group.trim() === "" || prize.title.toLocaleUpperCase("vi-VN") === "TỔNG CỘNG",
  );
  const awardCount = data.prizes.length - summaryPrizes.length;
  const totalPrizeQuantity = data.prizes
    .filter((prize) => !summaryPrizes.includes(prize))
    .reduce((total, prize) => total + (Number(prize.quantity) || 0), 0);
  const groupedPrizes = new Map<string, Array<Prize>>();
  for (const prize of data.prizes) {
    if (
      prize.group.toLocaleLowerCase("vi-VN").includes("grand prix toàn diện") ||
      prize.group.trim() === "" ||
      prize.title.toLocaleUpperCase("vi-VN") === "TỔNG CỘNG"
    ) {
      continue;
    }
    const group = groupedPrizes.get(prize.group) ?? [];
    group.push(prize);
    groupedPrizes.set(prize.group, group);
  }
  const principles = [
    { column: 1, icon: <ShieldCheck className="size-6 text-primary" /> },
    { column: 5, icon: <Activity className="size-6 text-accent" /> },
    { column: 9, icon: <Trophy className="size-6 text-gold" /> },
  ];
  const sports = [
    { value: "run", title: cell(sportTitles, 1), start: 1, label: "Chạy bộ (Run)" },
    { value: "bike", title: cell(sportTitles, 5), start: 5, label: "Đạp xe (Bike)" },
    { value: "swim", title: cell(sportTitles, 9), start: 9, label: "Bơi lội (Swim)" },
  ];

  return (
    <main className="relative mx-auto max-w-6xl space-y-8 overflow-hidden px-4 pb-10 pt-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem]"
        style={{ backgroundImage: "var(--gradient-hero)" }}
      />
      <Link
        to="/grand-prix"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <span aria-hidden="true">←</span> Grand Prix
      </Link>
      <PageHeader kicker="Grand Prix 2026 · ART 4.30" title="Cơ cấu & Giải thưởng">
        {cell(rules[0] ?? [], 1) !== "" && (
          <p className="mt-2 text-sm font-semibold text-gold">{cell(rules[0] ?? [], 1)}</p>
        )}
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {cell(rules[1] ?? [], 1)}
        </p>
      </PageHeader>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Vinh danh thành tích
            </p>
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase">
              <Gift className="size-6 text-gold" /> Giải thưởng
            </h2>
          </div>
          <span className="rounded-full border bg-card/80 px-3 py-1 text-xs text-muted-foreground">
              {awardCount} hạng mục
              {totalPrizeQuantity > 0 ? ` · ${totalPrizeQuantity} giải thưởng` : ""}
          </span>
        </div>

        {comprehensivePrizes.length > 0 && (
          <section className="space-y-3 rounded-3xl border border-gold/20 bg-card/60 p-4 shadow-lg shadow-gold/5 sm:p-5">
            <div className="flex items-center gap-2">
              <Trophy className="size-5 text-gold" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
                  Nhóm 1 · Grand Prix toàn diện
                </p>
                <h3 className="font-display text-lg font-bold">Top 1, 2, 3 Tổng Thể</h3>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {comprehensivePrizes.map((prize) => (
                <PrizeCard key={prize.ref || prize.title} prize={prize} podium />
              ))}
            </div>
          </section>
        )}

        {[...groupedPrizes.entries()].map(([group, prizes]) => (
          <section key={group} className="space-y-3">
            <header className="flex items-center gap-2 border-b border-border/70 pb-2">
              {prizeIcon(group)}
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Nhóm chuyên môn
                </p>
                <h3 className="font-display text-lg font-bold uppercase">{group}</h3>
              </div>
            </header>
            <div className="grid gap-3 sm:grid-cols-2">
              {prizes.map((prize) => (
                <PrizeCard key={prize.ref || prize.title} prize={prize} />
              ))}
            </div>
          </section>
        ))}

        {summaryPrizes.map((prize) => (
          <article
            key={prize.ref || prize.title}
            className="flex flex-col gap-2 rounded-2xl border border-gold/30 bg-gold/5 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-gold" />
              <div>
                <p className="font-display font-bold uppercase">{prize.title}</p>
                <p className="text-sm text-muted-foreground">{prize.reward}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {prize.ref !== "" && <span className="rounded-full border px-2.5 py-1">{prize.ref}</span>}
              {prize.target !== "" && <span className="rounded-full border px-2.5 py-1">{prize.target}</span>}
              {prize.quantity !== "" && (
                <span className="rounded-full border px-2.5 py-1">Số lượng: {prize.quantity}</span>
              )}
              {prize.criteria !== "" && <span className="rounded-full border px-2.5 py-1">{prize.criteria}</span>}
              {prize.budget !== "" && <span className="rounded-full border px-2.5 py-1">{prize.budget}</span>}
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Cách thức thi đấu
          </p>
          <h2 className="font-display text-2xl font-bold uppercase">Quy chế tính điểm</h2>
        </div>

        <section className="space-y-3">
          <header className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <h3 className="font-display text-lg font-bold uppercase">I · Nguyên tắc cốt lõi</h3>
          </header>
          <div className="grid gap-3 md:grid-cols-3">
            {principles.map(({ column, icon }) => {
              const description = [
                cell(principlesPrimary, column),
                cell(principlesSecondary, column),
              ].filter((value) => value !== "");
              return (
                <article
                  key={column}
                  className="rounded-2xl border bg-card/85 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
                >
                  <div className="mb-3 grid size-10 place-items-center rounded-xl bg-secondary">
                    {icon}
                  </div>
                  <h4 className="font-display font-bold uppercase">
                    {cell(principlesHeading, column)}
                  </h4>
                  <div className="mt-2 space-y-1 text-sm leading-relaxed text-muted-foreground">
                    {description.map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 rounded-3xl border bg-card/70 p-4 sm:p-5">
          <header className="flex items-center gap-2">
            <Activity className="size-5 text-primary" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                II · Run · Bike · Swim
              </p>
              <h3 className="font-display text-lg font-bold uppercase">Thang điểm 3 môn thi đấu</h3>
            </div>
          </header>
          <Tabs defaultValue="run">
            <TabsList className="grid h-auto w-full grid-cols-3">
              {sports.map((sport) => (
                <TabsTrigger key={sport.value} value={sport.value} className="px-2 py-2 text-xs sm:text-sm">
                  {sport.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {sports.map((sport) => (
              <TabsContent key={sport.value} value={sport.value}>
                <SportTable
                  title={sport.title}
                  rows={scoreRows}
                  headers={scoreHeaders}
                  start={sport.start}
                  noteHeader={cell(scoreHeaders, 14)}
                />
              </TabsContent>
            ))}
          </Tabs>
        </section>

        <div className="grid items-start gap-5 xl:grid-cols-2">
          <section className="space-y-3 rounded-3xl border bg-card/70 p-4 sm:p-5">
            <header className="flex items-center gap-2">
              <Star className="size-5 text-gold" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                  III · Run · Xét Nam/Nữ riêng
                </p>
                <h3 className="font-display text-lg font-bold uppercase">
                  {cell(awardTitles, 1)}
                </h3>
              </div>
            </header>
            <DataTable headers={awardHeaders} rows={bonusRows} start={1} count={6} />
          </section>

          <section className="space-y-3 rounded-3xl border bg-card/70 p-4 sm:p-5">
            <header className="flex items-center gap-2">
              <Medal className="size-5 text-gold" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                  IV · Run · Bike · Swim
                </p>
                <h3 className="font-display text-lg font-bold uppercase">
                  {cell(awardTitles, 8)}
                </h3>
              </div>
            </header>
            <DataTable
              headers={awardHeaders}
              rows={rankingRows}
              start={8}
              count={6}
              rankTable
            />
          </section>
        </div>
      </section>
    </main>
  );
}
