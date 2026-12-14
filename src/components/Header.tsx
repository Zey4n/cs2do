"use client";

import Link from "next/link";
import {
  CheckCircle2,
  ClipboardCopy,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  DEMO_PERSONAS,
  type DemoPersonaId,
} from "@/lib/data/demo-seed";
import {
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  isModerator,
  isUserTrusted,
} from "@/lib/filters";
import type { UserProfile } from "@/types/cs2do";

interface HeaderProps {
  mode: "supabase" | "demo";
  semesterName: string;
  currentUser: UserProfile | null;
  pendingCount: number;
  activePersona?: DemoPersonaId;
  onPersonaChange?: (personaId: DemoPersonaId) => void;
  onResetDemo?: () => void;
  onOpenAddDeadline: () => void;
  onOpenCopyForGc: () => void;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
}

export function Header({
  mode,
  semesterName,
  currentUser,
  pendingCount,
  activePersona = "guest",
  onPersonaChange,
  onResetDemo,
  onOpenAddDeadline,
  onOpenCopyForGc,
  onSignInGoogle,
  onSignOut,
}: HeaderProps) {
  const trusted = isUserTrusted(currentUser);
  const moderator = isModerator(currentUser);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2D9C8] bg-[#FAF5EB]/95 backdrop-blur">
      {mode === "demo" && (
        <div className="border-b border-[#E2D9C8] bg-[#ECE4D5] px-4 py-1.5 text-xs text-[#475467]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#7B1113]" />
              <span className="font-medium text-[#101828]">Demo mode</span>
              <span className="hidden sm:inline">
                · Local browser store active (no Supabase keys configured)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="demo-persona" className="text-[#667085]">
                Persona:
              </label>
              <select
                id="demo-persona"
                value={activePersona}
                onChange={(e) =>
                  onPersonaChange?.(e.target.value as DemoPersonaId)
                }
                className="rounded-md border border-[#D3C7B4] bg-[#FAF5EB] px-2 py-1 text-xs font-medium text-[#101828] focus:border-[#7B1113] focus:outline-none"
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
                  className="inline-flex items-center gap-1 rounded-md border border-[#D3C7B4] bg-[#FAF5EB] px-2 py-1 text-xs font-medium text-[#475467] hover:bg-[#F4EDE1] hover:text-[#101828]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#101828] focus:outline-none"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7B1113] font-mono-tabular text-xs font-semibold text-white">
              CS
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">
                  CS2DO
                </span>
                <span className="rounded-md border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 font-mono-tabular text-[11px] font-medium text-[#475467]">
                  {semesterName}
                </span>
              </div>
              <p className="hidden text-xs text-[#667085] sm:block">
                UP Manila BSCS · StatComp &amp; HI shared deadlines
              </p>
            </div>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCopyForGc}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-sm font-medium text-[#101828] transition hover:bg-[#F4EDE1] focus-visible:outline-2 focus-visible:outline-[#7B1113]"
          >
            <ClipboardCopy className="h-4 w-4 text-[#7B1113]" />
            <span>Copy for GC</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddDeadline}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7B1113] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#610D0F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B1113]"
          >
            <Plus className="h-4 w-4" />
            <span>Add deadline</span>
          </button>

          {moderator && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-sm font-medium text-[#101828] transition hover:bg-[#F4EDE1]"
            >
              <ShieldCheck className="h-4 w-4 text-[#7B1113]" />
              <span>{currentUser?.role === "admin" ? "Admin" : "Moderator"}</span>
              {pendingCount > 0 && (
                <span className="rounded-full bg-[#7B1113] px-1.5 py-0.5 font-mono-tabular text-[11px] font-semibold leading-none text-white">
                  {pendingCount}
                </span>
              )}
            </Link>
          )}

          {currentUser ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] px-2.5 py-1.5">
              <div className="text-right">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#101828]">
                  <span>{currentUser.display_name}</span>
                  {trusted ? (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#ECFDF3] px-1.5 py-0.5 text-[11px] font-medium text-[#14532D]">
                      <CheckCircle2 className="h-3 w-3" />
                      Trusted
                    </span>
                  ) : (
                    <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono-tabular text-[11px] font-medium text-amber-800">
                      {currentUser.prestige_score}/{PRESTIGE_AUTO_APPROVE_THRESHOLD}
                    </span>
                  )}
                </div>
              </div>
              {mode === "supabase" && onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out"
                  className="rounded p-1 text-[#667085] hover:bg-[#FAF5EB] hover:text-[#101828]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : mode === "supabase" && onSignInGoogle ? (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F4EDE1]"
            >
              <LogIn className="h-4 w-4 text-[#475467]" />
              <span>Sign in with UP Mail</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
