"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { AdminMembers } from "@/components/AdminMembers";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LedgerSelect } from "@/components/LedgerSelect";
import { SiteFooter } from "@/components/SiteFooter";
import {
  deleteCourseAction,
  forgetRemovedMemberAction,
  importAllowlistAction,
  loadCurriculumPresetAction,
  removeAllowlistAction,
  restoreRemovedMemberAction,
  reviewDeadlineAction,
  toggleManualTrustAction,
  updateUserRoleAction,
  upsertCourseAction,
} from "@/app/actions";
import {
  COLOR_TOKEN_STYLES,
  UPM_CURRICULUM_PRESETS,
} from "@/lib/constants/curriculum";
import {
  applyThemeToDocument,
  normalizeThemeId,
  resetThemeToDefault,
} from "@/lib/constants/themes";
import { DEMO_PERSONAS, type DemoPersonaId, type DemoState } from "@/lib/data/demo-seed";
import {
  deleteDemoCourse,
  forgetRemovedDemoMember,
  getActiveDemoUser,
  importDemoAllowlist,
  loadCurriculumPresetIntoDemo,
  loadDemoState,
  projectModerationDeadlines,
  removeDemoAllowlistEntry,
  resetDemoState,
  restoreRemovedDemoMember,
  reviewDemoDeadline,
  switchDemoPersona,
  toggleDemoManualTrust,
  updateDemoUserRole,
  upsertDemoCourse,
} from "@/lib/data/demo-store";
import type { AdminSnapshot } from "@/lib/data/server-queries";
import {
  PRESTIGE_APPROVE_DELTA,
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  PRESTIGE_REJECT_DELTA,
  formatDeadlineDateSummary,
  formatEntryTimestamp,
  getRoleLabel,
  getSafeExternalUrl,
  getTrackLabel,
  isAdmin,
  isModerator,
} from "@/lib/filters";
import { useLiveRefresh } from "@/lib/hooks/useLiveRefresh";
import { useMinuteClock } from "@/lib/hooks/useMinuteClock";
import { buildMemberRows, type MemberRow } from "@/lib/members";
import { formatNotificationRelativeTime } from "@/lib/notifications";
import {
  MAX_REJECTION_REASON_LENGTH,
  REJECTION_REASON_PRESETS,
} from "@/lib/submissions";
import type {
  ColorToken,
  Course,
  ModerationDeadline,
  RemovedMember,
  Track,
  UserProfile,
  UserRole,
} from "@/types/cs2do";

export type AdminTab = "queue" | "courses" | "members";

interface AdminConsoleProps {
  initialSnapshot: AdminSnapshot;
  initialTab: AdminTab;
}

const NO_REMOVED_MEMBERS: RemovedMember[] = [];

const normalizeCode = (code: string) =>
  code.trim().replace(/\s+/g, " ").toLowerCase();

