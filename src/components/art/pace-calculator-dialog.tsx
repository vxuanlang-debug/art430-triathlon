import { useState } from "react";
import type { ReactElement } from "react";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { calculateRacePace } from "@/lib/pace-calculator";

const DISTANCES = [
  { value: 5, label: "5K" },
  { value: 10, label: "10K" },
  { value: 21.1, label: "21.1K" },
  { value: 42.2, label: "42.2K" },
];

function formatTime(seconds: number): string {
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const remainder = rounded % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function formatPace(seconds: number): string {
  return `${formatTime(seconds)}/km`;
}

function formatDistance(distanceKm: number): string {
  return Number.isInteger(distanceKm) ? `${distanceKm}K` : `${distanceKm.toFixed(1)}K`;
}

export function PaceCalculatorDialog(): ReactElement {
  const [open, setOpen] = useState(false);
  const [distance, setDistance] = useState(21.1);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const hasNumericTime = [hours, minutes, seconds].every((part) => /^\d+$/u.test(part));
  const hoursValue = Number(hours);
  const minutesValue = Number(minutes);
  const secondsValue = Number(seconds);
  const validTime =
    hasNumericTime &&
    hoursValue <= 99 &&
    minutesValue < 60 &&
    secondsValue < 60 &&
    hoursValue * 3600 + minutesValue * 60 + secondsValue > 0;
  const targetSeconds = hoursValue * 3600 + minutesValue * 60 + secondsValue;
  const calculation = validTime ? calculateRacePace(distance, targetSeconds) : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Calculator className="size-4" />
          Máy tính Pace &amp; Chiến thuật Race
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Máy tính Pace &amp; Chiến thuật Race</DialogTitle>
          <DialogDescription>
            Nhập cự ly và thời gian mục tiêu để tính pace, splits và các pace tập luyện tham khảo.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="race-distance">Cự ly</Label>
            <select
              id="race-distance"
              value={distance}
              onChange={(event) => {
                setDistance(Number(event.target.value));
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              {DISTANCES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Thời gian mục tiêu</legend>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="target-hours">Giờ</Label>
                <Input
                  id="target-hours"
                  type="number"
                  min={0}
                  max={99}
                  step={1}
                  inputMode="numeric"
                  value={hours}
                  onChange={(event) => {
                    setHours(event.target.value);
                  }}
                  placeholder="0"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="target-minutes">Phút</Label>
                <Input
                  id="target-minutes"
                  type="number"
                  min={0}
                  max={59}
                  step={1}
                  inputMode="numeric"
                  value={minutes}
                  onChange={(event) => {
                    setMinutes(event.target.value);
                  }}
                  placeholder="00"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="target-seconds">Giây</Label>
                <Input
                  id="target-seconds"
                  type="number"
                  min={0}
                  max={59}
                  step={1}
                  inputMode="numeric"
                  value={seconds}
                  onChange={(event) => {
                    setSeconds(event.target.value);
                  }}
                  placeholder="00"
                />
              </div>
            </div>
          </fieldset>
        </div>

        {calculation === null ? (
          <p className="rounded-xl bg-secondary p-3 text-sm text-muted-foreground">
            Nhập thời gian hợp lệ (phút và giây từ 0 đến 59) để xem kết quả.
          </p>
        ) : (
          <div className="space-y-4">
            <section className="rounded-xl border border-primary/30 bg-primary/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Pace trung bình
              </p>
              <p className="font-display text-3xl font-extrabold text-primary">
                {formatPace(calculation.averagePaceSeconds)}
              </p>
            </section>

            <section>
              <h3 className="mb-2 font-display text-lg font-bold">Splits dự kiến</h3>
              <div className="max-h-48 overflow-y-auto rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-secondary">
                    <tr>
                      <th className="p-2 text-left">Mốc</th>
                      <th className="p-2 text-right">Thời gian tích lũy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculation.splits.map((split) => (
                      <tr key={split.distanceKm} className="border-t">
                        <td className="p-2">{formatDistance(split.distanceKm)}</td>
                        <td className="p-2 text-right font-medium tabular-nums">
                          {formatTime(split.cumulativeSeconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h3 className="mb-2 font-display text-lg font-bold">Pace tập luyện tham khảo</h3>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-secondary p-3">
                  <dt className="text-muted-foreground">Easy</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPace(calculation.training.easyMin)} –{" "}
                    {formatPace(calculation.training.easyMax)}
                  </dd>
                </div>
                <div className="rounded-xl bg-secondary p-3">
                  <dt className="text-muted-foreground">Marathon Pace</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPace(calculation.training.marathon)}
                  </dd>
                </div>
                <div className="rounded-xl bg-secondary p-3">
                  <dt className="text-muted-foreground">Tempo</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPace(calculation.training.tempo)}
                  </dd>
                </div>
                <div className="rounded-xl bg-secondary p-3">
                  <dt className="text-muted-foreground">Interval</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPace(calculation.training.interval)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-muted-foreground">
                Các pace tập luyện là ước tính theo công thức Riegel, cần điều chỉnh theo thể trạng
                và hướng dẫn của HLV.
              </p>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
