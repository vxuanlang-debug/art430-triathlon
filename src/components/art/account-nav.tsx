import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { ClipboardList, Medal, GitCompareArrows, UserRound, Shield } from "lucide-react";
import { accountQuery } from "@/lib/account";
import { Button } from "@/components/ui/button";

export function AccountNav(): ReactElement {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  const { data: account } = useQuery({ ...accountQuery, enabled: ready });
  return (
    <header className="border-b bg-background/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="font-display text-xl font-extrabold italic">
          ART <span className="text-primary">4.30</span>
        </Link>
        <div className="flex items-center gap-1">
          {account !== undefined && account !== null && (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link
                  to="/plan"
                  aria-label="Kế hoạch tập luyện cá nhân"
                  title="Kế hoạch tập luyện cá nhân"
                >
                  <ClipboardList className="size-4" />
                  <span className="hidden lg:inline">Kế hoạch tập luyện cá nhân</span>
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/rankings">
                  <Medal className="size-4" />
                  <span className="hidden sm:inline">Thứ hạng</span>
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/compare">
                  <GitCompareArrows className="size-4" />
                  <span className="hidden sm:inline">So sánh</span>
                </Link>
              </Button>
              {account.isAdmin && (
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/admin">
                    <Shield className="size-4" />
                    <span className="hidden sm:inline">Quản trị</span>
                  </Link>
                </Button>
              )}
            </>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link
              to={account === undefined || account === null ? "/auth" : "/account"}
              aria-label={account === undefined || account === null ? "Đăng nhập" : "Tài khoản"}
            >
              <UserRound className="size-4" />
              <span className="hidden sm:inline">
                {account === undefined || account === null ? "Đăng nhập" : "Tài khoản"}
              </span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
