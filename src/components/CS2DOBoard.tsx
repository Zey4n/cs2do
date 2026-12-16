"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import { AlertTriangle, ShieldCheck, UserCog, X } from "lucide-react";
import {
  createDeadlineAction,
  deleteDeadlineAction,
  saveOnboardingAction,
  updateDeadlineAction,
} from "@/app/actions";
import { AddDeadlineModal } from "@/components/AddDeadlineModal";
import { CalendarView } from "@/components/CalendarView";
import { CopyForGcDrawer } from "@/components/CopyForGcDrawer";
import { DeadlineDetailSheet } from "@/components/DeadlineDetailSheet";
import { FilterBar } from "@/components/FilterBar";
import { Header } from "@/components/Header";
import { LedgerSidebar } from "@/components/LedgerSidebar";
import { ListView } from "@/components/ListView";
import { LiveDateplate } from "@/components/LiveDateplate";
import { OnboardingModal } from "@/components/OnboardingModal";
import type { DemoPersonaId, DemoState } from "@/lib/data/demo-seed";
import {
  createDemoDeadline,
  deleteDemoDeadline,
  getActiveDemoUser,
  getDemoUserCourses,
  loadDemoState,
  projectPublicDeadlines,
  resetDemoState,
  saveDemoOnboarding,
  switchDemoPersona,
  updateDemoDeadline,
} from "@/lib/data/demo-store";
import {
  filterCoursesForTab,
  filterDeadlines,
  getGreetingFirstName,
  groupDeadlinesByUrgency,
  isModerator,
} from "@/lib/filters";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CategoryFilter,
  CreateDeadlineInput,
  DataStoreSnapshot,
  GcTrackScope,
  PublicDeadline,
  SaveOnboardingInput,
  TrackTab,
  ViewMode,
} from "@/types/cs2do";

interface CS2DOBoardProps {
  initialSnapshot: DataStoreSnapshot;
}

const TRACK_STORAGE_KEY = "cs2do_track_tab";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_failed: "Google sign-in could not be completed. Please try again.",
  domain_not_allowed:
    "Sign-in is restricted to UP Mail (@up.edu.ph) accounts.",
  not_allowlisted:
    "This account doesn't have sign-in access yet. Please make sure you're using your UP Mail (@up.edu.ph), or contact an Admin or Moderator to request access.",
};

const TRACK_HEADINGS: Record<TrackTab, string> = {
  my: "My Subjects",
  all: "All Tracks",
  statcomp: "Statistical Computing",
  hi: "Health Informatics",
};

