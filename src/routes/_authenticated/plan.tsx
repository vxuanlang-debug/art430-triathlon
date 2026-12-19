import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import type { ReactElement } from "react";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { createPlan, deletePlan, markSession, plansQuery } from "@/lib/training-plan.functions";
import { planProgress, planRequestSchema, SPORT_LABELS } from "@/lib/training-plan";
import type { SavedPlan, SessionMark, Sport } from "@/lib/training-plan";
import type { SportWeek } from "@/lib/club-types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/art/page-header";
import { pageMeta } from "@/lib/route-meta";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () =>
    pageMeta(
      "Kế hoạch tập cá nhân",
      "Tạo kế hoạch chạy, đạp xe hoặc bơi theo mục tiêu của bạn và theo dõi tiến độ từng buổi.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQuery),
  component: PlanPage,
  errorComponent: () => <p className="p-6 text-destructive">Không tải được kế hoạch.</p>,
  notFoundComponent: () => <p className="p-6">Không tìm thấy.</p>,
});

const SPORTS: Array<Sport> = ["run", "ride", "swim"];
const SPORT_COLORS: Record<Sport, string> = {
  run: "text-run",
  ride: "text-ride",
  swim: "text-swim",
};
const BLOCKED = {
  pending: "Tài khoản đang chờ quản trị viên duyệt.",
  locked: "Tài khoản đã bị khóa.",
  unlinked:
    "Tài khoản chưa được gán với VĐV trong danh sách CLB. Vui lòng nhờ quản trị viên gán để tạo kế hoạch.",
};

