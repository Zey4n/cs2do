"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CS2DOLogo } from "@/components/CS2DOLogo";
import {
  ClipboardCopy,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  DEMO_PERSONAS,
  type DemoPersonaId,
} from "@/lib/data/demo-seed";
import {
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  getGreetingFirstName,
  isModerator,
  isUserTrusted,
} from "@/lib/filters";
import type { UserProfile } from "@/types/cs2do";

interface HeaderProps {
  mode: "supabase" | "demo";
  currentUser: UserProfile | null;
  pendingCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activePersona?: DemoPersonaId;
  onPersonaChange?: (personaId: DemoPersonaId) => void;
  onResetDemo?: () => void;
  onOpenMobileNav: () => void;
  desktopSidebarOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
  onOpenAddDeadline: () => void;
  onOpenCopyForGc: () => void;
  onOpenEditProfile?: () => void;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
}

export function Header({
  mode,
  currentUser,
  pendingCount,
  searchQuery,
  onSearchChange,
  activePersona = "guest",
  onPersonaChange,
  onResetDemo,
  onOpenMobileNav,
  desktopSidebarOpen = true,
  onToggleDesktopSidebar,
  onOpenAddDeadline,
  onOpenCopyForGc,
  onOpenEditProfile,
  onSignInGoogle,
  onSignOut,
}: HeaderProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const trusted = isUserTrusted(currentUser);
  const moderator = isModerator(currentUser);
  const shortName = currentUser ? getGreetingFirstName(currentUser) : null;
  const initial = shortName ? shortName.charAt(0).toUpperCase() : "U";

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E1DDD3] bg-[#F8F6F1]/95">
      {/* 3px UP Maroon bookmark accent bar */}
      <div className="h-[3px] w-full bg-[#7B1113]" aria-hidden="true" />

      {mode === "demo" && (
        <div className="border-b border-[#E1DDD3] bg-[#EFECE4] px-4 py-1.5 text-xs text-[#5A626A] sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#7B1113]" />
              <span className="font-medium text-[#171B1F]">Demo mode</span>
              <span className="hidden sm:inline">
                · Local browser store active
              </span>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="demo-persona" className="text-[#5A626A]">
                Persona:
              </label>
              <select
                id="demo-persona"
                value={activePersona}
                onChange={(e) =>
                  onPersonaChange?.(e.target.value as DemoPersonaId)
                }
                className="rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2 py-1 text-xs font-medium text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
              >
                {DEMO_PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.subtitle}
                  </option>
                ))}
              </select>
              {onResetDemo && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  title="Reset demo data"
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2 py-1 text-xs font-medium text-[#5A626A] transition-colors hover:bg-[#F3F0E8] hover:text-[#171B1F]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile Drawer Button + Wordmark + Semester Stamp */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open track and subject filters"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] text-[#171B1F] transition-colors hover:bg-[#F3F0E8] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          {onToggleDesktopSidebar && (
            <button
              type="button"
              onClick={onToggleDesktopSidebar}
              aria-expanded={desktopSidebarOpen}
              aria-label={
                desktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"
              }
              title={desktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              className="hidden h-8 w-8 items-center justify-center rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] text-[#5A626A] transition-colors hover:bg-[#F3F0E8] hover:text-[#171B1F] lg:inline-flex"
            >
              {desktopSidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
          )}

          <Link
            href="/"
            aria-label="CS2DO Home"
            className="flex items-center focus:outline-none"
          >
            <CS2DOLogo size="md" surfaceColor="#F8F6F1" />
          </Link>
        </div>

        {/* Center: Desktop Keyword Search with / shortcut */}
        <div className="hidden max-w-md flex-1 md:block">
          <label className="relative flex items-center">
            <span className="sr-only">Search deadlines, courses, or MP</span>
            <Search
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#5A626A]"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search deadlines, courses, MP1..."
              className="w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] py-1.5 pl-9 pr-10 text-[13.5px] text-[#171B1F] placeholder:text-[#5A626A] transition-colors focus:border-[#7B1113] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2 rounded-[2px] p-0.5 text-[#5A626A] hover:text-[#171B1F]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 rounded-[2px] border border-[#E1DDD3] bg-[#F8F6F1] px-1.5 py-0.5 font-mono-tabular text-[11px] text-[#5A626A]"
              >
                /
              </kbd>
            )}
          </label>
        </div>

        {/* Right: Copy for Announcement, + Add deadline, Moderation, User */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenCopyForGc}
            title="Copy for Announcement"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-[13px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8] sm:px-3"
          >
            <ClipboardCopy className="h-3.5 w-3.5 text-[#5A626A]" />
            <span className="hidden sm:inline">Copy for Announcement</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddDeadline}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#7B1113] px-2.5 py-1.5 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#610D0F] sm:px-3.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add deadline</span>
          </button>

          {moderator && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-[13px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
              title="Moderation Console"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7B1113]" />
              <span className="hidden 2xl:inline">Moderation</span>
              {pendingCount > 0 && (
                <span className="rounded-[2px] bg-[#7B1113] px-1.5 py-0.2 font-mono-tabular text-[11px] font-semibold text-[#FFFFFF]">
                  {pendingCount}
                </span>
              )}
            </Link>
          )}

          {currentUser ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenEditProfile}
                aria-label="Edit Profile & Subjects"
                title={`Edit Profile & Subjects · ${currentUser.display_name} · ${
                  trusted
                    ? "Trusted contributor"
                    : `${currentUser.prestige_score}/${PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige`
                }`}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E1DDD3] bg-[#EFECE4] py-1 pl-1 pr-2.5 text-[12.5px] font-medium text-[#171B1F] transition-colors hover:border-[#7B1113]/40 hover:bg-[#FFFFFF]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7B1113] font-mono-tabular text-[11px] font-semibold text-[#FFFFFF]">
                  {initial}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {shortName}
                </span>
              </button>

              {mode === "supabase" && onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] text-[#5A626A] transition-colors hover:bg-[#F3F0E8] hover:text-[#171B1F]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            mode === "supabase" &&
            onSignInGoogle && (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-[13px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#7B1113]" />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
