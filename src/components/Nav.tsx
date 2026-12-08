"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartIcon, ClockIcon, MicIcon, PenIcon, TargetIcon } from "./Icons";
import { StreakChip } from "./StreakBadge";

const LINKS = [
  { href: "/", label: "Fix", Icon: PenIcon },
  { href: "/speak", label: "Speak", Icon: MicIcon },
  { href: "/practice", label: "Practice", Icon: TargetIcon },
  { href: "/mistakes", label: "Progress", Icon: ChartIcon },
  { href: "/history", label: "History", Icon: ClockIcon },
];

function Logo() {
  return (
    <Link href="/" className="flex items-baseline gap-0.5" aria-label="Galti home">
      <span className="text-[1.35rem] font-bold tracking-tight">galti</span>
      <span className="font-hand text-2xl font-bold leading-none text-pen">✓</span>
    </Link>
  );
}

export function Nav() {
  const pathname = usePathname();
  // Words lives under Practice, so highlight Practice there.
  const path = pathname === "/words" ? "/practice" : pathname;
  const active = Math.max(
    0,
    LINKS.findIndex((l) => l.href === path),
  );

  return (
    <>
      {/* Phone: slim app bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur-md lg:hidden">
        <Logo />
        <StreakChip />
      </header>

      {/* Desktop: sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <div className="px-3">
          <Logo />
          <p className="mt-1 text-sm text-muted">Learn from every mistake.</p>
        </div>
        <nav className="relative mt-8 flex flex-col">
          {/* sliding active indicator */}
          <span
            aria-hidden
            className="absolute left-0 top-0 h-11 w-full rounded-xl bg-sunken transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateY(${active * 2.75 + active * 0.25}rem)` }}
          />
          {LINKS.map(({ href, label, Icon }, i) => (
            <Link
              key={href}
              href={href}
              aria-current={i === active ? "page" : undefined}
              className={`relative mb-1 flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors ${
                i === active ? "text-ink" : "text-muted hover:text-ink"
              }`}
            >
              <Icon className={i === active ? "text-pen" : ""} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex items-center justify-between rounded-2xl bg-sunken px-3 py-3">
          <span className="text-sm text-muted">Daily streak</span>
          <StreakChip />
        </div>
      </aside>

      {/* Phone: bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <div className="relative grid grid-cols-5">
          <span
            aria-hidden
            className="absolute top-1.5 h-8 w-[20%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(${active * 100}%)` }}
          >
            <span className="mx-auto block h-8 w-14 rounded-full bg-pen-soft" />
          </span>
          {LINKS.map(({ href, label, Icon }, i) => (
            <Link
              key={href}
              href={href}
              aria-current={i === active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-0.5 pb-2 pt-2 text-[11px] font-medium transition-colors ${
                i === active ? "text-pen" : "text-muted"
              }`}
            >
              <span className="flex h-7 items-center">
                <Icon width={21} height={21} />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
