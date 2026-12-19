import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/account";
import type { Account } from "@/lib/account";
import type { Race } from "@/lib/club-types";
import {
  getRaceId,
  isRaceRegistration,
  mergeRaceRegistrations,
  pendingRaceRegistrations,
  RACE_REGISTRATIONS_STORAGE_KEY,
} from "@/lib/race-registrations";
import type { RaceRegistration } from "@/lib/race-registrations";
import { supabase } from "@/integrations/supabase/client";

type SyncStatus = "checking" | "synced" | "local-only";

interface RaceRegistrationContextValue {
  account: Account | null | undefined;
  registrations: Array<RaceRegistration>;
  syncStatus: SyncStatus;
  syncMessage: string | null;
  storageAvailable: boolean;
  register: (race: Race, distance: string, targetTime: string) => boolean;
  cancel: (raceId: string) => boolean;
}

interface LocalRegistrationRead {
  registrations: Array<RaceRegistration>;
  available: boolean;
}

interface SupabaseRestAuth {
  url: string;
  key: string;
  token: string;
}

const RaceRegistrationContext = createContext<RaceRegistrationContextValue | null>(null);

function readLocalRegistrations(): LocalRegistrationRead {
  if (typeof window === "undefined") {
    return { registrations: [], available: false };
  }
  let stored: string | null;
  try {
    stored = window.localStorage.getItem(RACE_REGISTRATIONS_STORAGE_KEY);
  } catch {
    return { registrations: [], available: false };
  }
  if (stored === null) {
    return { registrations: [], available: true };
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value)
      ? { registrations: value.filter(isRaceRegistration), available: true }
      : { registrations: [], available: false };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { registrations: [], available: false };
    }
    throw error;
  }
}

function writeLocalRegistrations(registrations: Array<RaceRegistration>): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    window.localStorage.setItem(RACE_REGISTRATIONS_STORAGE_KEY, JSON.stringify(registrations));
    return true;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textField(record: Record<string, unknown>, ...keys: Array<string>): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value !== "") {
      return value;
    }
  }
  return "";
}

function parseRemoteRegistration(value: unknown): RaceRegistration | null {
  if (!isRecord(value)) {
    return null;
  }
  const raceId = textField(value, "race_id", "raceId");
  const userId = textField(value, "user_id", "userId");
  if (raceId === "" || userId === "") {
    return null;
  }
  return {
    raceId,
    userId,
    athleteName: textField(value, "athlete_name", "display_name", "athlete_id") || "VĐV",
    avatarUrl: textField(value, "avatar_url", "avatarUrl"),
    distance: textField(value, "distance") || "Không yêu cầu cự ly",
    targetTime: textField(value, "target_time", "targetTime"),
    registeredAt: textField(value, "updated_at", "registered_at", "created_at", "registeredAt"),
  };
}

async function getRestAuth(): Promise<SupabaseRestAuth> {
  if (typeof window === "undefined") {
    throw new Error("Chỉ có thể đồng bộ đăng ký từ trình duyệt đã đăng nhập.");
  }
  const url = String(import.meta.env["VITE_SUPABASE_URL"] ?? "").replace(/\/+$/u, "");
  const key = String(import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "");
  if (url === "" || key === "") {
    throw new Error("Website chưa được cấu hình URL và publishable key của Supabase.");
  }
  const { data, error } = await supabase.auth.getSession();
  if (error !== null) {
    throw new Error("Không lấy được phiên đăng nhập để đồng bộ đăng ký giải.");
  }
  const token = data.session?.access_token ?? "";
  if (token === "") {
    throw new Error("Không tìm thấy phiên đăng nhập Supabase để đồng bộ đăng ký.");
  }
  return { url, key, token };
}

async function remoteFailure(response: Response, operation: string): Promise<Error> {
  const body = await response.text();
  if (response.status === 404 || body.includes("PGRST205")) {
    return new Error(
      "Không tìm thấy bảng public.race_registrations trong project Supabase website đang dùng.",
    );
  }
  if (response.status === 401 || response.status === 403) {
    return new Error(
      "Supabase từ chối quyền truy cập race_registrations. Kiểm tra RLS và policy cho thành viên.",
    );
  }
  if (response.status === 400) {
    return new Error(
      "Cấu trúc bảng race_registrations không khớp dữ liệu đăng ký. Kiểm tra tên và kiểu cột.",
    );
  }
  return new Error(`Không thể ${operation} đăng ký giải trên Supabase (HTTP ${response.status}).`);
}