function PlanPage(): ReactElement {
  const { data } = useSuspenseQuery(plansQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (data.reason !== "ok") {
    return (
      <main className="club-page space-y-4">
        <PageHeader kicker="ART 4.30" title="Kế hoạch tập" />
        <p>{BLOCKED[data.reason]}</p>
      </main>
    );
  }
  const selected = data.plans.find((plan) => plan.id === selectedId) ?? data.plans[0];
  return (
    <main className="club-page space-y-6">
      <PageHeader kicker="ART 4.30 · Cá nhân" title="Kế hoạch tập" />
      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
        <div className="space-y-6">
          <PlanForm
            onCreated={() => {
              setSelectedId(null);
            }}
          />
          {data.plans.length > 0 && (
            <section className="rounded-2xl border bg-card p-4">
              <h2 className="mb-3 font-display text-xl font-bold uppercase">Kế hoạch đã lưu</h2>
              <ul className="space-y-2">
                {data.plans.map((plan) => {
                  const progress = planProgress(plan.plan, plan.logs);
                  return (
                    <li key={plan.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(plan.id);
                        }}
                        aria-pressed={plan.id === selected?.id}
                        className="w-full rounded-xl border px-3 py-2 text-left transition-colors hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"
                      >
                        <span className="flex items-center justify-between gap-2 text-sm">
                          <span className={`font-semibold ${SPORT_COLORS[plan.sport]}`}>
                            {SPORT_LABELS[plan.sport]} · {plan.weeks} tuần
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {progress.percent}%
                          </span>
                        </span>
                        <span className="line-clamp-1 text-sm text-muted-foreground">
                          {plan.goal}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
        {selected === undefined ? (
          <section className="rounded-2xl border border-dashed p-6 text-muted-foreground">
            Chưa có kế hoạch nào. Nhập mục tiêu và bấm “Tạo kế hoạch” để bắt đầu.
          </section>
        ) : (
          <PlanView key={selected.id} plan={selected} actual={data.actual?.[selected.sport]} />
        )}
      </div>
    </main>
  );
}

function PlanForm({ onCreated }: { onCreated: () => void }): ReactElement {
  const queryClient = useQueryClient();
  const create = useServerFn(createPlan);
  const [sport, setSport] = useState<Sport>("run");
  const [goal, setGoal] = useState("");
  const [weeks, setWeeks] = useState(4);
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [message, setMessage] = useState("");
  const [basedOn, setBasedOn] = useState<Array<string>>([]);
  const mutation = useMutation({
    mutationFn: create,
    onSuccess: async (result) => {
      setBasedOn(result.basedOn);
      if (!result.ok) {
        setMessage(result.error ?? "Không tạo được kế hoạch.");
        return;
      }
      setMessage("");
      setGoal("");
      await queryClient.invalidateQueries({ queryKey: plansQuery.queryKey });
      onCreated();
    },
    onError: () => {
      setBasedOn([]);
      setMessage("Không tạo được kế hoạch. Vui lòng thử lại.");
    },
  });

  function submit(): void {
    const request = planRequestSchema.safeParse({ sport, goal, weeks, daysPerWeek });
    if (!request.success) {
      setMessage("Mô tả mục tiêu từ 10 đến 500 ký tự, 2–8 tuần, 2–6 buổi mỗi tuần.");
      return;
    }
    setMessage("");
    setBasedOn([]);
    mutation.mutate({ data: request.data });
  }

  return (
    <form
      className="space-y-4 rounded-2xl border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div>
        <h2 className="font-display text-xl font-bold uppercase">Tạo kế hoạch mới bằng AI</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          AI dùng PR, pace, khối lượng tập gần đây và cảnh báo tải trong hồ sơ CLB đã liên kết với
          tài khoản của bạn.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Môn tập">
        {SPORTS.map((item) => (
          <Button
            key={item}
            type="button"
            variant={item === sport ? "default" : "outline"}
            aria-pressed={item === sport}
            onClick={() => {
              setSport(item);
            }}
          >
            {SPORT_LABELS[item]}
          </Button>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="plan-goal">Mục tiêu của bạn</Label>
        <Textarea
          id="plan-goal"
          rows={3}
          maxLength={500}
          value={goal}
          onChange={(event) => {
            setGoal(event.target.value);
          }}
          placeholder="Ví dụ: Chạy 10K dưới 50 phút tại giải tháng 3"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="plan-weeks">Số tuần</Label>
          <Input
            id="plan-weeks"
            type="number"
            min={2}
            max={8}
            value={weeks}
            onChange={(event) => {
              setWeeks(event.target.valueAsNumber);
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="plan-days">Buổi mỗi tuần</Label>
          <Input
            id="plan-days"
            type="number"
            min={2}
            max={6}
            value={daysPerWeek}
            onChange={(event) => {
              setDaysPerWeek(event.target.valueAsNumber);
            }}
          />
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Sparkles className="size-4" />
        )}
        {mutation.isPending ? "AI đang soạn kế hoạch…" : "Tạo kế hoạch bằng AI"}
      </Button>
      {mutation.isPending && (
        <p className="text-sm text-muted-foreground">
          Đang dựa trên thành tích và lịch sử tập của bạn, có thể mất khoảng một phút.
        </p>
      )}
      {message !== "" && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      {basedOn.length > 0 && (
        <details className="rounded-xl border bg-background/70 p-3 text-sm">
          <summary className="cursor-pointer font-semibold">
            Dữ liệu VĐV dùng để cá nhân hóa kế hoạch
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            {basedOn.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </details>
      )}
    </form>
  );
}

function PlanView({
  plan,
  actual,
}: {
  plan: SavedPlan;
  actual: SportWeek | undefined;
}): ReactElement {
  const queryClient = useQueryClient();
  const mark = useServerFn(markSession);
  const remove = useServerFn(deletePlan);
  const [failed, setFailed] = useState(false);
  const refresh = (): Promise<void> =>
    queryClient.invalidateQueries({ queryKey: plansQuery.queryKey });
  const marking = useMutation({
    mutationFn: (input: SessionMark) => mark({ data: input }),
    onSuccess: () => {
      setFailed(false);
      return refresh();
    },
    onError: () => {
      setFailed(true);
    },
  });
  const removing = useMutation({
    mutationFn: () => remove({ data: { id: plan.id } }),
    onSuccess: refresh,
    onError: () => {
      setFailed(true);
    },
  });
  const progress = planProgress(plan.plan, plan.logs);

  return (
    <section className="space-y-4">
      <div className="space-y-4 rounded-2xl border bg-card p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <p className={`text-sm font-semibold uppercase ${SPORT_COLORS[plan.sport]}`}>
              {SPORT_LABELS[plan.sport]} · {plan.weeks} tuần · {plan.daysPerWeek} buổi/tuần
            </p>
            <h2 className="font-display text-2xl font-bold">{plan.goal}</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={removing.isPending}
            onClick={() => {
              if (window.confirm("Xóa kế hoạch này và toàn bộ tiến độ đã đánh dấu?")) {
                removing.mutate();
              }
            }}
          >
            <Trash2 className="size-4" />
            Xóa
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{plan.plan.summary}</p>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium">Tiến độ</span>
            <span className="font-display text-lg font-bold tabular-nums">
              {progress.done}/{progress.total} buổi · {progress.percent}%
            </span>
          </div>
          <Progress value={progress.percent} aria-label="Tiến độ kế hoạch" />
        </div>
        {actual !== undefined && (
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Tuần trước", value: actual.lastWeek },
              { label: "Tuần này", value: actual.thisWeek },
              { label: "Từ đầu năm", value: actual.ytd },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-secondary px-2 py-2">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="font-display text-lg font-bold tabular-nums">{item.value} km</dd>
              </div>
            ))}
          </dl>
        )}
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            Không lưu được thay đổi. Vui lòng thử lại.
          </p>
        )}
      </div>

      {plan.plan.weeks.map((week, weekIndex) => {
        const weekNumber = weekIndex + 1;
        const weekProgress = progress.weeks[weekIndex];
        return (
          <section key={weekNumber} className="rounded-2xl border bg-card p-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 className="font-display text-xl font-bold uppercase">Tuần {weekNumber}</h3>
              <span className="text-sm tabular-nums text-muted-foreground">
                {weekProgress?.done ?? 0}/{weekProgress?.total ?? 0} buổi
              </span>
            </div>
            <p className="mb-3 text-sm text-muted-foreground">{week.focus}</p>
            <ul className="space-y-2">
              {week.sessions.map((session, sessionIndex) => {
                const log = plan.logs.find(
                  (item) => item.week === weekNumber && item.sessionIndex === sessionIndex,
                );
                const done = log !== undefined;
                const id = `session-${weekNumber}-${sessionIndex}`;
                return (
                  <li
                    key={id}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-secondary/60 p-3"
                  >
                    <Checkbox
                      id={id}
                      className="mt-1 size-5"
                      checked={done}
                      disabled={marking.isPending}
                      onCheckedChange={(checked) => {
                        marking.mutate({
                          planId: plan.id,
                          week: weekNumber,
                          sessionIndex,
                          done: checked === true,
                          note: log?.note ?? "",
                        });
                      }}
                    />
                    <div className="min-w-0 space-y-1">
                      <Label htmlFor={id} className="block text-base leading-snug">
                        <span className="text-muted-foreground">{session.day} · </span>
                        <span className={done ? "line-through opacity-70" : ""}>
                          {session.title}
                        </span>
                      </Label>
                      <p className="text-sm font-medium">
                        {session.distance} · {session.intensity}
                      </p>
                      <p className="text-sm text-muted-foreground">{session.detail}</p>
                      {done && (
                        <Input
                          aria-label={`Ghi chú ${session.day} tuần ${weekNumber}`}
                          className="mt-2"
                          maxLength={300}
                          defaultValue={log.note}
                          placeholder="Ghi chú cảm nhận sau buổi tập"
                          onBlur={(event) => {
                            const note = event.target.value.trim();
                            if (note !== log.note) {
                              marking.mutate({
                                planId: plan.id,
                                week: weekNumber,
                                sessionIndex,
                                done: true,
                                note,
                              });
                            }
                          }}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {plan.plan.notes.length > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <h3 className="mb-2 font-display text-xl font-bold uppercase">Lưu ý</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {plan.plan.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
