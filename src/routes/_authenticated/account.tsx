import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Camera, LogOut, Save, Shield, GitCompareArrows } from "lucide-react";
import { accountQuery } from "@/lib/account";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AthleteAvatar, PageHeader } from "@/components/art/page-header";
import { AthleteMonthlyVolumeChart } from "@/components/art/athlete-monthly-volume-chart";
import { pageMeta } from "@/lib/route-meta";

export const Route = createFileRoute("/_authenticated/account")({
  head: () =>
    pageMeta("Tài khoản", "Thông tin thành viên, ảnh đại diện và bảo mật tài khoản CLB ART 4.30."),
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  component: AccountPage,
});

function AccountPage(): ReactElement {
  const { data: account } = useSuspenseQuery(accountQuery);
  const queryClient = useQueryClient();
  const router = useRouter();
  const [name, setName] = useState(account?.displayName ?? "");
  const [pendingAvatar, setPendingAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (avatarPreview === null) {
      return;
    }
    return () => {
      URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  if (account === null) {
    return <p className="p-4">Vui lòng đăng nhập.</p>;
  }

  async function refresh(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ["account"] });
    queryClient.removeQueries({ queryKey: ["athlete"] });
  }

  async function saveName(): Promise<void> {
    if (account === null) {
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name.trim() })
      .eq("id", account.userId);
    setMessage(error === null ? "Đã lưu thông tin." : "Không lưu được thông tin.");
    if (error === null) {
      await refresh();
    }
    setBusy(false);
  }

  async function upload(file: File): Promise<void> {
    if (account === null) {
      return;
    }
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setMessage("Chọn ảnh JPG, PNG hoặc WebP không quá 2 MB.");
      return;
    }
    setBusy(true);
    try {
      const path = `${account.userId}/${crypto.randomUUID()}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { contentType: file.type });
      if (uploadError !== null) {
        setMessage(`Không tải được ảnh: ${uploadError.message}`);
        return;
      }
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_path: path })
        .eq("id", account.userId);
      if (error !== null) {
        const { error: cleanupError } = await supabase.storage.from("avatars").remove([path]);
        setMessage(
          cleanupError === null
            ? `Không lưu được ảnh: ${error.message}`
            : `Không lưu được ảnh: ${error.message} Không xoá được ảnh tải lên tạm: ${cleanupError.message}`,
        );
        return;
      }
      let cleanupMessage: string | null = null;
      if (account.avatarPath !== "") {
        const { error: removeError } = await supabase.storage
          .from("avatars")
          .remove([account.avatarPath]);
        if (removeError !== null) {
          cleanupMessage = `Đã lưu ảnh mới nhưng không xoá được ảnh cũ: ${removeError.message}`;
        }
      }
      await refresh();
      setPendingAvatar(null);
      setAvatarPreview(null);
      setMessage(cleanupMessage ?? "Đã lưu ảnh đại diện.");
    } finally {
      setBusy(false);
    }
  }

  function chooseAvatar(file: File): void {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setMessage("Chọn ảnh JPG, PNG hoặc WebP không quá 2 MB.");
      return;
    }
    setPendingAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
    setMessage("Xem trước ảnh mới bên dưới, sau đó chọn Lưu ảnh đại diện.");
  }

  async function changePassword(): Promise<void> {
    if (account === null) {
      return;
    }
    if (password !== confirm) {
      setMessage("Mật khẩu xác nhận chưa khớp.");
      return;
    }
    setBusy(true);
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: account.email,
      password: currentPassword,
    });
    if (verifyError !== null) {
      setMessage("Mật khẩu hiện tại không đúng.");
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    setMessage(
      error === null
        ? "Đã đổi mật khẩu."
        : "Không đổi được mật khẩu. Vui lòng kiểm tra yêu cầu bảo mật.",
    );
    if (error === null) {
      setPassword("");
      setConfirm("");
      setCurrentPassword("");
    }
    setBusy(false);
  }

  return (
    <main className="club-page space-y-6">
      <PageHeader kicker="ART 4.30" title="Tài khoản" />
      <div className="flex flex-wrap items-center gap-4 border-b pb-5">
        <AthleteAvatar
          name={account.displayName}
          avatar={avatarPreview ?? account.avatarUrl}
          size="size-20"
        />
        <div className="min-w-0 flex-1">
          <h2 className="break-words font-display text-2xl font-bold">{account.displayName}</h2>
          <p className="break-all text-sm text-muted-foreground">{account.email}</p>
          <p className="mt-1 text-sm text-primary">
            {account.isAdmin
              ? "Quản trị viên"
              : account.status === "approved"
                ? "Thành viên đã duyệt"
                : account.status === "locked"
                  ? "Tài khoản đã khóa"
                  : "Đang chờ quản trị viên duyệt"}
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
          <Camera className="size-4" /> Đổi ảnh
          <input
            type="file"
            aria-label="Ảnh đại diện"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file !== undefined) {
                chooseAvatar(file);
              }
              event.target.value = "";
            }}
          />
        </label>
        {pendingAvatar !== null && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => {
                void upload(pendingAvatar);
              }}
            >
              <Save className="size-4" />
              Lưu ảnh đại diện
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setPendingAvatar(null);
                setAvatarPreview(null);
              }}
            >
              Huỷ
            </Button>
          </div>
        )}
      </div>
      <div className="grid gap-8 md:grid-cols-2">
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">Thông tin cá nhân</h2>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void saveName();
            }}
          >
            <Label htmlFor="display-name">Họ và tên</Label>
            <Input
              id="display-name"
              required
              maxLength={100}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
            <Button disabled={busy || name.trim() === ""}>
              <Save className="size-4" />
              Lưu thông tin
            </Button>
          </form>
          <div className="flex flex-col items-start gap-3 border-t pt-4">
            {account.athleteId === null ? (
              <p className="text-sm text-muted-foreground">
                Chưa liên kết VĐV. Quản trị viên sẽ gán hồ sơ thể thao cho bạn.
              </p>
            ) : (
              <Link
                to="/athletes/$athleteId"
                params={{ athleteId: account.athleteId }}
                className="text-primary"
              >
                Hồ sơ thể thao của tôi →
              </Link>
            )}
            <Button variant="outline" asChild>
              <Link to="/compare">
                <GitCompareArrows className="size-4" />
                So sánh với bạn
              </Link>
            </Button>
            {account.isAdmin && (
              <Button variant="outline" asChild>
                <Link to="/admin">
                  <Shield className="size-4" />
                  Quản lý thành viên
                </Link>
              </Button>
            )}
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">Đổi mật khẩu</h2>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void changePassword();
            }}
          >
            <Label htmlFor="current-password">Mật khẩu hiện tại</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
              }}
            />
            <Label htmlFor="new-password">Mật khẩu mới</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
              }}
            />
            <Label htmlFor="confirm-password">Nhập lại mật khẩu mới</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
              }}
            />
            <Button disabled={busy}>Đổi mật khẩu</Button>
          </form>
        </section>
      </div>
      {account.athleteId !== null && (
        <AthleteMonthlyVolumeChart athleteId={account.athleteId} />
      )}
      {message !== "" && (
        <p role="status" className="border-l-2 border-primary bg-secondary p-3 text-sm">
          {message}
        </p>
      )}
      <Button
        variant="ghost"
        disabled={busy}
        onClick={() => {
          void (async () => {
            await supabase.auth.signOut();
            queryClient.clear();
            await router.navigate({ to: "/" });
          })();
        }}
      >
        <LogOut className="size-4" />
        Đăng xuất
      </Button>
    </main>
  );
}
