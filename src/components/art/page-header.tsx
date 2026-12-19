import type { ReactElement, ReactNode } from "react";
import { useState } from "react";

export function PageHeader({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
}): ReactElement {
  return (
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{kicker}</p>
      <h1 className="font-display text-3xl font-extrabold uppercase leading-none">{title}</h1>
      {children}
    </header>
  );
}

export function AthleteAvatar({
  name,
  avatar,
  size = "size-10",
}: {
  name: string;
  avatar: string;
  size?: string;
}): ReactElement {
  const words = name.trim().split(/\s+/u).filter((word) => word !== "");
  const firstWord = words[0] ?? "";
  const lastWord = words[words.length - 1] ?? "";
  const initials = (
    words.length > 1
      ? `${firstWord.charAt(0)}${lastWord.charAt(0)}`
      : firstWord.slice(0, 2)
  ).toLocaleUpperCase("vi-VN");
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  if (
    (avatar.startsWith("https://") || avatar.startsWith("blob:")) &&
    failedAvatar !== avatar
  ) {
    return (
      <img
        src={avatar}
        alt={name}
        loading="lazy"
        className={`${size} shrink-0 rounded-full object-cover ring-2 ring-border`}
        onError={() => {
          setFailedAvatar(avatar);
        }}
      />
    );
  }
  return (
    <span
      className={`${size} grid shrink-0 place-items-center rounded-full bg-background font-display font-bold text-primary ring-2 ring-primary`}
    >
      {initials || "?"}
    </span>
  );
}
