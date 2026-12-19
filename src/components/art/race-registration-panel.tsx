import { useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronDown, Users } from "lucide-react";
import { AthleteAvatar } from "@/components/art/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getRaceDistances, getRaceId } from "@/lib/race-registrations";
import { findAthleteByIdentifier } from "@/lib/athlete-lookup";
import type { PublicAthlete, Race } from "@/lib/club-types";
import { useRaceRegistrations } from "@/components/art/race-registration-provider";

function registrationIdentity(
  athleteName: string,
  avatarUrl: string,
  athletes: Array<PublicAthlete>,
): { name: string; avatar: string } {
  const athlete = findAthleteByIdentifier(athletes, athleteName);
  return {
    name: athlete?.name ?? athleteName,
    avatar: athlete?.avatar || avatarUrl || "",
  };
}

export function RaceRegistrationPanel({
  race,
  athletes = [],
}: {
  race: Race;
  athletes?: Array<PublicAthlete>;
}): ReactElement {
  const { account, registrations, syncStatus, syncMessage, storageAvailable, register, cancel } =
    useRaceRegistrations();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [selectedDistance, setSelectedDistance] = useState("");
  const [targetTime, setTargetTime] = useState("");
  const raceId = getRaceId(race);
  const distanceOptions = useMemo(() => getRaceDistances(race.distance), [race.distance]);
  const noDistanceRequired =
    distanceOptions.length === 1 && distanceOptions[0] === "Không yêu cầu cự ly";
  const displayDistance = (distance: string): string => {
    return noDistanceRequired && distance === "Chưa công bố"
      ? "Không yêu cầu cự ly"
      : distance;
  };
  const raceRegistrations = useMemo(
    () => registrations.filter((item) => item.raceId === raceId),
    [raceId, registrations],
  );
  const myRegistration = raceRegistrations.find((item) => item.userId === account?.userId);
  const byDistance = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of raceRegistrations) {
      const distance =
        noDistanceRequired && item.distance === "Chưa công bố"
          ? "Không yêu cầu cự ly"
          : item.distance;
      counts.set(distance, (counts.get(distance) ?? 0) + 1);
    }
    return [...counts.entries()];
  }, [noDistanceRequired, raceRegistrations]);

  useEffect(() => {
    if (dialogOpen) {
      setSelectedDistance(myRegistration?.distance ?? distanceOptions[0] ?? "");
      setTargetTime(myRegistration?.targetTime ?? "");
    }
  }, [dialogOpen, distanceOptions, myRegistration?.distance, myRegistration?.targetTime]);

  const handleSave = (): void => {
    if (register(race, selectedDistance, targetTime)) {
      setDialogOpen(false);
    }
  };

  const handleCancel = (): void => {
    if (cancel(raceId)) {
      setDialogOpen(false);
    }
  };

  return (
    <section className="mt-4 rounded-xl border border-primary/20 bg-background/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Đội hình ART 4.30 tham dự
          </p>
          <p className="mt-1 text-sm font-semibold">
            {raceRegistrations.length} VĐV tham gia
          </p>
        </div>
        {account === null ? (
          <Button
            asChild
            variant="outline"
            className="border-[#a3e635] text-[#a3e635] hover:bg-[#a3e635]/10"
          >
            <Link to="/auth">Đăng nhập để tham gia</Link>
          </Button>
        ) : account === undefined ? (
          <Button disabled variant="outline" className="border-[#a3e635]/50">
            Đang kiểm tra…
          </Button>
        ) : (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <Button
              type="button"
              variant="outline"
              className="border-[#a3e635] font-semibold text-[#a3e635] hover:bg-[#a3e635]/10"
              onClick={() => {
                setDialogOpen(true);
              }}
            >
              {myRegistration === undefined ? (
                "Tham gia ngay"
              ) : (
                <>
                  <Check className="mr-1 size-4" />
                  {syncStatus === "synced"
                    ? `Đã đăng ký • ${displayDistance(myRegistration.distance)}`
                    : syncStatus === "checking"
                      ? "Đang đồng bộ..."
                      : "Chưa đồng bộ"}
                </>
              )}
            </Button>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Đăng ký tham gia</DialogTitle>
                <DialogDescription>{race.name}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Cự ly tham dự</legend>
                  <div className="flex flex-wrap gap-2">
                    {distanceOptions.map((distance) => (
                      <button
                        key={distance}
                        type="button"
                        aria-pressed={selectedDistance === distance}
                        className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                          selectedDistance === distance
                            ? "border-[#a3e635] bg-[#a3e635]/15 text-[#a3e635]"
                            : "border-border text-muted-foreground hover:border-primary"
                        }`}
                        onClick={() => {
                          setSelectedDistance(distance);
                        }}
                      >
                        {distance}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="block space-y-2 text-sm font-semibold">
                  Mục tiêu thời gian <span className="font-normal text-muted-foreground">(tùy chọn)</span>
                  <Input
                    value={targetTime}
                    maxLength={60}
                    placeholder="Sub 1:35, Sub 3:30, Hoàn thành…"
                    onChange={(event) => {
                      setTargetTime(event.currentTarget.value);
                    }}
                  />
                </label>
              </div>
              <DialogFooter className="gap-2">
                {myRegistration !== undefined && (
                  <Button type="button" variant="destructive" onClick={handleCancel}>
                    Hủy đăng ký
                  </Button>
                )}
                <Button
                  type="button"
                  className="border border-[#a3e635] bg-[#a3e635] text-black hover:bg-[#a3e635]/90"
                  disabled={selectedDistance === ""}
                  onClick={handleSave}
                >
                  {myRegistration === undefined ? "Xác nhận tham gia" : "Lưu thay đổi"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {raceRegistrations.length > 0 ? (
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex -space-x-2">
              {raceRegistrations.slice(0, 6).map((item) => (
                <RegistrationAvatar
                  key={`${item.userId}-${item.raceId}`}
                  name={item.athleteName}
                  avatar={item.avatarUrl}
                  athletes={athletes}
                />
              ))}
              {raceRegistrations.length > 6 && (
                <span className="grid size-8 place-items-center rounded-full bg-secondary text-[10px] font-bold ring-2 ring-background">
                  +{raceRegistrations.length - 6}
                </span>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-1.5">
              {byDistance.map(([distance, count]) => (
                <span
                  key={distance}
                  className="rounded-full border border-primary/20 bg-primary/5 px-2 py-1 text-[10px] font-semibold"
                >
                  {distance}: {count} VĐV
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
            onClick={() => {
              setExpanded((value) => !value);
            }}
          >
            <Users className="size-3.5" />
            {expanded ? "Ẩn danh sách" : "Xem danh sách tham gia"}
            <ChevronDown className={`size-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
          {expanded && (
            <ul className="space-y-2 border-t pt-2">
              {raceRegistrations.map((item) => (
                <li
                  key={`${item.userId}-${item.raceId}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <RegistrationAvatar
                      name={item.athleteName}
                      avatar={item.avatarUrl}
                      athletes={athletes}
                      size="size-7"
                    />
                    <span className="truncate">
                      {registrationIdentity(item.athleteName, item.avatarUrl, athletes).name}
                    </span>
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {item.distance}
                    {item.targetTime !== "" ? ` · ${item.targetTime}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Chưa có VĐV đăng ký giải này.</p>
      )}
      {!storageAvailable ? (
        <p className="mt-2 text-[10px] text-destructive">
          Trình duyệt không cho phép lưu đăng ký cục bộ.
        </p>
      ) : syncStatus === "local-only" ? (
        <p className="mt-2 text-[10px] text-muted-foreground">
          {syncMessage ??
            "Chỉ lưu trên thiết bị này; VĐV khác chưa thấy đăng ký. Cần bật đồng bộ Supabase."}
        </p>
      ) : syncStatus === "synced" && raceRegistrations.length > 0 ? (
        <p className="mt-2 text-[10px] text-primary">
          Đã đồng bộ Supabase; các VĐV đăng nhập có thể thấy danh sách này.
        </p>
      ) : null}
    </section>
  );
}

function RegistrationAvatar({
  name,
  avatar,
  athletes,
  size = "size-8",
}: {
  name: string;
  avatar: string;
  athletes: Array<PublicAthlete>;
  size?: string;
}): ReactElement {
  const identity = registrationIdentity(name, avatar, athletes);
  return <AthleteAvatar name={identity.name} avatar={identity.avatar} size={size} />;
}
