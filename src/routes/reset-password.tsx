import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageMeta } from "@/lib/route-meta";

export const Route = createFileRoute("/reset-password")({
  head: () => pageMeta("Đặt lại mật khẩu", "Chọn mật khẩu mới cho tài khoản ART 4.30."),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let active = true;

    async function prepareRecoverySession(): Promise<void> {
      const code = new URLSearchParams(window.location.search).get("code");
      const { data: initialSession, error: initialError } = await supabase.auth.getSession();
      if (initialError !== null && code === null) {
        if (active) {
          setMessage(initialError.message);
          setAuthReady(true);
        }
        return;
      }

      if (code !== null && (initialError !== null || initialSession.session === null)) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error !== null) {
          if (active) {
            setMessage(`Không xác thực được liên kết khôi phục: ${error.message}`);
            setAuthReady(true);
          }
          return;
        }
      }

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError !== null) {
        if (active) {
          setMessage(sessionError.message);
          setAuthReady(true);
        }
        return;
      }
      if (sessionData.session === null) {
        if (active) {
          setMessage("Liên kết khôi phục không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.");
          setAuthReady(true);
        }
        return;
      }

      if (window.location.search !== "" || window.location.hash !== "") {
        window.history.replaceState(window.history.state, "", window.location.pathname);
      }
      if (active) {
        setHasSession(true);
        setAuthReady(true);
      }
    }

    void prepareRecoverySession();
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(): Promise<void> {
    if (!authReady || !hasSession) {
      setMessage("Phiên khôi phục không hợp lệ hoặc đã hết hạn. Vui lòng mở lại liên kết trong email.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setBusy(true);
    setMessage(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error !== null) {
      setMessage(error.message);
      setBusy(false);
      return;
    }

    setMessage("Mật khẩu đã được cập nhật. Đang chuyển về trang đăng nhập...");
    setBusy(false);
    window.setTimeout(() => {
      void navigate({ to: "/auth", replace: true });
    }, 1500);
  }

  return (
    <main className="mx-auto max-w-sm space-y-6 px-4 pt-10">
      <header className="text-center">
        <h1 className="font-display text-3xl font-extrabold">Đặt lại mật khẩu</h1>
        <p className="mt-2 text-sm text-muted-foreground">Nhập mật khẩu mới bên dưới.</p>
      </header>

      {hasSession ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit();
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="password">Mật khẩu mới</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="confirm-password">Xác nhận mật khẩu mới</Label>
            <Input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
              }}
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy || !authReady}>
            Lưu mật khẩu mới
          </Button>
        </form>
      ) : (
        <p role="status" className="rounded-xl bg-secondary p-3 text-sm">
          {message ?? "Đang xác minh liên kết khôi phục..."}
        </p>
      )}

      {message !== null && (
        <p role="status" className="rounded-xl bg-secondary p-3 text-sm">
          {message}
        </p>
      )}

      <p className="text-center text-sm">
        <Link to="/auth" className="text-primary underline-offset-4 hover:underline">
          Quay lại đăng nhập
        </Link>
      </p>
    </main>
  );
}
