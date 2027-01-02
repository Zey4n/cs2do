"use client";

import { useMemo, useState } from "react";
import { Search, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import { LedgerSelect } from "@/components/LedgerSelect";
import {
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  getRoleLabel,
} from "@/lib/filters";
import {
  filterMemberRows,
  getTrustSource,
  type MemberFilter,
  type MemberRow,
} from "@/lib/members";
import type { UserProfile, UserRole } from "@/types/cs2do";

interface AdminMembersProps {
  rows: MemberRow[];
  currentEmail: string | null;
  /** Admins can change roles and trust; Moderators can only remove Users. */
  isAdmin: boolean;
  onToggleTrust: (profile: UserProfile) => void;
  onChangeRole: (profile: UserProfile, role: UserRole) => void;
  onRemove: (row: MemberRow) => void;
}

const FILTERS: Array<{ id: MemberFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "moderators", label: "Moderators" },
  { id: "not_signed_in", label: "Not signed in" },
];

const TRUSTED_BADGE_CLASS =
  "inline-flex min-h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-forest-hairline bg-forest-tint px-2 py-1 text-xs font-medium text-forest";

function TrustControl({
  profile,
  isAdmin,
  onToggle,
}: {
  profile: UserProfile;
  isAdmin: boolean;
  onToggle: () => void;
}) {
  const source = getTrustSource(profile);

  if (isAdmin && (source === "manual" || source === "none")) {
    const trusted = source === "manual";
    return (
      <button
        type="button"
        aria-pressed={trusted}
        onClick={onToggle}
        title={
          trusted
            ? "Trusted by an Admin. Click to require approval again."
            : "Let their posts skip review"
        }
        className={
          trusted
            ? `${TRUSTED_BADGE_CLASS} transition-opacity hover:opacity-80`
            : "inline-flex min-h-8 items-center gap-1 rounded-[4px] border border-hairline bg-surface-solid px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink"
        }
      >
        <UserCheck className="h-3.5 w-3.5" />
        <span>{trusted ? "Trusted by Admin" : "Trust"}</span>
      </button>
    );
  }

  if (source === "none") {
    return <span className="text-xs text-ink-muted">Needs approval</span>;
  }

  return (
    <span
      title={
        source === "role"
          ? "Admins and Moderators are automatically trusted"
          : source === "prestige"
          ? `Posts skip review at ${PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige`
          : "Trusted by an Admin"
      }
      className={TRUSTED_BADGE_CLASS}
    >
      <UserCheck className="h-3.5 w-3.5" />
      <span>Trusted</span>
    </span>
  );
}

export function AdminMembers({
  rows,
  currentEmail,
  isAdmin,
  onToggleTrust,
  onChangeRole,
  onRemove,
}: AdminMembersProps) {
  const [filter, setFilter] = useState<MemberFilter>("all");
  const [query, setQuery] = useState("");

  const visibleRows = useMemo(
    () => filterMemberRows(rows, filter, query),
    [rows, filter, query]
  );

  return (
    <div className="cs2do-glass-subtle overflow-hidden rounded-[6px] border border-hairline bg-surface">
      <div className="space-y-3 border-b border-hairline bg-subtle px-4 py-3">
        <h2 className="font-serif-display text-base font-semibold text-ink">
          Block members
        </h2>
        <label className="relative block">
          <span className="sr-only">Search members</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email"
            className="w-full rounded-[4px] border border-hairline bg-surface-solid py-2 pl-8 pr-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </label>
        <div
          role="group"
          aria-label="Filter members"
          className="flex flex-wrap gap-1.5"
        >
          {FILTERS.map(({ id, label }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(id)}
                className={`min-h-8 rounded-full border px-3 text-xs font-medium transition-colors active:scale-[0.97] ${
                  active
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-surface text-ink hover:border-hairline-strong hover:bg-hover"
                }`}
              >
                {label}{" "}
                <span className="font-mono-tabular opacity-75">
                  {filterMemberRows(rows, id).length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <p className="px-4 py-6 text-center text-xs text-ink-muted">
          {query.trim()
            ? `No one here matches “${query.trim()}”.`
            : filter === "not_signed_in"
            ? "Everyone on the allowlist has signed in."
            : "No members yet."}
        </p>
      ) : (
        <ul className="divide-y divide-hairline">
          {visibleRows.map((row) => {
            const { profile } = row;
            const name = profile?.display_name ?? row.email;
            const isSelf =
              row.email.toLowerCase() === currentEmail?.toLowerCase();
            const canRemove =
              row.isAllowlisted &&
              !isSelf &&
              row.role !== "admin" &&
              (isAdmin || row.role === "student");
            return (
              <li
                key={row.email.toLowerCase()}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-ink">
                    <span className="truncate">{name}</span>
                    {profile && (
                      <span className="shrink-0 rounded-[4px] border border-hairline bg-rail px-1.5 py-0.5 font-mono-tabular text-[11px] font-medium">
                        {profile.prestige_score} pts
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs text-ink-muted">
                    {profile ? row.email : "Not signed in yet"}
                  </div>
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-2">
                  {profile && (
                    <TrustControl
                      profile={profile}
                      isAdmin={isAdmin}
                      onToggle={() => onToggleTrust(profile)}
                    />
                  )}

                  {row.role === "admin" ? (
                    <span
                      title="Admin accounts cannot be demoted"
                      className="inline-flex min-h-8 items-center gap-1 rounded-[4px] border border-accent-hairline bg-accent-tint px-2.5 py-1 text-xs font-medium text-accent"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Admin</span>
                    </span>
                  ) : profile && isAdmin ? (
                    <div className="w-28 shrink-0">
                      <LedgerSelect
                        ariaLabel={`Role for ${name}`}
                        size="sm"
                        menuMinWidth={128}
                        value={profile.role}
                        onChange={(val) => {
                          if (val !== profile.role) {
                            onChangeRole(profile, val as UserRole);
                          }
                        }}
                        options={[
                          { value: "student", label: "User" },
                          { value: "block_rep", label: "Moderator" },
                        ]}
                      />
                    </div>
                  ) : (
                    <span className="text-xs text-ink-muted">
                      {getRoleLabel(row.role)}
                    </span>
                  )}

                  {canRemove ? (
                    <button
                      type="button"
                      onClick={() => onRemove(row)}
                      title={`Remove ${name}`}
                      aria-label={`Remove ${name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] text-ink-muted transition-colors hover:bg-accent-tint hover:text-accent"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <span aria-hidden="true" className="w-9" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