function restHeaders(auth: SupabaseRestAuth, prefer?: string): Headers {
  const headers = new Headers({
    apikey: auth.key,
    Authorization: `Bearer ${auth.token}`,
    "Content-Type": "application/json",
  });
  if (prefer !== undefined) {
    headers.set("Prefer", prefer);
  }
  return headers;
}

async function loadRemoteRegistrations(): Promise<Array<RaceRegistration>> {
  const auth = await getRestAuth();
  const response = await fetch(`${auth.url}/rest/v1/race_registrations?select=*`, {
    headers: restHeaders(auth),
  });
  if (!response.ok) {
    throw await remoteFailure(response, "tải danh sách");
  }
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new Error("Supabase trả về danh sách đăng ký không hợp lệ.");
  }
  return rows.flatMap((row) => {
    const registration = parseRemoteRegistration(row);
    return registration === null ? [] : [registration];
  });
}

async function saveRemoteRegistration(
  registration: RaceRegistration,
  athleteId: string | null,
): Promise<void> {
  const auth = await getRestAuth();
  const endpoint = `${auth.url}/rest/v1/race_registrations`;
  const conflict = new URLSearchParams({ on_conflict: "race_id,user_id" });
  const fullPayload = {
    race_id: registration.raceId,
    user_id: registration.userId,
    athlete_id: athleteId,
    athlete_name: registration.athleteName,
    avatar_url: registration.avatarUrl,
    distance: registration.distance,
    target_time: registration.targetTime,
    registered_at: registration.registeredAt,
    updated_at: registration.registeredAt,
  };
  const minimalPayload = {
    race_id: registration.raceId,
    user_id: registration.userId,
    athlete_id: athleteId,
    distance: registration.distance,
    target_time: registration.targetTime,
  };
  const request = async (payload: typeof fullPayload | typeof minimalPayload): Promise<Response> =>
    fetch(`${endpoint}?${conflict.toString()}`, {
      method: "POST",
      headers: restHeaders(auth, "resolution=merge-duplicates,return=minimal"),
      body: JSON.stringify(payload),
    });

  let response = await request(fullPayload);
  if (response.ok) {
    return;
  }
  if (response.status !== 400) {
    throw await remoteFailure(response, "lưu");
  }
  response = await request(minimalPayload);
  if (response.ok) {
    return;
  }
  const filters = new URLSearchParams({
    select: "race_id",
    race_id: `eq.${registration.raceId}`,
    user_id: `eq.${registration.userId}`,
  });
  const lookup = await fetch(`${endpoint}?${filters.toString()}`, {
    headers: restHeaders(auth),
  });
  if (!lookup.ok) {
    throw await remoteFailure(lookup, "kiểm tra đăng ký");
  }
  const rows: unknown = await lookup.json();
  const exists = Array.isArray(rows) && rows.length > 0;
  const writeFilters = new URLSearchParams({
    race_id: `eq.${registration.raceId}`,
    user_id: `eq.${registration.userId}`,
  });
  const fallback = await fetch(
    exists ? `${endpoint}?${writeFilters.toString()}` : endpoint,
    {
      method: exists ? "PATCH" : "POST",
      headers: restHeaders(auth, "return=minimal"),
      body: JSON.stringify(minimalPayload),
    },
  );
  if (!fallback.ok) {
    throw await remoteFailure(fallback, "lưu");
  }
}

async function removeRemoteRegistration(raceId: string, userId: string): Promise<void> {
  const auth = await getRestAuth();
  const filters = new URLSearchParams({
    race_id: `eq.${raceId}`,
    user_id: `eq.${userId}`,
  });
  const response = await fetch(`${auth.url}/rest/v1/race_registrations?${filters.toString()}`, {
    method: "DELETE",
    headers: restHeaders(auth, "return=minimal"),
  });
  if (!response.ok) {
    throw await remoteFailure(response, "xóa");
  }
}

