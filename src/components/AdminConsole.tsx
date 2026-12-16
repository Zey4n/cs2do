"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  deleteCourseAction,
  importAllowlistAction,
  loadCurriculumPresetAction,
  removeAllowlistAction,
  reviewDeadlineAction,
  toggleManualTrustAction,
  updateUserRoleAction,
  upsertCourseAction,
} from "@/app/actions";
import {
  COLOR_TOKEN_STYLES,
  UPM_CURRICULUM_PRESETS,
} from "@/lib/constants/curriculum";
import type { DemoPersonaId, DemoState } from "@/lib/data/demo-seed";
import {
  deleteDemoCourse,
  getActiveDemoUser,
  importDemoAllowlist,
  loadCurriculumPresetIntoDemo,
  loadDemoState,
  projectModerationDeadlines,
  removeDemoAllowlistEntry,
  resetDemoState,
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
  getRoleLabel,
  getTrackLabel,
  isAdmin,
  isModerator,
} from "@/lib/filters";
import type { ColorToken, Track, UserRole } from "@/types/cs2do";
import { DEMO_PERSONAS } from "@/lib/data/demo-seed";

interface AdminConsoleProps {
  initialSnapshot: AdminSnapshot;
}

type AdminTab = "queue" | "courses" | "allowlist";