export function CS2DOBoard({ initialSnapshot }: CS2DOBoardProps) {
  const router = useRouter();
  const isDemo = initialSnapshot.mode === "demo";

  const [demoState, setDemoState] = useState<DemoState | null>(null);
  const [trackTab, setTrackTab] = useState<TrackTab>(() =>
    initialSnapshot.currentUser && initialSnapshot.userCourses.length > 0
      ? "my"
      : "all"
  );
  const [sharedOnly, setSharedOnly] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | "all">("all");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("exams_deadlines");
  const [includeUpmCalendar, setIncludeUpmCalendar] = useState(false);
  const [includeHolidays, setIncludeHolidays] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  const [selectedDeadline, setSelectedDeadline] =
    useState<PublicDeadline | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState<PublicDeadline | null>(
    null
  );
  const [gcDrawerOpen, setGcDrawerOpen] = useState(false);
  const [manualOnboardingOpen, setManualOnboardingOpen] = useState(false);
  const [dismissedOnboardingForUserId, setDismissedOnboardingForUserId] =
    useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [authBanner, setAuthBanner] = useState<string | null>(
    initialSnapshot.authError
      ? AUTH_ERROR_MESSAGES[initialSnapshot.authError] ??
          "Sign-in was blocked."
      : null
  );

  useEffect(() => {
    try {
      const savedTrack = window.localStorage.getItem(TRACK_STORAGE_KEY);
      if (
        savedTrack === "my" ||
        savedTrack === "all" ||
        savedTrack === "statcomp" ||
        savedTrack === "hi"
      ) {
        if (
          savedTrack === "my" &&
          !(initialSnapshot.currentUser && initialSnapshot.userCourses.length > 0) &&
          !isDemo
        ) {
          setTrackTab("all");
        } else {
          setTrackTab(savedTrack);
        }
      }
    } catch {
      // ignore
    }

    if (isDemo) {
      setDemoState(loadDemoState());
    }
  }, [isDemo, initialSnapshot.currentUser, initialSnapshot.userCourses.length]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const activeCourses = useMemo(
    () => (isDemo && demoState ? demoState.courses : initialSnapshot.courses),
    [isDemo, demoState, initialSnapshot.courses]
  );

  const activeDeadlines = useMemo(
    () =>
      isDemo && demoState
        ? projectPublicDeadlines(demoState)
        : initialSnapshot.publicDeadlines,
    [isDemo, demoState, initialSnapshot.publicDeadlines]
  );

  const currentUser = useMemo(
    () =>
      isDemo && demoState
        ? getActiveDemoUser(demoState)
        : initialSnapshot.currentUser,
    [isDemo, demoState, initialSnapshot.currentUser]
  );

  const activeUserCourses = useMemo(
    () =>
      isDemo && demoState
        ? getDemoUserCourses(demoState, currentUser?.id)
        : initialSnapshot.userCourses,
    [isDemo, demoState, currentUser?.id, initialSnapshot.userCourses]
  );

  const hasMySubjects = Boolean(currentUser && activeUserCourses.length > 0);
  const enrolledCourseIds = useMemo(
    () => new Set(activeUserCourses.map((uc) => uc.course_id)),
    [activeUserCourses]
  );

  const needsOnboarding = Boolean(
    currentUser &&
      currentUser.onboarding_semester_id !== initialSnapshot.semester.id
  );
  const onboardingOpen =
    manualOnboardingOpen ||
    (needsOnboarding && dismissedOnboardingForUserId !== currentUser?.id);

  const effectiveTrackTab: TrackTab =
    trackTab === "my" && !hasMySubjects ? "all" : trackTab;

  const pendingCount = useMemo(
    () =>
      isDemo && demoState
        ? demoState.deadlines.filter((d) => d.status === "pending").length
        : initialSnapshot.pendingCount,
    [isDemo, demoState, initialSnapshot.pendingCount]
  );
  const moderator = isModerator(currentUser);

  const visibleCourses = useMemo(
    () =>
      filterCoursesForTab(
        activeCourses,
        effectiveTrackTab,
        sharedOnly,
        activeUserCourses
      ),
    [activeCourses, effectiveTrackTab, sharedOnly, activeUserCourses]
  );

  const myActiveSubjectsCount = useMemo(
    () =>
      filterCoursesForTab(activeCourses, "my", false, activeUserCourses).length,
    [activeCourses, activeUserCourses]
  );

  const visibleDeadlines = useMemo(
    () =>
      filterDeadlines(
        activeDeadlines,
        activeCourses,
        {
          trackTab: effectiveTrackTab,
          sharedOnly,
          courseId: selectedCourseId,
          category: selectedCategory,
          searchQuery: "",
          includeUpmCalendar,
          includeHolidays,
        },
        activeUserCourses
      ),
    [
      activeDeadlines,
      activeCourses,
      effectiveTrackTab,
      sharedOnly,
      selectedCourseId,
      selectedCategory,
      includeUpmCalendar,
      includeHolidays,
      activeUserCourses,
    ]
  );

  const mastheadSummary = useMemo(() => {
    const grouped = groupDeadlinesByUrgency(visibleDeadlines);
    const dueThisWeek = grouped
      .filter(
        (g) => g.bucket === "Urgent / Today" || g.bucket === "This Week"
      )
      .reduce((acc, g) => acc + g.items.length, 0);
    const upcomingExams = visibleDeadlines.filter(
      (d) => d.category === "exam"
    ).length;

    return `${dueThisWeek} due this week · ${upcomingExams} upcoming ${
      upcomingExams === 1 ? "exam" : "exams"
    } · ${visibleDeadlines.length} total ${
      visibleDeadlines.length === 1 ? "task" : "tasks"
    } left`;
  }, [visibleDeadlines]);

  const selectedCourseObj = useMemo(
    () =>
      selectedCourseId !== "all"
        ? activeCourses.find((c) => c.id === selectedCourseId) ?? null
        : null,
    [selectedCourseId, activeCourses]
  );

  const handleTrackTabChange = (nextTab: TrackTab) => {
    setTrackTab(nextTab);
    setSelectedCourseId("all");
    if (nextTab !== "all") setSharedOnly(false);
    try {
      window.localStorage.setItem(TRACK_STORAGE_KEY, nextTab);
    } catch {
      // ignore
    }
  };

  const handlePersonaChange = (personaId: DemoPersonaId) => {
    if (!demoState) return;
    const next = switchDemoPersona(demoState, personaId);
    setDemoState(next);
    setDismissedOnboardingForUserId(null);
    showToast("Switched demo persona");
  };

  const handleSaveOnboarding = async (
    input: SaveOnboardingInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (isDemo && demoState) {
      try {
        const next = saveDemoOnboarding(demoState, input);
        setDemoState(next);
        handleTrackTabChange("my");
        showToast(
          `Saved ${input.enrollments.length} subjects for ${input.first_name}`
        );
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unable to save.",
        };
      }
    }

    const res = await saveOnboardingAction(input);
    if (res.ok) {
      handleTrackTabChange("my");
      showToast(`Saved ${input.enrollments.length} subjects`);
      router.refresh();
    }
    return res;
  };

  const handleResetDemo = () => {
    const next = resetDemoState();
    setDemoState(next);
    showToast("Demo data reset to initial 2nd Sem state");
  };

  const handleSignInGoogle = () => {
    window.location.assign("/auth/google");
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.refresh();
  };

  const handleSaveDeadline = async (
    input: CreateDeadlineInput,
    editingId?: string
  ): Promise<{ ok: boolean; error?: string; status?: string }> => {
    if (isDemo && demoState) {
      try {
        if (editingId) {
          const next = updateDemoDeadline(demoState, editingId, input);
          setDemoState(next);
          showToast("Deadline updated");
          return { ok: true };
        }
        const { nextState, created } = createDemoDeadline(demoState, input);
        setDemoState(nextState);
        showToast(
          created.status === "approved"
            ? "Deadline published to board"
            : "Submitted for Moderator approval"
        );
        return { ok: true, status: created.status };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unable to save deadline.",
        };
      }
    }

    if (editingId) {
      const res = await updateDeadlineAction(editingId, input);
      if (res.ok) {
        showToast("Deadline updated");
        router.refresh();
      }
      return res;
    }

    const res = await createDeadlineAction(input);
    if (res.ok) {
      showToast(
        res.data?.status === "approved"
          ? "Deadline published to board"
          : "Submitted for Moderator approval"
      );
      router.refresh();
    }
    return { ok: res.ok, error: res.error, status: res.data?.status };
  };

  const handleDeleteDeadline = async (deadline: PublicDeadline) => {
    if (isDemo && demoState) {
      try {
        const next = deleteDemoDeadline(demoState, deadline.id);
        setDemoState(next);
        setSelectedDeadline(null);
        showToast("Deadline removed");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Cannot delete deadline."
        );
      }
      return;
    }

    const res = await deleteDeadlineAction(deadline.id);
    if (res.ok) {
      setSelectedDeadline(null);
      showToast("Deadline removed");
      router.refresh();
    } else {
      showToast(res.error ?? "Cannot delete deadline.");
    }
  };

  const selectedCourse = selectedDeadline?.course_id
    ? activeCourses.find((c) => c.id === selectedDeadline.course_id) ?? null
    : null;

  const mastheadTitle = selectedCourseObj
    ? `${selectedCourseObj.code}${
        selectedCourseObj.title ? ` · ${selectedCourseObj.title}` : ""
      }`
    : TRACK_HEADINGS[effectiveTrackTab];

  return (
    <div className="flex min-h-[var(--cs2do-vh)] flex-col bg-[#F8F6F1]">
      <Header
        mode={initialSnapshot.mode}
        currentUser={currentUser}
        activePersona={demoState?.activePersona ?? "block_rep"}
        onPersonaChange={handlePersonaChange}
        onResetDemo={handleResetDemo}
        onOpenMobileNav={() => setMobileNavOpen(true)}
        desktopSidebarOpen={desktopSidebarOpen}
        onToggleDesktopSidebar={() => setDesktopSidebarOpen((prev) => !prev)}
        onOpenAddDeadline={() => {
          setEditingDeadline(null);
          setAddModalOpen(true);
        }}
        onOpenCopyForGc={() => setGcDrawerOpen(true)}
        onOpenEditProfile={() => setManualOnboardingOpen(true)}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
      />

      <div className="flex flex-1 min-h-0">
        <LedgerSidebar
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          desktopOpen={desktopSidebarOpen}
          hasMySubjects={hasMySubjects}
          mySubjectsCount={myActiveSubjectsCount}
          trackTab={effectiveTrackTab}
          onTrackTabChange={handleTrackTabChange}
          sharedOnly={sharedOnly}
          onSharedOnlyChange={setSharedOnly}
          courses={visibleCourses}
          selectedCourseId={selectedCourseId}
          onCourseChange={setSelectedCourseId}
          includeUpmCalendar={includeUpmCalendar}
          onIncludeUpmCalendarChange={setIncludeUpmCalendar}
          includeHolidays={includeHolidays}
          onIncludeHolidaysChange={setIncludeHolidays}
          canManageSubjects={Boolean(currentUser)}
          onOpenManageSubjects={() => setManualOnboardingOpen(true)}
        />

        <main className="min-w-0 flex-1 bg-[#F8F6F1]">
          <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-between px-4 pt-5 pb-8 sm:px-8 sm:py-6">
            <div className="space-y-5">
              <AnimatePresence>
                {authBanner && (
                  <m.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex items-start justify-between gap-3 rounded-[4px] border border-[#E8CDCC] bg-[#FDF1F1] px-4 py-3 text-sm text-[#6E1D1E]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#7B1113]" />
                      <span>{authBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuthBanner(null)}
                      aria-label="Dismiss alert"
                      className="text-[#7B1113] hover:text-[#171B1F]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </m.div>
                )}
              </AnimatePresence>

              <LiveDateplate
                greetingName={
                  currentUser ? getGreetingFirstName(currentUser) : null
                }
              />

              {/* Ledger Masthead */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-2.5">
                  <h1 className="font-serif-display text-[26px] font-semibold leading-tight tracking-tight text-[#171B1F] sm:text-[28px]">
                    {mastheadTitle}
                  </h1>
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => setManualOnboardingOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#171B1F] transition-colors hover:border-[#7B1113]/40 hover:bg-[#F3F0E8] hover:text-[#7B1113]"
                    >
                      <UserCog className="h-3.5 w-3.5" />
                      <span>
                        {activeUserCourses.length === 0
                          ? "Set up Profile & Subjects"
                          : "Edit Profile & Subjects"}
                      </span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] text-[#5A626A]">
                  <span className="font-mono-tabular text-[11.5px] tracking-[-0.01em] sm:text-[12.5px] sm:tracking-normal">
                    {mastheadSummary}
                  </span>
                </div>
              </div>

              <FilterBar
                hasMySubjects={hasMySubjects}
                trackTab={effectiveTrackTab}
                onTrackTabChange={handleTrackTabChange}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
              />

              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={viewMode}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  {viewMode === "list" ? (
                    <ListView
                      deadlines={visibleDeadlines}
                      courses={activeCourses}
                      activeTrackTab={effectiveTrackTab}
                      onSelectDeadline={setSelectedDeadline}
                      onOpenAddDeadline={() => {
                        setEditingDeadline(null);
                        setAddModalOpen(true);
                      }}
                    />
                  ) : (
                    <CalendarView
                      deadlines={visibleDeadlines}
                      courses={activeCourses}
                      onSelectDeadline={setSelectedDeadline}
                    />
                  )}
                </m.div>
              </AnimatePresence>
            </div>

            <footer className="mt-8 grid grid-cols-1 items-center gap-3 border-t border-[#E1DDD3] pt-4 text-xs text-[#5A626A] sm:mt-10 sm:grid-cols-3">
              <div className="hidden sm:block" aria-hidden="true" />
              <nav
                aria-label="Footer links"
                className="flex items-center justify-center gap-6"
              >
                <Link href="/about" className="hover:text-[#171B1F]">
                  About
                </Link>
                <Link href="/privacy" className="hover:text-[#171B1F]">
                  Privacy
                </Link>
                <Link href="/terms" className="hover:text-[#171B1F]">
                  Terms
                </Link>
              </nav>
              <div className="flex justify-end">
                {moderator && (
                  <Link
                    href="/admin"
                    title="Moderation Console"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-1.5 text-[12.5px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#7B1113]" />
                    <span>Moderation</span>
                    {pendingCount > 0 && (
                      <span className="rounded-[2px] bg-[#7B1113] px-1.5 py-0.2 font-mono-tabular text-[11px] font-semibold text-[#FFFFFF]">
                        {pendingCount}
                      </span>
                    )}
                  </Link>
                )}
              </div>
            </footer>
          </div>
        </main>
      </div>

      <DeadlineDetailSheet
        deadline={selectedDeadline}
        course={selectedCourse}
        currentUser={currentUser}
        onClose={() => setSelectedDeadline(null)}
        onEdit={(d) => {
          setSelectedDeadline(null);
          setEditingDeadline(d);
          setAddModalOpen(true);
        }}
        onDelete={handleDeleteDeadline}
      />

      <AddDeadlineModal
        open={addModalOpen}
        semesterId={initialSnapshot.semester.id}
        courses={activeCourses}
        enrolledCourseIds={enrolledCourseIds}
        existingDeadlines={activeDeadlines}
        currentUser={currentUser}
        editingDeadline={editingDeadline}
        onClose={() => {
          setAddModalOpen(false);
          setEditingDeadline(null);
        }}
        onSubmit={handleSaveDeadline}
      />

      <OnboardingModal
        open={onboardingOpen}
        isFirstTime={needsOnboarding}
        semester={initialSnapshot.semester}
        courses={activeCourses}
        currentUser={currentUser}
        initialEnrollments={activeUserCourses}
        onClose={() => {
          setManualOnboardingOpen(false);
          if (currentUser) {
            setDismissedOnboardingForUserId(currentUser.id);
          }
        }}
        onSave={handleSaveOnboarding}
      />

      <CopyForGcDrawer
        open={gcDrawerOpen}
        deadlines={activeDeadlines}
        courses={activeCourses}
        initialTrackTab={
          (effectiveTrackTab === "my"
            ? currentUser?.track === "statcomp" || currentUser?.track === "hi"
              ? currentUser.track
              : "all"
            : effectiveTrackTab) as GcTrackScope
        }
        onClose={() => setGcDrawerOpen(false)}
        onCopiedToast={showToast}
      />

      <AnimatePresence>
        {toastMsg && (
          <m.div
            role="status"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="fixed bottom-5 right-5 z-50 rounded-[4px] border border-[#E1DDD3] bg-[#171B1F] px-4 py-2.5 text-[13px] font-medium text-[#FFFFFF]"
          >
            {toastMsg}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
