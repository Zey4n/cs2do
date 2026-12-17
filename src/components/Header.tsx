"use client";

import Link from "next/link";
import { CS2DOLogo } from "@/components/CS2DOLogo";
import { LedgerSelect } from "@/components/LedgerSelect";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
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
import type { ThemeId, UserProfile } from "@/types/cs2do";

interface HeaderProps {
  mode: "supabase" | "demo";
  currentUser: UserProfile | null;
  activePersona?: DemoPersonaId;
  onPersonaChange?: (personaId: DemoPersonaId) => void;
  onResetDemo?: () => void;
  onOpenMobileNav: () => void;
  desktopSidebarOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
  onOpenAddDeadline: () => void;
  onOpenCopyForGc: () => void;
  onOpenEditProfile?: () => void;
  activeTheme?: ThemeId;
  onSelectTheme?: (theme: ThemeId) => void;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
}

export function Header({
  mode,
  currentUser,
  activePersona = "guest",
  onPersonaChange,
  onResetDemo,
  onOpenMobileNav,
  desktopSidebarOpen = true,
  onToggleDesktopSidebar,
  onOpenAddDeadline,
  onOpenCopyForGc,
  onOpenEditProfile,
  activeTheme = "classic",
  onSelectTheme,
  onSignInGoogle,
  onSignOut,
}: HeaderProps) {
  const trusted = isUserTrusted(currentUser);
  const moderator = isModerator(currentUser);
  const shortName = currentUser ? getGreetingFirstName(currentUser) : null;
  const initial = shortName ? shortName.charAt(0).toUpperCase() : "U";

  return (
    <header className="cs2do-glass sticky top-0 z-30 shrink-0 border-b border-hairline bg-[var(--cs2do-header-bg)]">
      {/* 3px UP Maroon bookmark accent bar */}
      <div className="h-[3px] w-full bg-accent" aria-hidden="true" />

      {mode === "demo" && (
        <div className="border-b border-hairline bg-rail px-4 py-1.5 text-xs text-ink-muted sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-accent" />
              <span className="font-medium text-ink">Demo mode</span>
              <span className="hidden sm:inline">
                · Local browser store active
              </span>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="demo-persona" className="text-ink-muted">
                Persona:
              </label>
              <LedgerSelect
                id="demo-persona"
                ariaLabel="Demo persona"
                size="sm"
                className="w-48 sm:w-64"
                menuMinWidth={240}
                value={activePersona}
                onChange={(val) => onPersonaChange?.(val as DemoPersonaId)}
                options={DEMO_PERSONAS.map((p) => ({
                  value: p.id,
                  label: `${p.label} — ${p.subtitle}`,
                }))}
              />
              {onResetDemo && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  title="Reset demo data"
                  className="inline-flex items-center gap-1 rounded-[4px] border border-hairline bg-surface px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.98]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        {/* Left: Mobile Drawer Button + Desktop Sidebar Toggle + Logo */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open track and subject filters"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.96] lg:hidden"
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
              className="hidden h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96] lg:inline-flex"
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
            onClick={(e) => {
              if (
                e.button === 0 &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.shiftKey &&
                !e.altKey
              ) {
                e.preventDefault();
                window.location.assign("/");
              }
            }}
            className="flex shrink-0 items-center focus:outline-none"
          >
            <CS2DOLogo size="md" />
          </Link>

          <div className="hidden min-w-0 items-center lg:flex">
            <span className="translate-y-[1px] truncate font-mono text-[12px] font-medium tracking-[-0.01em] text-ink-muted">
              <span className="mr-1.5 text-ink-muted/70" aria-hidden="true">
                {"//"}
              </span>
              UP Manila · BSCS
            </span>
          </div>
        </div>

        {/* Right: Copy for Announcement (mods/admins), + Add deadline, User */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {moderator && (
            <button
              type="button"
              onClick={onOpenCopyForGc}
              title="Copy for Announcement"
              aria-label="Copy for Announcement"
              className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-[4px] border border-hairline bg-surface text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98] sm:h-auto sm:w-auto sm:px-3.5 sm:py-1.5"
            >
              <Megaphone className="h-3.5 w-3.5 text-ink-muted" />
              <span className="hidden sm:inline">Copy for Announcement</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddDeadline}
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-accent px-2.5 text-[12.5px] font-medium whitespace-nowrap text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98] sm:h-auto sm:px-3.5 sm:py-1.5 sm:text-[13px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add deadline</span>
          </button>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-hairline sm:block"
          />

          {currentUser ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {onSelectTheme && (
                <div className="hidden lg:inline-flex">
                  <ThemeSwitcher
                    variant="popover"
                    activeTheme={activeTheme}
                    onSelectTheme={onSelectTheme}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={onOpenEditProfile}
                aria-label="Edit Profile & Subjects"
                title={`Edit Profile & Subjects · ${currentUser.display_name} · ${
                  trusted
                    ? "Trusted contributor"
                    : `${currentUser.prestige_score}/${PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige`
                }`}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-hairline bg-rail p-0.5 text-[12.5px] font-medium text-ink transition-colors hover:border-accent/40 hover:bg-surface active:scale-[0.98] sm:py-1 sm:pl-1 sm:pr-3"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent font-mono-tabular text-[11px] font-semibold text-on-accent">
                  {initial}
                </span>
                <span className="hidden max-w-[180px] truncate sm:inline">
                  {shortName}
                </span>
              </button>

              {mode === "supabase" && onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Log out"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-2 text-[12px] font-medium whitespace-nowrap text-ink-muted transition-colors hover:border-accent/40 hover:bg-accent-tint hover:text-accent active:scale-[0.98] sm:h-auto sm:px-3 sm:py-1.5 sm:text-[13px]"
                >
                  <LogOut className="hidden h-3.5 w-3.5 sm:inline-block" />
                  <span>Log out</span>
                </button>
              )}
            </div>
          ) : (
            mode === "supabase" &&
            onSignInGoogle && (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98] sm:px-3.5"
              >
                <LogIn className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
