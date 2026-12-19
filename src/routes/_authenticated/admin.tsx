import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { Check, ImagePlus, Lock, Pencil, ShieldPlus, ShieldMinus, Trash2 } from "lucide-react";
import { membersQuery, manageMember } from "@/lib/members.functions";
import { accountQuery } from "@/lib/account";
import { clubQuery } from "@/lib/club.functions";
import {
  clubMediaQuery,
  saveClubMedia,
  deleteClubMedia,
} from "@/lib/club-media.functions";
import type { ClubMediaInput } from "@/lib/club-media.functions";
import { CLUB_MEDIA_CATEGORIES } from "@/lib/club-media";
import type { ClubMediaCategory, ClubMediaItem } from "@/lib/club-media";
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
      context.queryClient.ensureQueryData(clubMediaQuery()),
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
  const [tab, setTab] = useState<"members" | "media">("members");
  if (account?.isAdmin !== true) {
    return <p className="club-page">Bạn không có quyền quản trị.</p>;
  }
  return (
    <main className="club-page space-y-5">
      <PageHeader kicker="ART 4.30 · Admin" title="Quản trị câu lạc bộ" />
      <div className="flex gap-2">
        <Button
          variant={tab === "members" ? "default" : "outline"}
          size="sm"
          onClick={() => {
            setTab("members");
          }}
        >
          Thành viên
        </Button>
        <Button
          variant={tab === "media" ? "default" : "outline"}
          size="sm"
          onClick={() => {
            setTab("media");
          }}
        >
          Banner & Ảnh
        </Button>
      </div>
      {tab === "members" ? <MemberList actorId={account.userId} /> : <MediaManager />}
    </main>
  );
}

const EMPTY_MEDIA_FORM: ClubMediaInput = {
  title: "",
  description: "",
  url: "",
  category: "moment",
  showOnBanner: false,
  sortOrder: 0,
};