export function AdminConsole({ initialSnapshot }: AdminConsoleProps) {
  const router = useRouter();
  const isDemo = initialSnapshot.mode === "demo";

  const [demoState, setDemoState] = useState<DemoState | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("queue");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Course form state
  const [courseCode, setCourseCode] = useState("");
  const [courseNickname, setCourseNickname] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseTrack, setCourseTrack] = useState<Track>("both");
  const [courseColor, setCourseColor] = useState<ColorToken>("maroon");
  const [selectedPresetId, setSelectedPresetId] = useState("2y2s");

  // Allowlist form state
  const [rawEmails, setRawEmails] = useState("");
  const [defaultRole, setDefaultRole] = useState<UserRole>("student");
  const [pendingAllowlistRemoval, setPendingAllowlistRemoval] = useState<{
    email: string;
    displayName: string | null;
    isRegistered: boolean;
  } | null>(null);
  const [isRemovingAllowlist, setIsRemovingAllowlist] = useState(false);

  useEffect(() => {
    if (isDemo) {
      setDemoState(loadDemoState());
    }
  }, [isDemo]);

  useEffect(() => {
    if (!pendingAllowlistRemoval) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isRemovingAllowlist) {
        setPendingAllowlistRemoval(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingAllowlistRemoval, isRemovingAllowlist]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const currentUser = useMemo(
    () =>
      isDemo && demoState
        ? getActiveDemoUser(demoState)
        : initialSnapshot.currentUser,
    [isDemo, demoState, initialSnapshot.currentUser]
  );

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

  const pendingItems = useMemo(
    () => moderationDeadlines.filter((d) => d.status === "pending"),
    [moderationDeadlines]
  );

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const profileByEmail = useMemo(
    () => new Map(profiles.map((p) => [p.email.toLowerCase(), p])),
    [profiles]
  );

  const handlePersonaChange = (personaId: DemoPersonaId) => {
    if (!demoState) return;
    setDemoState(switchDemoPersona(demoState, personaId));
  };

  const handleReview = async (
    deadlineId: string,
    decision: "approved" | "rejected"
  ) => {
    if (isDemo && demoState) {
      try {
        const next = reviewDemoDeadline(demoState, deadlineId, decision);
        setDemoState(next);
        showToast(
          decision === "approved"
            ? `Approved (+${PRESTIGE_APPROVE_DELTA} Prestige to author)`
            : `Rejected (${PRESTIGE_REJECT_DELTA} Prestige)`
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Action failed.");
      }
      return;
    }

    const res = await reviewDeadlineAction(deadlineId, decision);
    if (res.ok) {
      showToast(
        decision === "approved" ? "Approved submission" : "Rejected submission"
      );
      router.refresh();
    } else {
      showToast(res.error ?? "Review failed.");
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode.trim() || !courseTitle.trim()) return;

    if (isDemo && demoState) {
      try {
        const next = upsertDemoCourse(demoState, {
          code: courseCode,
          nickname: courseNickname || null,
          title: courseTitle,
          track: courseTrack,
          color_token: courseColor,
        });
        setDemoState(next);
        setCourseCode("");
        setCourseNickname("");
        setCourseTitle("");
        showToast("Course saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Save failed.");
      }
      return;
    }

    const res = await upsertCourseAction({
      semester_id: initialSnapshot.semester.id,
      code: courseCode,
      nickname: courseNickname || null,
      title: courseTitle,
      track: courseTrack,
      color_token: courseColor,
    });
    if (res.ok) {
      setCourseCode("");
      setCourseNickname("");
      setCourseTitle("");
      showToast("Course saved");
      router.refresh();
    } else {
      showToast(res.error ?? "Save failed.");
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (isDemo && demoState) {
      setDemoState(deleteDemoCourse(demoState, id));
      showToast("Course removed");
      return;
    }
    const res = await deleteCourseAction(id);
    if (res.ok) {
      showToast("Course removed");
      router.refresh();
    } else {
      showToast(res.error ?? "Delete failed.");
    }
  };

  const handleLoadPreset = async () => {
    const preset = UPM_CURRICULUM_PRESETS.find(
      (p) => p.id === selectedPresetId
    );
    if (!preset) return;

    const confirmed = window.confirm(
      `Replace this semester's current subjects with "${preset.label}" (${preset.courses.length} major courses)? Any subjects not in this preset will be removed.`
    );
    if (!confirmed) return;

    if (isDemo && demoState) {
      setDemoState(loadCurriculumPresetIntoDemo(demoState, selectedPresetId));
      showToast("Loaded curriculum preset");
      return;
    }
    const res = await loadCurriculumPresetAction(
      initialSnapshot.semester.id,
      selectedPresetId
    );
    if (res.ok) {
      showToast("Loaded curriculum preset");
      router.refresh();
    } else {
      showToast(res.error ?? "Preset import failed.");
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
      showToast(
        `Added ${res.addedCount} email(s)` +
          (res.skipped.length ? ` · Skipped ${res.skipped.length} non-UP` : "")
      );
      return;
    }

    const res = await importAllowlistAction(rawEmails, "both", defaultRole);
    if (res.ok && res.data) {
      setRawEmails("");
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

  const handleToggleTrust = async (profileId: string, currentVal: boolean) => {
    if (isDemo && demoState) {
      setDemoState(toggleDemoManualTrust(demoState, profileId));
      showToast("Updated manual trust status");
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

  const authorized = isModerator(currentUser);

  return (
    <div className="min-h-screen bg-[#F4EDE1]">
      <header className="border-b border-[#E2D9C8] bg-[#FAF5EB]">
        {isDemo && (
          <div className="border-b border-[#E2D9C8] bg-[#ECE4D5] px-4 py-1.5 text-xs text-[#475467]">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#101828]">
                Demo mode · Moderator &amp; Admin Console
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={demoState?.activePersona ?? "block_rep"}
                  onChange={(e) =>
                    handlePersonaChange(e.target.value as DemoPersonaId)
                  }
                  className="rounded-md border border-[#D3C7B4] bg-[#FAF5EB] px-2 py-1 text-xs font-medium text-[#101828]"
                >
                  {DEMO_PERSONAS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setDemoState(resetDemoState());
                    showToast("Demo data reset");
                  }}
                  className="rounded-md border border-[#D3C7B4] bg-[#FAF5EB] px-2 py-1 text-xs font-medium text-[#475467]"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F4EDE1]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Board</span>
            </Link>
            <div>
              <h1 className="flex items-center gap-2 text-base font-bold text-[#101828]">
                <ShieldCheck className="h-4 w-4 text-[#7B1113]" />
                <span>Moderator &amp; Admin Console</span>
              </h1>
              <p className="text-xs text-[#667085]">
                {initialSnapshot.semester.name}
              </p>
            </div>
          </div>

          {currentUser && (
            <span className="rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] px-3 py-1.5 text-xs font-medium text-[#101828]">
              {currentUser.display_name} ({getRoleLabel(currentUser.role)})
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        {!authorized ? (
          <div className="rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-8 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-[#7B1113]" />
            <h2 className="mt-3 text-base font-bold text-[#101828]">
              Moderator access required
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#667085]">
              Only accounts with the <strong>Moderator</strong> or{" "}
              <strong>Admin</strong> role can review anonymous submissions,
              manage courses, or edit the block allowlist.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center rounded-lg bg-[#7B1113] px-4 py-2 text-sm font-medium text-white"
            >
              Return to board
            </Link>
          </div>
        ) : (
          <>
            {/* Admin Tabs */}
            <div className="inline-flex rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-1">
              {(
                [
                  ["queue", `Pending Queue (${pendingItems.length})`],
                  ["courses", `Courses (${courses.length})`],
                  ["allowlist", `Allowlist & Trust (${allowlist.length})`],
                ] as Array<[AdminTab, string]>
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    activeTab === tabId
                      ? "bg-[#7B1113] text-white"
                      : "text-[#475467] hover:text-[#101828]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* TAB 1: PENDING QUEUE */}
            {activeTab === "queue" && (
              <div className="space-y-4">
                {pendingItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D3C7B4] bg-[#FAF5EB] p-10 text-center">
                    <CheckCircle2 className="mx-auto h-7 w-7 text-[#14532D]" />
                    <p className="mt-2 text-sm font-semibold text-[#101828]">
                      Approval queue is clear
                    </p>
                    <p className="mt-1 text-xs text-[#667085]">
                      Submissions from classmates under {PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingItems.map((item) => {
                      const course = item.course_id
                        ? courseById.get(item.course_id)
                        : null;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-4"
                        >
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 font-mono-tabular text-xs font-semibold text-[#101828]">
                                  {course ? course.code : "UPM Calendar"}
                                </span>
                                <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                                  Pending review
                                </span>
                                {item.is_anonymous && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 text-xs font-medium text-[#475467]">
                                    <EyeOff className="h-3 w-3" />
                                    Anonymous publicly
                                  </span>
                                )}
                                <span className="rounded border border-[#E2D9C8] bg-[#FAF5EB] px-2 py-0.5 text-xs text-[#475467]">
                                  {getTrackLabel(item.track)}
                                </span>
                              </div>

                              <h3 className="text-base font-bold text-[#101828]">
                                {item.title}
                              </h3>

                              <div className="font-mono-tabular text-xs text-[#344054]">
                                {formatDeadlineDateSummary(item)}
                                {item.section_label
                                  ? ` · ${item.section_label}`
                                  : ""}
                              </div>

                              {item.description && (
                                <p className="text-xs text-[#475467]">
                                  {item.description}
                                </p>
                              )}

                              <div className="pt-1 text-xs text-[#667085]">
                                Real submitter:{" "}
                                <span className="font-semibold text-[#101828]">
                                  {item.author_display_name}
                                </span>{" "}
                                ({item.author_email}) ·{" "}
                                <span className="font-mono-tabular font-medium text-[#7B1113]">
                                  {item.author_prestige}/
                                  {PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleReview(item.id, "approved")
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#114224]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Approve (+{PRESTIGE_APPROVE_DELTA})</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleReview(item.id, "rejected")
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject ({PRESTIGE_REJECT_DELTA})</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: COURSES */}
            {activeTab === "courses" && (
              <div className="grid gap-5 lg:grid-cols-5">
                <div className="space-y-4 lg:col-span-3">
                  <div className="overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#FAF5EB]">
                    <div className="border-b border-[#E2D9C8] px-4 py-3">
                      <h2 className="text-sm font-semibold text-[#101828]">
                        Active major subjects
                      </h2>
                    </div>
                    <div className="divide-y divide-[#ECE4D5]">
                      {courses.map((c) => {
                        const token = COLOR_TOKEN_STYLES[c.color_token];
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between px-4 py-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded border px-2 py-0.5 font-mono-tabular text-xs font-semibold ${token.badge}`}
                                >
                                  {c.code}
                                </span>
                                {c.nickname && (
                                  <span className="text-xs text-[#667085]">
                                    ({c.nickname})
                                  </span>
                                )}
                                <span className="rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                                  {getTrackLabel(c.track)}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-xs text-[#475467]">
                                {c.title}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCourse(c.id)}
                              aria-label={`Delete ${c.code}`}
                              className="rounded p-1.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-2">
                  <form
                    onSubmit={handleAddCourse}
                    className="space-y-3 rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-4"
                  >
                    <h3 className="text-sm font-semibold text-[#101828]">
                      Add or update major subject
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Code (e.g. CMSC 125)"
                        value={courseCode}
                        onChange={(e) => setCourseCode(e.target.value)}
                        className="rounded-lg border border-[#D3C7B4] px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Nickname (e.g. OS)"
                        value={courseNickname}
                        onChange={(e) => setCourseNickname(e.target.value)}
                        className="rounded-lg border border-[#D3C7B4] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Full course title"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#D3C7B4] px-2.5 py-1.5 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={courseTrack}
                        onChange={(e) =>
                          setCourseTrack(e.target.value as Track)
                        }
                        className="rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-2.5 py-1.5 text-xs"
                      >
                        <option value="both">Both tracks</option>
                        <option value="statcomp">StatComp</option>
                        <option value="hi">HI</option>
                      </select>
                      <select
                        value={courseColor}
                        onChange={(e) =>
                          setCourseColor(e.target.value as ColorToken)
                        }
                        className="rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-2.5 py-1.5 text-xs"
                      >
                        {Object.keys(COLOR_TOKEN_STYLES).map((token) => (
                          <option key={token} value={token}>
                            {token}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#7B1113] px-3 py-2 text-xs font-semibold text-white hover:bg-[#610D0F]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Save subject</span>
                    </button>
                  </form>

                  <div className="space-y-2.5 rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-4">
                    <h3 className="text-sm font-semibold text-[#101828]">
                      Load UPM BSCS Curriculum Preset
                    </h3>
                    <p className="text-xs text-[#667085]">
                      Pre-verified major courses from UP Manila BSCS 2018 &amp; StatComp tracks (no GEs/PEs).
                    </p>
                    <select
                      value={selectedPresetId}
                      onChange={(e) => setSelectedPresetId(e.target.value)}
                      className="w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-2.5 py-1.5 text-xs"
                    >
                      {UPM_CURRICULUM_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleLoadPreset}
                      className="w-full rounded-lg border border-[#D3C7B4] bg-[#F4EDE1] px-3 py-2 text-xs font-semibold text-[#101828] hover:bg-[#ECE4D5]"
                    >
                      Apply curriculum preset
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ALLOWLIST & TRUST */}
            {activeTab === "allowlist" && (
              <div className="space-y-4">
                {!canManageAdminSettings && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                    You can add or remove <strong>User</strong> emails in the allowlist. Only Admins can change member roles or manual trust.
                  </div>
                )}
                <div className="grid gap-5 lg:grid-cols-5">
                  <div className="space-y-4 lg:col-span-3">
                    <div className="overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#FAF5EB]">
                      <div className="border-b border-[#E2D9C8] px-4 py-3">
                        <h2 className="text-sm font-semibold text-[#101828]">
                          Registered block members &amp; Prestige
                        </h2>
                      </div>
                      <div className="divide-y divide-[#ECE4D5]">
                        {profiles.map((p) => (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                          >
                            <div>
                              <div className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
                                <span>{p.display_name}</span>
                                <span className="rounded bg-[#ECE4D5] px-1.5 py-0.5 font-mono-tabular text-[11px] font-medium text-[#344054]">
                                  {p.prestige_score} pts
                                </span>
                              </div>
                              <div className="text-xs text-[#667085]">
                                {p.email}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!canManageAdminSettings}
                                onClick={() =>
                                  handleToggleTrust(p.id, p.manual_trusted)
                                }
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                                  p.manual_trusted
                                    ? "border-emerald-200 bg-[#ECFDF3] text-[#14532D]"
                                    : "border-[#E2D9C8] bg-[#FAF5EB] text-[#475467]"
                                }`}
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>
                                  {p.manual_trusted ? "Manual Trusted" : "Trust"}
                                </span>
                              </button>

                              {p.role === "admin" ? (
                                <span
                                  title="Admin accounts cannot be demoted"
                                  className="inline-flex items-center gap-1 rounded-md border border-[#7B1113]/25 bg-[#FDF2F2] px-2.5 py-1 text-xs font-semibold text-[#7B1113]"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Admin</span>
                                </span>
                              ) : (
                                <select
                                  value={p.role}
                                  disabled={!canManageAdminSettings}
                                  onChange={(e) =>
                                    handleRoleChange(
                                      p.id,
                                      e.target.value as UserRole
                                    )
                                  }
                                  className="rounded-md border border-[#D3C7B4] bg-[#FAF5EB] px-2 py-1 text-xs font-medium text-[#101828] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <option value="student">User</option>
                                  <option value="block_rep">Moderator</option>
                                </select>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#FAF5EB]">
                      <div className="border-b border-[#E2D9C8] px-4 py-3">
                        <h3 className="text-sm font-semibold text-[#101828]">
                          Allowlisted emails ({allowlist.length})
                        </h3>
                      </div>
                      <div className="divide-y divide-[#ECE4D5] text-xs">
                        {allowlist.map((entry) => {
                          const matchedProfile = profileByEmail.get(
                            entry.email.toLowerCase()
                          );
                          const effectiveRole =
                            matchedProfile?.role ?? entry.default_role;
                          const isSelf =
                            entry.email.toLowerCase() ===
                            currentUser?.email.toLowerCase();
                          const canRemoveEntry =
                            !isSelf &&
                            effectiveRole !== "admin" &&
                            (canManageAdminSettings ||
                              (authorized && effectiveRole === "student"));
                          return (
                            <div
                              key={entry.email}
                              className="flex items-center justify-between gap-2 px-4 py-2.5"
                            >
                              <div className="min-w-0">
                                {matchedProfile ? (
                                  <>
                                    <div className="truncate font-semibold text-[#101828]">
                                      {matchedProfile.display_name}
                                    </div>
                                    <div className="truncate font-mono-tabular text-[11px] text-[#667085]">
                                      {entry.email}
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="truncate font-mono-tabular font-medium text-[#101828]">
                                      {entry.email}
                                    </div>
                                    <div className="text-[11px] text-[#98A2B3]">
                                      Not signed in yet
                                    </div>
                                  </>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-2.5">
                                <span className="text-[#667085]">
                                  {getRoleLabel(effectiveRole)}
                                </span>
                                {canRemoveEntry && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingAllowlistRemoval({
                                        email: entry.email,
                                        displayName:
                                          matchedProfile?.display_name ?? null,
                                        isRegistered: Boolean(matchedProfile),
                                      })
                                    }
                                    title={`Remove ${entry.email}`}
                                    aria-label={`Remove ${entry.email}`}
                                    className="rounded p-1 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <form
                    onSubmit={handleImportAllowlist}
                    className="h-fit space-y-3 rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-4 lg:col-span-2"
                  >
                    <h3 className="text-sm font-semibold text-[#101828]">
                      Bulk import block emails
                    </h3>
                    <p className="text-xs text-[#667085]">
                      Paste comma, space, or newline-separated classmate emails
                      (e.g. <code>@up.edu.ph</code>). Invalid formats are skipped.
                    </p>
                    <textarea
                      rows={5}
                      value={rawEmails}
                      onChange={(e) => setRawEmails(e.target.value)}
                      placeholder="student1@up.edu.ph&#10;student2@up.edu.ph"
                      className="w-full rounded-lg border border-[#D3C7B4] p-2.5 font-mono-tabular text-xs"
                    />
                    <select
                      disabled={!canManageAdminSettings}
                      value={canManageAdminSettings ? defaultRole : "student"}
                      onChange={(e) =>
                        setDefaultRole(e.target.value as UserRole)
                      }
                      className="w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-2.5 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="student">Role: User</option>
                      {canManageAdminSettings && (
                        <option value="block_rep">Role: Moderator</option>
                      )}
                    </select>
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-[#7B1113] px-3 py-2 text-xs font-semibold text-white hover:bg-[#610D0F]"
                    >
                      Import to allowlist
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {pendingAllowlistRemoval && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-allowlist-title"
          onClick={() => {
            if (!isRemovingAllowlist) {
              setPendingAllowlistRemoval(null);
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E2D9C8] bg-[#FAF5EB] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="remove-allowlist-title"
              className="text-base font-bold text-[#101828]"
            >
              Remove from allowlist?
            </h2>
            <div className="mt-2.5 rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] px-3 py-2 text-xs">
              {pendingAllowlistRemoval.displayName && (
                <div className="font-semibold text-[#101828]">
                  {pendingAllowlistRemoval.displayName}
                </div>
              )}
              <div className="font-mono-tabular text-[#475467]">
                {pendingAllowlistRemoval.email}
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#475467]">
              Removing this email will revoke sign-in access
              {pendingAllowlistRemoval.isRegistered
                ? " and permanently remove this member from Registered block members & Prestige."
                : "."}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isRemovingAllowlist}
                onClick={() => setPendingAllowlistRemoval(null)}
                className="rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3.5 py-2 text-xs font-semibold text-[#344054] hover:bg-[#F4EDE1] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRemovingAllowlist}
                onClick={confirmRemoveAllowlist}
                className="rounded-lg bg-[#7B1113] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#610D0F] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRemovingAllowlist ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="cs2do-toast-in fixed bottom-5 right-5 z-50 rounded-lg bg-[#101828] px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
