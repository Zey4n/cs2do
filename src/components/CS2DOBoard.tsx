"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, SlidersHorizontal, X } from "lucide-react";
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
import { ListView } from "@/components/ListView";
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
    "Your email is not on the block allowlist yet. Ask Zeyan or a Moderator to add your email in /admin.",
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
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");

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
          searchQuery,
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
      searchQuery,
      activeUserCourses,
    ]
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
    showToast(`Switched demo persona`);
  };

  const handleSaveOnboarding = async (
    input: SaveOnboardingInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (isDemo && demoState) {
      try {
        const next = saveDemoOnboarding(demoState, input);
        setDemoState(next);
        handleTrackTabChange("my");
        showToast(`Saved ${input.enrollments.length} subjects for ${input.first_name}`);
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

  const handleSignInGoogle = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback`;
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });
    } catch {
      showToast("Unable to start Google sign-in.");
    }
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

  return (
    <div className="min-h-screen bg-[#F4EDE1]">
      <Header
        mode={initialSnapshot.mode}
        semesterName={initialSnapshot.semester.name}
        currentUser={currentUser}
        pendingCount={pendingCount}
        activePersona={demoState?.activePersona ?? "block_rep"}
        onPersonaChange={handlePersonaChange}
        onResetDemo={handleResetDemo}
        onOpenAddDeadline={() => {
          setEditingDeadline(null);
          setAddModalOpen(true);
        }}
        onOpenCopyForGc={() => setGcDrawerOpen(true)}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        {authBanner && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{authBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthBanner(null)}
              aria-label="Dismiss alert"
              className="text-amber-700 hover:text-amber-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {currentUser && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-[#101828]">
                Hi, {getGreetingFirstName(currentUser)}
              </span>
              <span className="text-[#D3C7B4]">·</span>
              <span className="rounded-md bg-[#FDF2F2] px-2 py-0.5 text-xs font-medium text-[#7B1113]">
                {currentUser.track === "statcomp"
                  ? "Statistical Computing"
                  : currentUser.track === "hi"
                  ? "Health Informatics"
                  : "All Tracks"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#667085]">
                <BookOpen className="h-3.5 w-3.5" />
                {activeUserCourses.length > 0
                  ? `${activeUserCourses.length} ${
                      activeUserCourses.length === 1 ? "subject" : "subjects"
                    } confirmed`
                  : "Subjects not confirmed yet"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setManualOnboardingOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#F4EDE1] px-3 py-1.5 text-xs font-medium text-[#344054] transition hover:bg-[#ECE4D5] hover:text-[#101828]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {activeUserCourses.length > 0
                  ? "Edit subjects"
                  : "Confirm subjects"}
              </span>
            </button>
          </div>
        )}

        <FilterBar
          hasMySubjects={hasMySubjects}
          trackTab={effectiveTrackTab}
          onTrackTabChange={handleTrackTabChange}
          sharedOnly={sharedOnly}
          onSharedOnlyChange={setSharedOnly}
          courses={visibleCourses}
          selectedCourseId={selectedCourseId}
          onCourseChange={(nextCourseId) => {
            setSelectedCourseId(nextCourseId);
            if (
              nextCourseId === "campus" &&
              (selectedCategory === "exams_deadlines" ||
                selectedCategory === "exam" ||
                selectedCategory === "task")
            ) {
              setSelectedCategory("all");
            }
          }}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          totalVisibleCount={visibleDeadlines.length}
        />

        <div key={viewMode} className="cs2do-fade-in">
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
        </div>
      </main>

      <footer className="mx-auto flex max-w-6xl items-center justify-between border-t border-[#E2D9C8] px-4 py-5 text-xs text-[#667085] sm:px-6">
        <span>CS2DO · UP Manila BSCS</span>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-[#101828]">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[#101828]">
            Terms
          </Link>
        </div>
      </footer>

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