function MediaManager(): ReactElement {
  const { data: media } = useSuspenseQuery(clubMediaQuery());
  const queryClient = useQueryClient();
  const save = useServerFn(saveClubMedia);
  const remove = useServerFn(deleteClubMedia);
  const [form, setForm] = useState<ClubMediaInput>(EMPTY_MEDIA_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const readFile = (file: File): void => {
    if (!file.type.startsWith("image/")) {
      setMessage("Tệp không phải là ảnh.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMessage("Ảnh quá lớn (tối đa 4MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, url: String(reader.result) }));
      setMessage("");
    };
    reader.readAsDataURL(file);
  };

  async function submit(): Promise<void> {
    setBusy(true);
    try {
      await save({ data: { ...form, id: editingId ?? undefined } });
      await queryClient.invalidateQueries({ queryKey: ["club-media"] });
      setMessage(editingId === null ? "Đã thêm ảnh." : "Đã cập nhật ảnh.");
      setForm(EMPTY_MEDIA_FORM);
      setEditingId(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được ảnh.");
    }
    setBusy(false);
  }

  async function onDelete(item: ClubMediaItem): Promise<void> {
    if (!window.confirm(`Xóa ảnh "${item.title}"?`)) {
      return;
    }
    setBusy(true);
    try {
      await remove({ data: item.id });
      await queryClient.invalidateQueries({ queryKey: ["club-media"] });
      setMessage("Đã xóa ảnh.");
      if (editingId === item.id) {
        setEditingId(null);
        setForm(EMPTY_MEDIA_FORM);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không xóa được ảnh.");
    }
    setBusy(false);
  }

  function startEdit(item: ClubMediaItem): void {
    setEditingId(item.id);
    setForm({
      title: item.title,
      description: item.description,
      url: item.url,
      category: item.category,
      showOnBanner: item.showOnBanner,
      sortOrder: item.sortOrder,
    });
    setMessage("");
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-card/85 p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase">
          <ImagePlus className="size-5 text-primary" />
          {editingId === null ? "Thêm ảnh mới" : "Sửa ảnh"}
        </h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => {
              setDragOver(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              const file = event.dataTransfer.files[0];
              if (file !== undefined) {
                readFile(file);
              }
            }}
            onClick={() => {
              fileInputRef.current?.click();
            }}
            className={`flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center text-sm transition-colors ${dragOver ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                fileInputRef.current?.click();
              }
            }}
            aria-label="Chọn hoặc kéo thả ảnh"
          >
            {form.url !== "" ? (
              <img
                src={form.url}
                alt="Xem trước ảnh"
                className="max-h-36 rounded-lg object-contain"
              />
            ) : (
              <>
                <ImagePlus className="size-8 text-muted-foreground" />
                <p className="text-muted-foreground">
                  Bấm chọn hoặc kéo-thả ảnh vào đây
                </p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file !== undefined) {
                  readFile(file);
                }
              }}
            />
          </div>
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Đường dẫn ảnh (tùy chọn nếu đã tải lên)
              </span>
              <Input
                value={form.url}
                onChange={(event) => {
                  setForm((current) => ({ ...current, url: event.target.value }));
                }}
                placeholder="https://…"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tiêu đề
              </span>
              <Input
                value={form.title}
                onChange={(event) => {
                  setForm((current) => ({ ...current, title: event.target.value }));
                }}
                placeholder="VD: Giải marathon mùa thu"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Mô tả
              </span>
              <Input
                value={form.description}
                onChange={(event) => {
                  setForm((current) => ({ ...current, description: event.target.value }));
                }}
                placeholder="Mô tả ngắn về bức ảnh"
              />
            </label>
            <div className="flex flex-wrap items-end gap-4">
              <label className="space-y-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Danh mục
                </span>
                <select
                  className="h-10 rounded-md border bg-background px-2 text-sm"
                  value={form.category}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as ClubMediaCategory,
                    }));
                  }}
                >
                  {CLUB_MEDIA_CATEGORIES.map((entry) => (
                    <option key={entry.value} value={entry.value}>
                      {entry.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Thứ tự
                </span>
                <Input
                  type="number"
                  min={0}
                  className="w-24"
                  value={form.sortOrder}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      sortOrder: Number(event.target.value) || 0,
                    }));
                  }}
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.showOnBanner}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      showOnBanner: event.target.checked,
                    }));
                  }}
                  className="size-4 accent-[color:var(--primary)]"
                />
                Hiển thị trên Banner trang chủ
              </label>
            </div>
            <div className="flex gap-2">
              <Button
                disabled={busy || form.title.trim() === "" || form.url.trim() === ""}
                onClick={() => {
                  void submit();
                }}
              >
                {editingId === null ? "Thêm ảnh" : "Lưu thay đổi"}
              </Button>
              {editingId !== null && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_MEDIA_FORM);
                  }}
                >
                  Hủy
                </Button>
              )}
            </div>
          </div>
        </div>
        {message !== "" && (
          <p role="status" className="mt-4 border-l-2 border-primary bg-secondary p-3 text-sm">
            {message}
          </p>
        )}
      </section>

      <section className="rounded-2xl border bg-card/85 p-5 shadow-sm">
        <h2 className="font-display text-lg font-bold uppercase">
          Ảnh hiện có ({media.length})
        </h2>
        {media.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Chưa có ảnh nào.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {media.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-xl border bg-background/70"
              >
                <img
                  src={item.url}
                  alt={item.title}
                  className="h-36 w-full object-cover"
                  loading="lazy"
                />
                <div className="space-y-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{item.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.description !== "" ? item.description : "Không có mô tả"}
                      </p>
                    </div>
                    {item.showOnBanner && (
                      <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                        Banner
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-primary">
                    {CLUB_MEDIA_CATEGORIES.find((entry) => entry.value === item.category)?.label}
                    {" · "}
                    Thứ tự {item.sortOrder}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        startEdit(item);
                      }}
                    >
                      <Pencil className="size-3.5" /> Sửa
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        void onDelete(item);
                      }}
                    >
                      <Trash2 className="size-3.5 text-destructive" /> Xóa
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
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
    <div className="space-y-5">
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
    </div>
  );
}