export function RaceRegistrationProvider({ children }: { children: ReactNode }): ReactElement {
  const { data: account } = useQuery(accountQuery);
  const [registrations, setRegistrations] = useState<Array<RaceRegistration>>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("checking");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const registrationsRef = useRef<Array<RaceRegistration>>([]);
  const localReady = useRef(false);

  const saveLocal = useCallback((next: Array<RaceRegistration>): void => {
    registrationsRef.current = next;
    setRegistrations(next);
    const available = writeLocalRegistrations(next);
    setStorageAvailable(available);
    if (!available) {
      setSyncStatus("local-only");
      setSyncMessage("Trình duyệt không cho phép lưu đăng ký cục bộ.");
    }
  }, []);

  useEffect(() => {
    const refresh = (): void => {
      const local = readLocalRegistrations();
      registrationsRef.current = local.registrations;
      setRegistrations(local.registrations);
      setStorageAvailable(local.available);
      if (!local.available) {
        setSyncMessage("Không đọc được dữ liệu đăng ký lưu trên thiết bị này.");
      }
      localReady.current = true;
    };
    refresh();
    const onStorage = (event: StorageEvent): void => {
      if (event.key === RACE_REGISTRATIONS_STORAGE_KEY || event.key === null) {
        refresh();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!localReady.current) {
      return;
    }
    let active = true;
    if (account === undefined || account === null) {
      setSyncStatus("local-only");
      setSyncMessage("Cần đăng nhập để đồng bộ danh sách đăng ký với Supabase.");
      return () => {
        active = false;
      };
    }
    setSyncStatus("checking");
    void loadRemoteRegistrations()
      .then(async (remote) => {
        if (!active) {
          return;
        }
        const local = registrationsRef.current;
        const merged = mergeRaceRegistrations(local, remote);
        saveLocal(merged);
        const pending = pendingRaceRegistrations(local, remote, account.userId);
        const syncResults = await Promise.all(
          pending.map(async (registration) => {
            try {
              await saveRemoteRegistration(registration, account.athleteId);
              return null;
            } catch (error) {
              return error instanceof Error
                ? error.message
                : "Không thể đồng bộ đăng ký với Supabase.";
            }
          }),
        );
        if (active) {
          const failure = syncResults.find((message) => message !== null);
          setSyncStatus(failure === undefined ? "synced" : "local-only");
          setSyncMessage(failure ?? null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSyncStatus("local-only");
          setSyncMessage(
            error instanceof Error ? error.message : "Không thể tải đăng ký từ Supabase.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [account, saveLocal]);

  const register = useCallback(
    (race: Race, distance: string, targetTime: string): boolean => {
      if (account === undefined || account === null) {
        return false;
      }
      const raceId = getRaceId(race);
      const registration: RaceRegistration = {
        raceId,
        userId: account.userId,
        athleteName: account.displayName || account.athleteId || "VĐV",
        avatarUrl: account.avatarUrl,
        distance,
        targetTime: targetTime.trim(),
        registeredAt: new Date().toISOString(),
      };
      setSyncStatus("checking");
      setSyncMessage(null);
      saveLocal(
        mergeRaceRegistrations(
          registrationsRef.current.filter(
            (item) => item.raceId !== raceId || item.userId !== account.userId,
          ),
          [registration],
        ),
      );
      void saveRemoteRegistration(registration, account.athleteId)
        .then(() => {
          setSyncStatus("synced");
          setSyncMessage(null);
        })
        .catch((error: unknown) => {
          setSyncStatus("local-only");
          setSyncMessage(
            error instanceof Error ? error.message : "Không thể lưu đăng ký lên Supabase.",
          );
        });
      return true;
    },
    [account, saveLocal],
  );

  const cancel = useCallback(
    (raceId: string): boolean => {
      if (account === undefined || account === null) {
        return false;
      }
      setSyncStatus("checking");
      setSyncMessage(null);
      saveLocal(
        registrationsRef.current.filter(
          (item) => item.raceId !== raceId || item.userId !== account.userId,
        ),
      );
      void removeRemoteRegistration(raceId, account.userId)
        .then(() => {
          setSyncStatus("synced");
          setSyncMessage(null);
        })
        .catch((error: unknown) => {
          setSyncStatus("local-only");
          setSyncMessage(
            error instanceof Error ? error.message : "Không thể xóa đăng ký khỏi Supabase.",
          );
        });
      return true;
    },
    [account, saveLocal],
  );

  const value = useMemo(
    () => ({
      account,
      registrations,
      syncStatus,
      syncMessage,
      storageAvailable,
      register,
      cancel,
    }),
    [account, registrations, syncStatus, syncMessage, storageAvailable, register, cancel],
  );
  return (
    <RaceRegistrationContext.Provider value={value}>{children}</RaceRegistrationContext.Provider>
  );
}

export function useRaceRegistrations(): RaceRegistrationContextValue {
  const context = useContext(RaceRegistrationContext);
  if (context === null) {
    throw new Error("useRaceRegistrations must be used within RaceRegistrationProvider.");
  }
  return context;
}
