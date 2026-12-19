import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { BottomNav } from "../components/art/bottom-nav";
import { AccountNav } from "../components/art/account-nav";
import { supabase } from "@/integrations/supabase/client";
import { RaceRegistrationProvider } from "@/components/art/race-registration-provider";
import { YearProvider } from "@/components/art/year-context";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

function hasRecoveryTypeInUrl(): boolean {
  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  return (
    window.location.hash.includes("type=recovery") ||
    new URLSearchParams(window.location.search).get("type") === "recovery" ||
    new URLSearchParams(hash).get("type") === "recovery"
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#0a0a0a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "ART 4.30" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { title: "ART 4.30 — Dashboard CLB chạy bộ" },
      {
        name: "description",
        content: "Bảng xếp hạng Grand Prix, thống kê tuần và hồ sơ VĐV CLB ART 4.30.",
      },
      { property: "og:title", content: "ART 4.30 — Dashboard CLB chạy bộ" },
      {
        property: "og:description",
        content: "Bảng xếp hạng Grand Prix, thống kê tuần và hồ sơ VĐV CLB ART 4.30.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Saira+Condensed:wght@600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAuthPage = pathname === "/auth" || pathname === "/reset-password";
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  // Home page preview: skip the sign-in gate entirely.
  const isHome = pathname === "/";
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/service-worker.js");
    }
  }, []);

  useEffect(() => {
    if (isHome) {
      return;
    }
    let active = true;
    const redirectToAuth = (): void => {
      if (window.location.pathname !== "/auth" && window.location.pathname !== "/reset-password") {
        void router.navigate({ to: "/auth", replace: true });
      }
    };

    void supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) {
          return;
        }
        const signedIn = error === null && data.user !== null;
        setIsAuthenticated(signedIn);
        if (!signedIn) {
          redirectToAuth();
        }
      })
      .catch(() => {
        if (active) {
          setIsAuthenticated(false);
        }
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event !== "INITIAL_SESSION" &&
        event !== "SIGNED_IN" &&
        event !== "SIGNED_OUT" &&
        event !== "TOKEN_REFRESHED" &&
        event !== "USER_UPDATED"
      ) {
        return;
      }
      const signedIn = session?.user !== undefined;
      setIsAuthenticated(signedIn);
      if (!signedIn) {
        redirectToAuth();
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [router, isHome]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      !window.location.pathname.endsWith("/reset-password") &&
      hasRecoveryTypeInUrl()
    ) {
      window.location.replace(
        `${window.location.origin}/reset-password${window.location.search}${window.location.hash}`,
      );
      return;
    }

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        if (!window.location.pathname.endsWith("/reset-password")) {
          void router.navigate({ to: "/reset-password", replace: true });
        }
        return;
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") {
        return;
      }
      queryClient.removeQueries({ queryKey: ["athlete"] });
      queryClient.removeQueries({ queryKey: ["comparison"] });
      queryClient.removeQueries({ queryKey: ["members"] });
      if (event === "SIGNED_OUT") {
        queryClient.removeQueries({ queryKey: ["club"] });
        queryClient.removeQueries({ queryKey: ["club-monthly-trend"] });
      }
      void router.invalidate();
      if (event === "SIGNED_OUT") {
        queryClient.setQueryData(["account"], null);
      } else {
        void queryClient.invalidateQueries();
      }
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <YearProvider>
        <RaceRegistrationProvider>
          {isAuthenticated === true && !isAuthPage && <AccountNav />}
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <div className="pb-[calc(5rem_+_env(safe-area-inset-bottom))]">
            {isAuthPage || isHome || isAuthenticated === true ? (
              <Outlet />
            ) : (
              <main
                role="status"
                className="mx-auto max-w-md px-4 py-10 text-center text-sm text-muted-foreground"
              >
                {isAuthenticated === null
                  ? "Đang kiểm tra đăng nhập..."
                  : "Vui lòng đăng nhập để xem nội dung CLB."}
              </main>
            )}
          </div>
          {isAuthenticated === true && !isAuthPage && <BottomNav />}
        </RaceRegistrationProvider>
      </YearProvider>
    </QueryClientProvider>
  );
}
