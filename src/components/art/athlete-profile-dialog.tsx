import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { athleteBadges } from "@/lib/athlete-badges";
import type { AthleteProfileData } from "@/lib/athlete-profile-data";
import { AthleteBadgeList } from "@/components/art/athlete-badge-list";
import { AthleteAvatar } from "@/components/art/page-header";
import { AthleteMonthlyVolumeChart } from "@/components/art/athlete-monthly-volume-chart";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function formatKm(value: number): string {
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`;
}

function AthleteProfileSummary({
  athlete,
  canViewFullProfile,
  rankingsError,
  avatarError,
  open,
}: {
  athlete: AthleteProfileData;
  canViewFullProfile: boolean;
  rankingsError: boolean;
  avatarError: boolean;
  open: boolean;
}): ReactElement {
  const prs = [
    { label: "5K", value: athlete.pr5k },
    { label: "10K", value: athlete.pr10k },
    { label: "21.1K", value: athlete.prHm },
    { label: "42.2K", value: athlete.prFm },
    { label: "Bơi 100 m", value: athlete.bestSwim100 },
    { label: "Đạp 1 km", value: athlete.bestRide1k },
  ];
  const badges = athleteBadges({
    pr5k: athlete.pr5k,
    pr10k: athlete.pr10k,
    prHm: athlete.prHm,
    prFm: athlete.prFm,
    ytdRunKm: athlete.run.ytd,
    gpRun: athlete.gpRun,
    gpBike: athlete.gpBike,
    gpSwim: athlete.gpSwim,
  });
  const weekly = [
    { label: "Chạy", value: athlete.run.thisWeek },
    { label: "Đạp", value: athlete.ride.thisWeek },
    { label: "Bơi", value: athlete.swim.thisWeek },
  ];
  const ytd = [
    { label: "Chạy", value: athlete.run.ytd },
    { label: "Đạp", value: athlete.ride.ytd },
    { label: "Bơi", value: athlete.swim.ytd },
  ];

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <AthleteAvatar name={athlete.name} avatar={athlete.avatar} size="size-16" />
        <div className="min-w-0">
          <h3 className="break-words font-display text-2xl font-extrabold">{athlete.name}</h3>
          <p className="text-sm text-muted-foreground">{athlete.gender}</p>
          {athlete.rank > 0 && (
            <p className="mt-1 inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Hạng {athlete.rank} · {athlete.rankLabel}
            </p>
          )}
        </div>
      </header>

      <section>
        <h3 className="mb-2 font-display text-lg font-bold uppercase">Grand Prix X3</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Tổng điểm", value: athlete.gpTotal },
            { label: "Chạy", value: athlete.gpRun },
            { label: "Đạp", value: athlete.gpBike },
            { label: "Bơi", value: athlete.gpSwim },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border bg-card p-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-lg font-bold uppercase">Thành tích PR</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {prs.map((pr) => (
            <div key={pr.label} className="rounded-xl border bg-card p-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                {pr.label}
              </p>
              <p className="mt-1 break-words font-display text-lg font-bold tabular-nums">
                {pr.value === "" ? "--:--" : pr.value}
              </p>
            </div>
          ))}
        </div>
        {rankingsError && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            Không tải được dữ liệu PR. Vui lòng thử lại sau.
          </p>
        )}
        {!canViewFullProfile && !rankingsError && (
          <p className="mt-2 text-xs text-muted-foreground">
            Thành tích PR chỉ hiển thị với thành viên đã được duyệt.
          </p>
        )}
        {avatarError && (
          <p role="status" className="mt-2 text-xs text-muted-foreground">
            Đã tải thành tích; ảnh đại diện chưa tải được.
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-display text-lg font-bold uppercase">Khối lượng tuần này</h3>
        <div className="grid grid-cols-3 gap-2">
          {weekly.map((item) => (
            <div key={item.label} className="rounded-xl bg-secondary p-3 text-center">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="font-display text-lg font-bold tabular-nums">
                {formatKm(item.value)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-lg font-bold uppercase">
          Lũy kế năm (YTD) · km
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {ytd.map((item) => (
            <div key={item.label} className="rounded-xl bg-secondary p-3 text-center">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="font-display text-lg font-bold tabular-nums">
                {formatKm(item.value)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-lg font-bold uppercase">Huy hiệu thành tích</h3>
        <AthleteBadgeList badges={badges} />
      </section>
      {open && <AthleteMonthlyVolumeChart athleteId={athlete.id} />}
    </div>
  );
}

export function AthleteProfileDialog({
  athlete,
  canViewFullProfile,
  rankingsError,
  avatarError,
  open,
  onOpenChange,
}: {
  athlete: AthleteProfileData | null;
  canViewFullProfile: boolean;
  rankingsError: boolean;
  avatarError: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Hồ sơ VĐV</DialogTitle>
          <DialogDescription>
            Thành tích và khối lượng tập được tổng hợp từ dữ liệu CLB hiện có.
          </DialogDescription>
        </DialogHeader>
        {athlete === null ? (
          <p className="text-sm text-muted-foreground">Chưa có dữ liệu VĐV được chọn.</p>
        ) : (
          <AthleteProfileSummary
            athlete={athlete}
            canViewFullProfile={canViewFullProfile}
            rankingsError={rankingsError}
            avatarError={avatarError}
            open={open}
          />
        )}
        {canViewFullProfile && athlete !== null && (
          <DialogFooter>
            <Button asChild variant="outline">
              <Link to="/athletes/$athleteId" params={{ athleteId: athlete.id }}>
                Mở hồ sơ đầy đủ
              </Link>
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
