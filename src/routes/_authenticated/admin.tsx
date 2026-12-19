import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import type { ReactElement } from "react";
import { Check, Lock, ShieldPlus, ShieldMinus, Trash2 } from "lucide-react";
import { membersQuery, manageMember } from "@/lib/members.functions";
import { accountQuery } from "@/lib/account";
import { clubQuery } from "@/lib/club.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/art/page-header";
import { pageMeta } from "@/lib/route-meta";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    pageMeta("Quản trị thành viên", "Duyệt thành viên và quản lý quyền truy cập CLB ART 4.30."),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account?.isAdmin !== true) {
      return;
    }
    await Promise.all([
      context.queryClient.ensureQueryData(membersQuery),
      context.queryClient.ensureQueryData(clubQuery()),
    ]);
  },
  component: AdminPage,
  errorComponent: () => (
    <p className="club-page text-destructive">
      Không tải được quản trị thành viên hoặc bạn không có quyền truy cập.
    </p>
  ),
});

function AdminPage(): ReactElement {
  const { data: account } = useSuspenseQuery(accountQuery);
  if (account?.isAdmin !== true) {
    return <p className="club-page">Bạn không có quyền quản trị.</p>;
  }
  return <MemberList actorId={account.userId} />;
}

function MemberList({ actorId }: { actorId: string }): ReactElement {
  const { data: members } = useSuspenseQuery(membersQuery);
  const { data: club } = useSuspenseQuery(clubQuery());
  const queryClient = useQueryClient();
  const manage = useServerFn(manageMember);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function act(
    userId: string,
    action: "approve" | "lock" | "promote" | "demote" | "link" | "delete",
    athleteId = "",
  ): Promise<void> {
    if (
      action === "delete" &&
      !window.confirm("Xóa vĩnh viễn tài khoản này? Số liệu trong Google Sheet vẫn được giữ lại.")
    ) {
      return;
    }
    setBusy(true);
    try {
      await manage({ data: { userId, action, athleteId } });
      await queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.removeQueries({ queryKey: ["comparison"] });
      queryClient.removeQueries({ queryKey: ["athlete"] });
      setMessage("Đã cập nhật thành viên.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không cập nhật được thành viên.");
    }
    setBusy(false);
  }

  return (
    <main className="club-page space-y-5">
      <PageHeader kicker="ART 4.30 · Admin" title="Quản lý thành viên" />
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span>{members.length} tài khoản</span>
        <span className="text-accent">
          {members.filter((member) => member.status === "pending").length} chờ duyệt
        </span>
      </div>
      <Input
        aria-label="Tìm thành viên"
        placeholder="Tìm tên hoặc email"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
      />
      {message !== "" && (
        <p role="status" className="border-l-2 border-primary bg-secondary p-3 text-sm">
          {message}
        </p>
      )}
      <div className="divide-y border-y">
        {members
          .filter((member) =>
            `${member.display_name} ${member.email}`.toLowerCase().includes(search.toLowerCase()),
          )
          .map((member) => (
            <article
              key={member.id}
              className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(200px,1fr)_auto] lg:items-center"
            >
              <div className="min-w-0">
                <h2 className="font-semibold">{member.display_name}</h2>
                <p className="break-all text-sm text-muted-foreground">{member.email}</p>
                <p className="mt-1 text-xs text-primary">
                  {member.isAdmin ? "Admin · " : ""}
                  {member.status === "pending"
                    ? "Chờ duyệt"
                    : member.status === "locked"
                      ? "Đã khóa"
                      : "Đã duyệt"}
                </p>
              </div>
              <select
                aria-label={`Gán VĐV cho ${member.email}`}
                className="h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm"
                disabled={busy}
                value={member.athlete_id ?? ""}
                onChange={(event) => {
                  void act(member.id, "link", event.target.value);
                }}
              >
                <option value="">Chưa liên kết VĐV</option>
                {club.athletes.map((athlete) => (
                  <option key={athlete.id} value={athlete.id}>
                    {athlete.name}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || member.id === actorId}
                  onClick={() => {
                    void act(member.id, member.status === "approved" ? "lock" : "approve");
                  }}
                >
                  {member.status === "approved" ? (
                    <Lock className="size-4" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  {member.status === "approved" ? "Khóa" : "Duyệt"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || member.id === actorId}
                  onClick={() => {
                    void act(member.id, member.isAdmin ? "demote" : "promote");
                  }}
                >
                  {member.isAdmin ? (
                    <ShieldMinus className="size-4" />
                  ) : (
                    <ShieldPlus className="size-4" />
                  )}
                  {member.isAdmin ? "Hạ quyền" : "Cấp admin"}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Xóa ${member.email}`}
                  title="Xóa tài khoản"
                  disabled={busy || member.id === actorId}
                  onClick={() => {
                    void act(member.id, "delete");
                  }}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </article>
          ))}
      </div>
    </main>
  );
}