export function AdminConsole({
  initialSnapshot,
  initialTab,
}: AdminConsoleProps) {
  const router = useRouter();
  const isDemo = initialSnapshot.mode === "demo";

  const [demoState, setDemoState] = useState<DemoState | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const now = useMinuteClock();
  const announceChange = useLiveRefresh(!isDemo, () => router.refresh());
  // Posts reviewed here leave the queue at once, before the server confirms.
  const [reviewedIds, setReviewedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  // Course form state
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isSavingCourse, setIsSavingCourse] = useState(false);
  const courseCodeRef = useRef<HTMLInputElement>(null);
  const [courseCode, setCourseCode] = useState("");
  const [courseNickname, setCourseNickname] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseTrack, setCourseTrack] = useState<Track>("both");
  const [courseColor, setCourseColor] = useState<ColorToken>("maroon");
  const [selectedPresetId, setSelectedPresetId] = useState("2y2s");
  const [pendingCourseDeletion, setPendingCourseDeletion] =
    useState<Course | null>(null);
  const [isDeletingCourse, setIsDeletingCourse] = useState(false);
  const [pendingRejectItem, setPendingRejectItem] =
    useState<ModerationDeadline | null>(null);
  const [isRejectingItem, setIsRejectingItem] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [pendingPresetLoad, setPendingPresetLoad] = useState<{
    id: string;
    label: string;
    count: number;
  } | null>(null);
  const [isLoadingPreset, setIsLoadingPreset] = useState(false);

  // Allowlist form state
  const [rawEmails, setRawEmails] = useState("");
  // Phones only: the import form stays folded above the member list.
  const [importOpen, setImportOpen] = useState(false);
  const [defaultRole, setDefaultRole] = useState<UserRole>("student");
  const [pendingAllowlistRemoval, setPendingAllowlistRemoval] = useState<{
    email: string;
    displayName: string | null;
    isRegistered: boolean;
  } | null>(null);
  const [isRemovingAllowlist, setIsRemovingAllowlist] = useState(false);
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    profile: UserProfile;
    role: UserRole;
  } | null>(null);
  const [isChangingRole, setIsChangingRole] = useState(false);
  const [pendingForget, setPendingForget] = useState<RemovedMember | null>(
    null
  );
  const [busyRemovedEmail, setBusyRemovedEmail] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isDemo) {
      setDemoState(loadDemoState());
    }
  }, [isDemo]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMsg(null);
    }, 3200);
  };

  const currentUser = useMemo(
    () =>
      isDemo && demoState
        ? getActiveDemoUser(demoState)
        : initialSnapshot.currentUser,
    [isDemo, demoState, initialSnapshot.currentUser]
  );

  useEffect(() => {
    if (currentUser) {
      applyThemeToDocument(normalizeThemeId(currentUser.theme), true);
    } else {
      resetThemeToDefault();
    }
  }, [currentUser]);

  const moderationDeadlines = useMemo(
    () =>
      isDemo && demoState
        ? projectModerationDeadlines(demoState)
        : initialSnapshot.moderationDeadlines,
    [isDemo, demoState, initialSnapshot.moderationDeadlines]
  );

  const courses = useMemo(
    () => (isDemo && demoState ? demoState.courses : initialSnapshot.courses),
    [isDemo, demoState, initialSnapshot.courses]
  );

  const activeCourses = useMemo(
    () => courses.filter((c) => c.is_active),
    [courses]
  );

  const profiles = useMemo(
    () => (isDemo && demoState ? demoState.profiles : initialSnapshot.profiles),
    [isDemo, demoState, initialSnapshot.profiles]
  );

  const allowlist = useMemo(
    () =>
      isDemo && demoState ? demoState.allowlist : initialSnapshot.allowlist,
    [isDemo, demoState, initialSnapshot.allowlist]
  );

  const canManageAdminSettings = isAdmin(currentUser);

  const canUndoRemoval = isDemo || initialSnapshot.removedMembers !== null;
  const removedMembers = useMemo(() => {
    if (!isDemo) return initialSnapshot.removedMembers ?? NO_REMOVED_MEMBERS;
    return (demoState?.removedMembers ?? NO_REMOVED_MEMBERS).filter(
      (m) => canManageAdminSettings || m.role === "student"
    );
  }, [
    isDemo,
    demoState,
    initialSnapshot.removedMembers,
    canManageAdminSettings,
  ]);

  const pendingItems = useMemo(
    () =>
      moderationDeadlines.filter(
        (d) => d.status === "pending" && !reviewedIds.has(d.id)
      ),
    [moderationDeadlines, reviewedIds]
  );

  // Once the server's list no longer has a reviewed post, stop tracking it.
  useEffect(() => {
    setReviewedIds((prev) => {
      const stillListed = moderationDeadlines.filter((d) => prev.has(d.id));
      return stillListed.length === prev.size
        ? prev
        : new Set(stillListed.map((d) => d.id));
    });
  }, [moderationDeadlines]);

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const memberRows = useMemo(
    () => buildMemberRows(profiles, allowlist),
    [profiles, allowlist]
  );

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    // Kept in the address so a refresh or shared link opens the same tab.
    // Replaced, not added, so Back still returns to the board.
    window.history.replaceState(
      null,
      "",
      tab === "queue" ? "/admin" : `/admin?tab=${tab}`
    );
  };

  const handlePersonaChange = (personaId: DemoPersonaId) => {
    if (!demoState) return;
    setDemoState(switchDemoPersona(demoState, personaId));
  };

  const handleReview = async (
    deadlineId: string,
    decision: "approved" | "rejected",
    reason?: string
  ): Promise<boolean> => {
    if (isDemo && demoState) {
      try {
        const next = reviewDemoDeadline(
          demoState,
          deadlineId,
          decision,
          reason
        );
        setDemoState(next);
        showToast(
          decision === "approved"
            ? `Approved (+${PRESTIGE_APPROVE_DELTA} Prestige to author)`
            : `Rejected (${PRESTIGE_REJECT_DELTA} Prestige)`
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Action failed.");
        return false;
      }
    }

    const setReviewed = (reviewed: boolean) =>
      setReviewedIds((prev) => {
        const next = new Set(prev);
        if (reviewed) next.add(deadlineId);
        else next.delete(deadlineId);
        return next;
      });

    // Rejecting keeps its dialog open until saved, so only approving is instant.
    if (decision === "approved") setReviewed(true);
    const res = await reviewDeadlineAction(deadlineId, decision, reason).catch(
      () => ({ ok: false, error: "Couldn't reach the server. Try again." })
    );
    if (res.ok) {
      setReviewed(true);
      showToast(
        decision === "approved" ? "Approved submission" : "Rejected submission"
      );
      announceChange();
      router.refresh();
    } else {
      setReviewed(false);
      showToast(res.error ?? "Review failed.");
    }
    return res.ok;
  };

  const resetCourseForm = () => {
    setEditingCourse(null);
    setCourseCode("");
    setCourseNickname("");
    setCourseTitle("");
    setCourseTrack("both");
    setCourseColor("maroon");
  };

  const handleEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCourseCode(course.code);
    setCourseNickname(course.nickname ?? "");
    setCourseTitle(course.title);
    setCourseTrack(course.track);
    setCourseColor(course.color_token);
    // On phones the form sits below the list, so bring all of it into view.
    courseCodeRef.current?.focus({ preventScroll: true });
    courseCodeRef.current?.form?.scrollIntoView({ block: "nearest" });
  };

  // Saving over another subject's code would replace that subject's details.
  // A removed subject can be added again, which brings it back.
  const courseCodeClash = courses.find(
    (c) =>
      c.id !== editingCourse?.id &&
      (c.is_active || editingCourse !== null) &&
      normalizeCode(c.code) === normalizeCode(courseCode)
  );

  const removedMatch = editingCourse
    ? undefined
    : courses.find(
        (c) =>
          !c.is_active && normalizeCode(c.code) === normalizeCode(courseCode)
      );

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !courseCode.trim() ||
      !courseTitle.trim() ||
      courseCodeClash ||
      isSavingCourse
    ) {
      return;
    }

    const fields = {
      id: editingCourse?.id ?? removedMatch?.id,
      code: courseCode,
      nickname: courseNickname || null,
      title: courseTitle,
      track: courseTrack,
      color_token: courseColor,
    };
    const savedMsg = editingCourse ? "Subject updated" : "Subject added";

    if (isDemo && demoState) {
      try {
        setDemoState(upsertDemoCourse(demoState, fields));
        resetCourseForm();
        showToast(savedMsg);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Save failed.");
      }
      return;
    }

    setIsSavingCourse(true);
    try {
      const res = await upsertCourseAction({
        ...fields,
        semester_id: initialSnapshot.semester.id,
      });
      if (res.ok) {
        resetCourseForm();
        showToast(savedMsg);
        announceChange();
        router.refresh();
      } else {
        showToast(res.error ?? "Save failed.");
      }
    } finally {
      setIsSavingCourse(false);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (isDemo && demoState) {
      setDemoState(deleteDemoCourse(demoState, id));
      showToast("Subject removed");
      return;
    }
    const res = await deleteCourseAction(id);
    if (res.ok) {
      showToast("Subject removed");
      announceChange();
      router.refresh();
    } else {
      showToast(res.error ?? "Remove failed.");
    }
  };

  const confirmDeleteCourse = async () => {
    if (!pendingCourseDeletion || isDeletingCourse) return;
    setIsDeletingCourse(true);
    try {
      await handleDeleteCourse(pendingCourseDeletion.id);
      if (editingCourse?.id === pendingCourseDeletion.id) resetCourseForm();
      setPendingCourseDeletion(null);
    } finally {
      setIsDeletingCourse(false);
    }
  };

  const confirmRejectItem = async () => {
    if (!pendingRejectItem || isRejectingItem) return;
    setIsRejectingItem(true);
    try {
      const saved = await handleReview(
        pendingRejectItem.id,
        "rejected",
        rejectionReason.trim()
      );
      if (saved) setPendingRejectItem(null);
    } finally {
      setIsRejectingItem(false);
    }
  };

  const handleLoadPreset = () => {
    const preset = UPM_CURRICULUM_PRESETS.find(
      (p) => p.id === selectedPresetId
    );
    if (!preset) return;
    setPendingPresetLoad({
      id: preset.id,
      label: preset.label,
      count: preset.courses.length,
    });
  };

  const confirmLoadPreset = async () => {
    if (!pendingPresetLoad || isLoadingPreset) return;
    setIsLoadingPreset(true);
    try {
      if (isDemo && demoState) {
        setDemoState(
          loadCurriculumPresetIntoDemo(demoState, pendingPresetLoad.id)
        );
        showToast("Loaded curriculum preset");
        setPendingPresetLoad(null);
        return;
      }
      const res = await loadCurriculumPresetAction(
        initialSnapshot.semester.id,
        pendingPresetLoad.id
      );
      if (res.ok) {
        showToast("Loaded curriculum preset");
        setPendingPresetLoad(null);
        announceChange();
        router.refresh();
      } else {
        showToast(res.error ?? "Preset import failed.");
      }
    } finally {
      setIsLoadingPreset(false);
    }
  };

  const handleImportAllowlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawEmails.trim()) return;

    if (isDemo && demoState) {
      const res = importDemoAllowlist(
        demoState,
        rawEmails,
        "both",
        defaultRole
      );
      setDemoState(res.nextState);
      setRawEmails("");
      setImportOpen(false);
      showToast(
        `Added ${res.addedCount} email(s)` +
          (res.skipped.length ? ` · Skipped ${res.skipped.length} non-UP` : "")
      );
      return;
    }

    const res = await importAllowlistAction(rawEmails, "both", defaultRole);
    if (res.ok && res.data) {
      setRawEmails("");
      setImportOpen(false);
      showToast(`Added ${res.data.addedCount} email(s)`);
      router.refresh();
    } else {
      showToast(res.error ?? "Import failed.");
    }
  };

  const handleRemoveAllowlist = async (email: string) => {
    if (isDemo && demoState) {
      try {
        setDemoState(removeDemoAllowlistEntry(demoState, email));
        showToast(`Removed ${email}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Remove failed.");
      }
      return;
    }

    const res = await removeAllowlistAction(email);
    if (res.ok) {
      showToast(`Removed ${email}`);
      router.refresh();
    } else {
      showToast(res.error ?? "Remove failed.");
    }
  };

  const confirmRemoveAllowlist = async () => {
    if (!pendingAllowlistRemoval || isRemovingAllowlist) return;
    setIsRemovingAllowlist(true);
    try {
      await handleRemoveAllowlist(pendingAllowlistRemoval.email);
      setPendingAllowlistRemoval(null);
    } finally {
      setIsRemovingAllowlist(false);
    }
  };

  const handleRestoreMember = async (member: RemovedMember) => {
    if (busyRemovedEmail) return;
    const name = member.display_name ?? member.email;
    if (isDemo && demoState) {
      try {
        setDemoState(restoreRemovedDemoMember(demoState, member.email));
        showToast(`${name} is back on the allowlist`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Undo failed.");
      }
      return;
    }

    setBusyRemovedEmail(member.email);
    try {
      const res = await restoreRemovedMemberAction(member.email);
      if (res.ok) {
        showToast(`${name} is back on the allowlist`);
        announceChange();
        router.refresh();
      } else {
        showToast(res.error ?? "Undo failed.");
      }
    } finally {
      setBusyRemovedEmail(null);
    }
  };

  const confirmForgetMember = async () => {
    if (!pendingForget || busyRemovedEmail) return;
    const { email } = pendingForget;
    if (isDemo && demoState) {
      setDemoState(forgetRemovedDemoMember(demoState, email));
      setPendingForget(null);
      showToast("Saved data deleted");
      return;
    }

    setBusyRemovedEmail(email);
    try {
      const res = await forgetRemovedMemberAction(email);
      if (res.ok) {
        setPendingForget(null);
        showToast("Saved data deleted");
        router.refresh();
      } else {
        showToast(res.error ?? "Delete failed.");
      }
    } finally {
      setBusyRemovedEmail(null);
    }
  };

  const handleToggleTrust = async (profileId: string, currentVal: boolean) => {
    if (isDemo && demoState) {
      try {
        setDemoState(toggleDemoManualTrust(demoState, profileId));
        showToast("Updated manual trust status");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Update failed.");
      }
      return;
    }
    const res = await toggleManualTrustAction(profileId, !currentVal);
    if (res.ok) {
      showToast("Updated manual trust status");
      router.refresh();
    } else {
      showToast(res.error ?? "Update failed.");
    }
  };

  const handleRoleChange = async (profileId: string, role: UserRole) => {
    if (isDemo && demoState) {
      setDemoState(updateDemoUserRole(demoState, profileId, role));
      showToast("Updated member role");
      return;
    }
    const res = await updateUserRoleAction(profileId, role);
    if (res.ok) {
      showToast("Updated member role");
      router.refresh();
    } else {
      showToast(res.error ?? "Update failed.");
    }
  };

  const confirmRoleChange = async () => {
    if (!pendingRoleChange || isChangingRole) return;
    setIsChangingRole(true);
    try {
      await handleRoleChange(
        pendingRoleChange.profile.id,
        pendingRoleChange.role
      );
      setPendingRoleChange(null);
    } finally {
      setIsChangingRole(false);
    }
  };

  const handleAskRemoveMember = (row: MemberRow) =>
    setPendingAllowlistRemoval({
      email: row.email,
      displayName: row.profile?.display_name ?? null,
      isRegistered: Boolean(row.profile),
    });

  const authorized = isModerator(currentUser);

  return (
    <div className="cs2do-page-canvas relative z-10 min-h-[var(--cs2do-svh)]">
      <header className="sticky top-0 z-30 border-b border-black/15 bg-accent text-on-accent">
        <div className="h-[3px] w-full bg-forest" aria-hidden="true" />
        {isDemo && (
          <div className="border-b border-hairline bg-rail px-4 py-1.5 text-xs text-ink-muted sm:px-6">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-ink">Demo mode</span>
              <div className="flex items-center gap-2">
                <LedgerSelect
                  ariaLabel="Demo persona"
                  size="sm"
                  className="w-44"
                  menuMinWidth={200}
                  value={demoState?.activePersona ?? "block_rep"}
                  onChange={(val) => handlePersonaChange(val as DemoPersonaId)}
                  options={DEMO_PERSONAS.map((p) => ({
                    value: p.id,
                    label: p.label,
                  }))}
                />
                <button
                  type="button"
                  onClick={() => {
                    setDemoState(resetDemoState());
                    showToast("Demo data reset");
                  }}
                  className="rounded-[4px] border border-hairline bg-surface px-2 py-1 text-xs font-medium text-ink-muted hover:border-hairline-strong hover:bg-hover hover:text-ink"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              aria-label="Back to board"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[4px] border border-white/25 bg-white/10 px-2.5 text-[13px] font-medium text-on-accent transition-colors hover:border-white/40 hover:bg-white/20 active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="max-[359px]:hidden">Board</span>
            </Link>
            <h1 className="font-serif-display truncate text-lg font-semibold sm:text-xl">
              Admin Console
            </h1>
          </div>

          {currentUser && (
            <div
              title={`${currentUser.display_name} · ${getRoleLabel(currentUser.role)}`}
              className="flex min-w-0 shrink-0 items-center gap-2 text-[12.5px] font-medium"
            >
              <span className="hidden max-w-[220px] truncate sm:inline">
                {currentUser.display_name}
              </span>
              <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-1">
                {getRoleLabel(currentUser.role)}
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto min-h-[calc(var(--cs2do-svh)-4rem)] max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        {!authorized ? (
          <div className="cs2do-glass-subtle rounded-[6px] border border-hairline bg-surface p-8 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-accent" />
            <h2 className="font-serif-display mt-3 text-xl font-semibold text-ink">
              Moderator access required
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">
              Only accounts with the <strong>Moderator</strong> or{" "}
              <strong>Admin</strong> role can review anonymous submissions,
              manage courses, or edit the block allowlist.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              Return to board
            </Link>
          </div>
        ) : (
          <>
            {/* Admin Tabs */}
            <LayoutGroup id="admin-tabs">
              <nav
                aria-label="Admin sections"
                className="cs2do-glass-subtle grid grid-cols-3 rounded-[4px] border border-hairline bg-rail p-1 sm:inline-grid"
              >
                {(
                  [
                    ["queue", "Queue", pendingItems.length],
                    ["courses", "Courses", activeCourses.length],
                    ["members", "Members", memberRows.length],
                  ] as Array<[AdminTab, string, number]>
                ).map(([tabId, label, count]) => {
                  const active = activeTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => handleTabChange(tabId)}
                      className={`relative min-h-10 rounded-[2px] px-2 text-[13.5px] sm:min-h-9 sm:px-5 font-medium transition-colors ${
                        active
                          ? "text-on-accent"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {active && (
                        <m.span
                          layoutId="admin-tab-pill"
                          className="pointer-events-none absolute inset-0 rounded-[2px] bg-accent"
                          transition={{ type: "spring", stiffness: 460, damping: 36 }}
                        />
                      )}
                      <span className="relative z-10">
                        {label}{" "}
                        <span className="font-mono-tabular opacity-75">
                          {count}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            </LayoutGroup>

            {/* TAB 1: PENDING QUEUE */}
            {activeTab === "queue" && (
              <div className="space-y-4">
                {pendingItems.length === 0 ? (
                  <div className="cs2do-glass-subtle rounded-[6px] border border-hairline bg-surface p-10 text-center">
                    <CheckCircle2 className="mx-auto h-7 w-7 text-forest" />
                    <p className="font-serif-display mt-2 text-lg font-semibold text-ink">
                      Approval queue is clear
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Submissions from classmates under{" "}
                      {PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige will appear
                      here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {pendingItems.map((item) => {
                        const course = item.course_id
                          ? courseById.get(item.course_id)
                          : null;
                        const token = course
                          ? COLOR_TOKEN_STYLES[course.color_token]
                          : COLOR_TOKEN_STYLES.slate;
                        const referenceUrl = getSafeExternalUrl(
                          item.reference_url
                        );
                        return (
                          <m.div
                            layout="position"
                            key={item.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{
                              duration: 0.2,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="cs2do-glass-subtle rounded-[6px] border border-hairline bg-surface p-4"
                          >
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                              <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-[4px] border px-2 py-0.5 font-mono-tabular text-xs font-medium ${
                                      course
                                        ? token.badge
                                        : "border-forest-hairline bg-forest-tint text-forest"
                                    }`}
                                  >
                                    {course ? course.code : "UPM Calendar"}
                                  </span>
                                  {item.is_anonymous && (
                                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-hairline bg-rail px-2 py-0.5 text-xs font-medium text-ink-muted">
                                      <EyeOff className="h-3 w-3" />
                                      Anonymous on the board
                                    </span>
                                  )}
                                  <span className="rounded-[4px] border border-hairline bg-surface-solid px-2 py-0.5 text-xs text-ink-muted">
                                    {getTrackLabel(item.track)}
                                  </span>
                                </div>

                                <h3 className="text-[15px] font-semibold text-ink">
                                  {item.title}
                                </h3>

                                <div className="font-mono-tabular text-xs text-ink-muted">
                                  {formatDeadlineDateSummary(item)}
                                  {item.section_label
                                    ? ` · ${item.section_label}`
                                    : ""}
                                </div>

                                {item.description && (
                                  <p className="text-xs text-ink-muted">
                                    {item.description}
                                  </p>
                                )}

                                {referenceUrl && (
                                  <a
                                    href={referenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                    <span className="break-all">
                                      {referenceUrl}
                                    </span>
                                  </a>
                                )}

                                {item.possible_duplicates.length > 0 && (
                                  <div className="flex items-start gap-2 rounded-[4px] border border-warning-border bg-warning-bg px-2.5 py-2 text-xs text-warning-ink">
                                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    <div className="min-w-0">
                                      <div className="font-semibold">
                                        Might already be on the board
                                      </div>
                                      <ul>
                                        {item.possible_duplicates.map((dup) => (
                                          <li key={dup.id}>
                                            {dup.title}
                                            {dup.section_label
                                              ? ` · ${dup.section_label}`
                                              : ""}{" "}
                                            ({formatDeadlineDateSummary(dup)})
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                )}

                                <div className="pt-1 text-xs text-ink-muted">
                                  <span
                                    suppressHydrationWarning
                                    title={formatEntryTimestamp(
                                      item.created_at
                                    )}
                                  >
                                    Sent{" "}
                                    {formatNotificationRelativeTime(
                                      item.created_at,
                                      now
                                    ).replace(/^(Just|Yesterday)/, (word) =>
                                      word.toLowerCase()
                                    )}
                                  </span>{" "}
                                  · From{" "}
                                  <span className="font-semibold text-ink">
                                    {item.author_display_name}
                                  </span>{" "}
                                  {item.author_email
                                    ? `(${item.author_email}) `
                                    : ""}
                                  ·{" "}
                                  <span className="font-mono-tabular font-medium text-accent">
                                    {item.author_prestige}/
                                    {PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige
                                  </span>
                                </div>
                              </div>

                              <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReview(item.id, "approved")
                                  }
                                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[4px] bg-forest px-3 sm:min-h-9 text-xs font-medium text-on-forest transition-colors hover:opacity-90"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>
                                    Approve (+{PRESTIGE_APPROVE_DELTA})
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectionReason("");
                                    setPendingRejectItem(item);
                                  }}
                                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[4px] border border-accent-hairline bg-accent-tint px-3 text-xs sm:min-h-9 font-medium text-accent transition-colors hover:bg-accent-tint/80"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>
                                    Reject ({PRESTIGE_REJECT_DELTA})
                                  </span>
                                </button>
                              </div>
                            </div>
                          </m.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: COURSES */}
            {activeTab === "courses" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
                <div className="min-w-0 space-y-4 lg:col-span-3">
                  <div className="cs2do-glass-subtle overflow-hidden rounded-[6px] border border-hairline bg-surface">
                    <div className="border-b border-hairline bg-subtle px-4 py-3">
                      <h2 className="font-serif-display text-base font-semibold text-ink">
                        Active major subjects
                      </h2>
                    </div>
                    <div className="divide-y divide-hairline">
                      {activeCourses.map((c) => {
                        const token = COLOR_TOKEN_STYLES[c.color_token];
                        return (
                          <div
                            key={c.id}
                            className={`flex items-center justify-between gap-2 px-4 py-3 transition-colors ${
                              editingCourse?.id === c.id
                                ? "bg-accent-tint"
                                : "hover:bg-hover"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-[4px] border px-2 py-0.5 font-mono-tabular text-xs font-medium ${token.badge}`}
                                >
                                  {c.code}
                                </span>
                                <span className="rounded-[4px] border border-hairline bg-rail px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                                  {getTrackLabel(c.track)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-ink-muted">
                                {c.title}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditCourse(c)}
                                title={`Edit ${c.code}`}
                                aria-label={`Edit ${c.code}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] text-ink-muted transition-colors hover:bg-rail hover:text-ink"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingCourseDeletion(c)}
                                title={`Remove ${c.code}`}
                                aria-label={`Remove ${c.code}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] text-ink-muted transition-colors hover:bg-accent-tint hover:text-accent"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-2">
                  <form
                    onSubmit={handleSaveCourse}
                    className="scroll-mb-4 scroll-mt-36 cs2do-glass-subtle space-y-3 rounded-[6px] border border-hairline bg-surface p-4"
                  >
                    <h3 className="font-serif-display text-base font-semibold text-ink">
                      {editingCourse
                        ? `Edit ${editingCourse.code}`
                        : "Add major subject"}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        ref={courseCodeRef}
                        type="text"
                        required
                        aria-label="Subject code"
                        placeholder="Code (e.g. CMSC 125)"
                        value={courseCode}
                        onChange={(e) => setCourseCode(e.target.value)}
                        className="rounded-[4px] border border-hairline bg-surface-solid px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                      />
                      <input
                        type="text"
                        aria-label="Nickname"
                        placeholder="Nickname (e.g. OS)"
                        value={courseNickname}
                        onChange={(e) => setCourseNickname(e.target.value)}
                        className="rounded-[4px] border border-hairline bg-surface-solid px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      aria-label="Full course title"
                      placeholder="Full course title"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      className="w-full rounded-[4px] border border-hairline bg-surface-solid px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <LedgerSelect
                        ariaLabel="Course track"
                        size="sm"
                        value={courseTrack}
                        onChange={(val) => setCourseTrack(val as Track)}
                        options={[
                          { value: "both", label: "Both tracks" },
                          { value: "statcomp", label: "StatComp" },
                          { value: "hi", label: "HI" },
                        ]}
                      />
                      <LedgerSelect
                        ariaLabel="Course color"
                        size="sm"
                        value={courseColor}
                        onChange={(val) => setCourseColor(val as ColorToken)}
                        options={(
                          Object.keys(COLOR_TOKEN_STYLES) as ColorToken[]
                        ).map((token) => ({
                          value: token,
                          label: token,
                          dotClassName: COLOR_TOKEN_STYLES[token].dot,
                        }))}
                      />
                    </div>
                    {courseCodeClash && (
                      <div
                        role="alert"
                        className="rounded-[4px] border border-warning-border bg-warning-bg px-2.5 py-2 text-xs text-warning-ink"
                      >
                        {courseCodeClash.is_active ? (
                          <>
                            {courseCodeClash.code} is already on the list.{" "}
                            <button
                              type="button"
                              onClick={() => handleEditCourse(courseCodeClash)}
                              className="font-semibold underline"
                            >
                              Edit it instead
                            </button>
                          </>
                        ) : (
                          `${courseCodeClash.code} belongs to a subject that was removed. To bring it back, add it as a new subject.`
                        )}
                      </div>
                    )}
                    <div className="flex gap-2">
                      {editingCourse && (
                        <button
                          type="button"
                          onClick={resetCourseForm}
                          className="rounded-[4px] border border-hairline bg-surface-solid px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={isSavingCourse || Boolean(courseCodeClash)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-accent px-3 py-2 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {!editingCourse && <Plus className="h-3.5 w-3.5" />}
                        <span>
                          {isSavingCourse
                            ? "Saving..."
                            : editingCourse
                            ? "Save changes"
                            : "Add subject"}
                        </span>
                      </button>
                    </div>
                  </form>

                  <div className="cs2do-glass-subtle space-y-2.5 rounded-[6px] border border-hairline bg-surface p-4">
                    <h3 className="font-serif-display text-base font-semibold text-ink">
                      Load UPM BSCS Curriculum Preset
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Pre-verified major courses from UP Manila BSCS 2018 &amp;
                      StatComp tracks (no GEs/PEs).
                    </p>
                    <LedgerSelect
                      ariaLabel="Curriculum preset"
                      size="sm"
                      value={selectedPresetId}
                      onChange={setSelectedPresetId}
                      options={UPM_CURRICULUM_PRESETS.map((p) => ({
                        value: p.id,
                        label: p.label,
                      }))}
                    />
                    <button
                      type="button"
                      onClick={handleLoadPreset}
                      className="w-full rounded-[4px] border border-hairline bg-rail px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover"
                    >
                      Apply curriculum preset
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MEMBERS */}
            {activeTab === "members" && (
              <div className="space-y-4">
                {!canManageAdminSettings && (
                  <div className="rounded-[4px] border border-warning-border bg-warning-bg px-4 py-3 text-xs text-warning-ink">
                    You can add or remove <strong>User</strong> emails in the
                    allowlist. Only Admins can change member roles or manual
                    trust.
                  </div>
                )}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
                  <div className="min-w-0 space-y-4 lg:col-span-3">
                    <AdminMembers
                      rows={memberRows}
                      currentEmail={currentUser?.email ?? null}
                      isAdmin={canManageAdminSettings}
                      onToggleTrust={(p) =>
                        handleToggleTrust(p.id, p.manual_trusted)
                      }
                      onChangeRole={(profile, role) =>
                        setPendingRoleChange({ profile, role })
                      }
                      onRemove={handleAskRemoveMember}
                    />

                    {removedMembers.length > 0 && (
                      <div className="cs2do-glass-subtle overflow-hidden rounded-[6px] border border-hairline bg-surface">
                        <div className="border-b border-hairline bg-subtle px-4 py-3">
                          <h3 className="font-serif-display text-base font-semibold text-ink">
                            Recently removed ({removedMembers.length})
                          </h3>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            Undo brings back their profile, subjects, done
                            items, and Prestige. Available for 30 days.
                          </p>
                        </div>
                        <ul className="divide-y divide-hairline text-xs">
                          {removedMembers.map((member) => {
                            const name = member.display_name ?? member.email;
                            return (
                              <li
                                key={member.email}
                                className="flex items-center justify-between gap-2 px-4 py-2.5"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-ink">
                                    {name}
                                  </div>
                                  {member.display_name && (
                                    <div className="truncate font-mono-tabular text-[11px] text-ink-muted">
                                      {member.email}
                                    </div>
                                  )}
                                  <div className="text-[11px] text-ink-muted">
                                    Removed{" "}
                                    {formatEntryTimestamp(member.removed_at)}
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busyRemovedEmail !== null}
                                    onClick={() => handleRestoreMember(member)}
                                    aria-label={`Undo removing ${name}`}
                                    className="inline-flex min-h-8 items-center gap-1.5 rounded-[4px] border border-forest-hairline bg-forest-tint px-2.5 font-medium text-forest transition-colors hover:bg-forest-tint/80 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Undo</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyRemovedEmail !== null}
                                    onClick={() => setPendingForget(member)}
                                    title="Delete saved data now"
                                    aria-label={`Delete saved data for ${name}`}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] text-ink-muted hover:bg-accent-tint hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={handleImportAllowlist}
                    className="cs2do-glass-subtle order-first h-fit rounded-[6px] border border-hairline bg-surface lg:order-none lg:col-span-2"
                  >
                    <h2 className="font-serif-display text-base font-semibold text-ink">
                      <button
                        type="button"
                        aria-expanded={importOpen}
                        aria-controls="import-emails"
                        onClick={() => setImportOpen((open) => !open)}
                        className="flex min-h-12 w-full items-center justify-between gap-2 px-4 text-left lg:hidden"
                      >
                        <span>Add classmates</span>
                        <ChevronDown
                          className={`h-4 w-4 text-ink-muted transition-transform ${
                            importOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      <span className="hidden px-4 pt-4 lg:block">
                        Add classmates
                      </span>
                    </h2>
                    <div
                      id="import-emails"
                      className={`space-y-3 px-4 pb-4 lg:block lg:pt-3 ${
                        importOpen ? "" : "hidden"
                      }`}
                    >
                      <p className="text-xs text-ink-muted">
                        Paste comma, space, or newline-separated classmate emails
                        (e.g. <code>@up.edu.ph</code>). Invalid formats are
                        skipped.
                      </p>
                      <textarea
                        rows={5}
                        aria-label="Classmate emails"
                        value={rawEmails}
                        onChange={(e) => setRawEmails(e.target.value)}
                        placeholder="student1@up.edu.ph&#10;student2@up.edu.ph"
                        className="w-full rounded-[4px] border border-hairline bg-surface-solid p-2.5 font-mono-tabular text-xs text-ink focus:border-accent focus:outline-none"
                      />
                      <LedgerSelect
                        ariaLabel="Default allowlist role"
                        size="sm"
                        disabled={!canManageAdminSettings}
                        value={canManageAdminSettings ? defaultRole : "student"}
                        onChange={(val) => setDefaultRole(val as UserRole)}
                        options={
                          canManageAdminSettings
                            ? [
                                { value: "student", label: "Role: User" },
                                { value: "block_rep", label: "Role: Moderator" },
                              ]
                            : [{ value: "student", label: "Role: User" }]
                        }
                      />
                      <button
                        type="submit"
                        className="w-full rounded-[4px] bg-accent px-3 py-2 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
                      >
                        Import to allowlist
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <SiteFooter />

      <ConfirmDialog
        open={Boolean(pendingCourseDeletion)}
        title="Remove this subject?"
        countdownSeconds={5}
        details={
          pendingCourseDeletion ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-[4px] border px-2 py-0.5 font-mono-tabular text-xs font-medium ${
                    COLOR_TOKEN_STYLES[pendingCourseDeletion.color_token].badge
                  }`}
                >
                  {pendingCourseDeletion.code}
                </span>
                <span className="rounded-[4px] border border-hairline bg-surface-solid px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                  {getTrackLabel(pendingCourseDeletion.track)}
                </span>
              </div>
              <div className="font-medium text-ink">
                {pendingCourseDeletion.title}
              </div>
            </div>
          ) : null
        }
        description="It will be hidden from the sidebar and subject lists. Nothing is deleted: adding the same code again brings it back."
        confirmLabel="Remove subject"
        loadingLabel="Removing..."
        busy={isDeletingCourse}
        onCancel={() => {
          if (!isDeletingCourse) setPendingCourseDeletion(null);
        }}
        onConfirm={confirmDeleteCourse}
      />

      <ConfirmDialog
        open={Boolean(pendingRejectItem)}
        title="Reject submission?"
        details={
          pendingRejectItem ? (
            <div className="space-y-0.5">
              <div className="font-semibold text-ink">
                {pendingRejectItem.title}
              </div>
              <div className="font-mono-tabular text-ink-muted">
                {formatDeadlineDateSummary(pendingRejectItem)} ·{" "}
                {pendingRejectItem.author_display_name}
              </div>
            </div>
          ) : null
        }
        description={`The student will see your reason and can fix and repost it. This also applies ${PRESTIGE_REJECT_DELTA} Prestige.`}
        confirmLabel="Reject submission"
        loadingLabel="Rejecting..."
        busy={isRejectingItem}
        confirmDisabled={!rejectionReason.trim()}
        onCancel={() => {
          if (!isRejectingItem) setPendingRejectItem(null);
        }}
        onConfirm={confirmRejectItem}
      >
        <label
          htmlFor="rejection-reason"
          className="block text-xs font-medium text-ink"
        >
          Reason
        </label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {REJECTION_REASON_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={rejectionReason === preset}
              onClick={() => setRejectionReason(preset)}
              className={`min-h-8 rounded-[4px] border px-2.5 text-xs font-medium transition-colors ${
                rejectionReason === preset
                  ? "border-accent bg-accent-tint text-accent"
                  : "border-hairline bg-surface text-ink hover:border-hairline-strong hover:bg-hover"
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        <textarea
          id="rejection-reason"
          rows={2}
          maxLength={MAX_REJECTION_REASON_LENGTH}
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Pick one above or write your own"
          className="mt-2 w-full rounded-[4px] border border-hairline bg-surface-solid px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(pendingPresetLoad)}
        title="Switch active subjects?"
        details={
          pendingPresetLoad ? (
            <div className="font-medium text-ink">
              {pendingPresetLoad.label} ({pendingPresetLoad.count} major courses)
            </div>
          ) : null
        }
        description="Subjects not in this preset will be hidden from the sidebar, while existing deadlines will keep their course labels."
        confirmLabel="Load preset"
        loadingLabel="Loading..."
        busy={isLoadingPreset}
        onCancel={() => {
          if (!isLoadingPreset) setPendingPresetLoad(null);
        }}
        onConfirm={confirmLoadPreset}
      />

      <ConfirmDialog
        open={Boolean(pendingRoleChange)}
        title={
          pendingRoleChange?.role === "block_rep"
            ? "Make them a Moderator?"
            : "Remove Moderator access?"
        }
        details={
          pendingRoleChange ? (
            <div>
              <div className="font-semibold text-ink">
                {pendingRoleChange.profile.display_name}
              </div>
              <div className="font-mono-tabular text-ink-muted">
                {pendingRoleChange.profile.email}
              </div>
            </div>
          ) : null
        }
        description={
          pendingRoleChange?.role === "block_rep"
            ? "They will be able to review posts, see who sent anonymous ones, manage subjects, and add or remove Users."
            : "They will no longer be able to open this page, review posts, or manage subjects and members."
        }
        confirmLabel={
          pendingRoleChange?.role === "block_rep"
            ? "Make Moderator"
            : "Remove access"
        }
        loadingLabel="Saving..."
        busy={isChangingRole}
        onCancel={() => {
          if (!isChangingRole) setPendingRoleChange(null);
        }}
        onConfirm={confirmRoleChange}
      />

      <ConfirmDialog
        open={Boolean(pendingAllowlistRemoval)}
        title="Remove from allowlist?"
        details={
          pendingAllowlistRemoval ? (
            <div>
              {pendingAllowlistRemoval.displayName && (
                <div className="font-semibold text-ink">
                  {pendingAllowlistRemoval.displayName}
                </div>
              )}
              <div className="font-mono-tabular text-ink-muted">
                {pendingAllowlistRemoval.email}
              </div>
            </div>
          ) : null
        }
        description={
          !pendingAllowlistRemoval?.isRegistered
            ? "They will no longer be able to sign in."
            : canUndoRemoval
            ? "They will no longer be able to sign in. Deadlines they posted stay on the board. You can undo this for 30 days under Recently removed."
            : "They will no longer be able to sign in. This also permanently deletes their profile, subjects, done items, and Prestige, and can delete the deadlines they posted. It can't be undone yet."
        }
        confirmLabel="Remove"
        loadingLabel="Removing..."
        busy={isRemovingAllowlist}
        onCancel={() => {
          if (!isRemovingAllowlist) setPendingAllowlistRemoval(null);
        }}
        onConfirm={confirmRemoveAllowlist}
      />

      <ConfirmDialog
        open={Boolean(pendingForget)}
        title="Delete saved data now?"
        details={
          pendingForget ? (
            <div>
              {pendingForget.display_name && (
                <div className="font-semibold text-ink">
                  {pendingForget.display_name}
                </div>
              )}
              <div className="font-mono-tabular text-ink-muted">
                {pendingForget.email}
              </div>
            </div>
          ) : null
        }
        description="This permanently deletes their saved profile, subjects, done items, and Prestige, so the removal can no longer be undone. Deadlines they posted stay on the board."
        confirmLabel="Delete saved data"
        busy={busyRemovedEmail !== null}
        onCancel={() => {
          if (!busyRemovedEmail) setPendingForget(null);
        }}
        onConfirm={confirmForgetMember}
      />

      <AnimatePresence>
        {toastMsg && (
          <m.div
            role="status"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="fixed bottom-5 right-5 z-50 rounded-[4px] border border-hairline bg-ink px-4 py-2.5 text-[13px] font-medium text-on-ink"
          >
            {toastMsg}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
