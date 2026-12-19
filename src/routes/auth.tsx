import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageMeta } from "@/lib/route-meta";

export const Route = createFileRoute("/auth")({
  head: () => pageMeta("Đăng nhập", "Đăng nhập hoặc đăng ký thành viên CLB ART 4.30."),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.730-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.950-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.980-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.770 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(): Promise<void> {
    setBusy(true);
    setMessage(null);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
      });
      setMessage(
        error === null
          ? "Đã gửi email xác nhận. Mở email để kích hoạt tài khoản, sau đó chờ Admin duyệt."
          : error.message,
      );
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error === null) {
        await navigate({ to: "/", replace: true });
      } else if (/fetch|network|timeout/i.test(error.message)) {
        setMessage(
          "Không kết nối được máy chủ đăng nhập. Hãy thử tải lại trang hoặc mở ứng dụng trong tab trình duyệt riêng.",
        );
      } else {
        setMessage("Email hoặc mật khẩu không đúng.");
      }
    }
    setBusy(false);
  }

  async function requestPasswordReset(): Promise<void> {
    if (email.trim() === "") {
      setMessage("Vui lòng nhập email để đặt lại mật khẩu.");
      return;
    }

    setBusy(true);
    setMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/reset-password",
    });
    setMessage(
      error === null
        ? "Nếu email này có tài khoản, liên kết đặt lại mật khẩu đã được gửi."
        : error.message,
    );
    setBusy(false);
  }

  async function social(provider: "google"): Promise<void> {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error !== undefined && result.error !== null) {
      setMessage("Không đăng nhập được. Vui lòng thử lại.");
      return;
    }
    if (result.redirected === true) {
      return;
    }
    await navigate({ to: "/", replace: true });
  }

  return (
    <main className="mx-auto max-w-sm space-y-6 px-4 pt-10">
      <header className="text-center">
        <h1 className="font-display text-4xl font-extrabold italic">
          ART <span className="text-primary">4.30</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "signin" ? "Đăng nhập thành viên" : "Đăng ký thành viên mới"}
        </p>
      </header>

      <div className="space-y-2">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => {
            void social("google");
          }}
        >
          <GoogleLogo />
          Continue with Google
        </Button>
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> hoặc email{" "}
        <span className="h-px flex-1 bg-border" />
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit();
        }}
      >
        {mode === "signup" && (
          <div className="space-y-1">
            <Label htmlFor="name">Họ và tên</Label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
            />
          </div>
        )}
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="password">Mật khẩu</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
            }}
          />
          {mode === "signin" && (
            <Button
              type="button"
              variant="ghost"
              className="h-auto p-0 text-sm text-primary hover:bg-transparent"
              disabled={busy}
              onClick={() => {
                void requestPasswordReset();
              }}
            >
              Quên mật khẩu?
            </Button>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "signin" ? "Đăng nhập" : "Đăng ký"}
        </Button>
      </form>

      {message !== null && (
        <p role="status" className="rounded-xl bg-secondary p-3 text-sm">
          {message}
        </p>
      )}

      <Button
        type="button"
        variant="ghost"
        className="w-full text-center text-sm text-primary"
        onClick={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setMessage(null);
        }}
      >
        {mode === "signin" ? "Chưa có tài khoản? Đăng ký thành viên" : "Đã có tài khoản? Đăng nhập"}
      </Button>
    </main>
  );
}
