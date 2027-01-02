"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ListTodo,
  X,
} from "lucide-react";
import {
  createDeadlineAction,
  deleteDeadlineAction,
  markNotificationsSeenAction,
  saveOnboardingAction,
  toggleDeadlineCompletionAction,
  updateDeadlineAction,
  updateUserBoardScaleAction,
  updateUserThemeAction,
} from "@/app/actions";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { FilterBar } from "@/components/FilterBar";
import { Header } from "@/components/Header";
import { LedgerSidebar } from "@/components/LedgerSidebar";
import { ListView } from "@/components/ListView";
import { LiveDateplate } from "@/components/LiveDateplate";
import { MySubmissions } from "@/components/MySubmissions";
import { NotificationCenter } from "@/components/NotificationCenter";
import { SiteFooter } from "@/components/SiteFooter";

// Shared with the idle preload below, so the first tap doesn't wait for a download.
const loadConfirmDialog = () =>
  import("@/components/ConfirmDialog").then((mod) => mod.ConfirmDialog);
const loadAddDeadlineModal = () =>
  import("@/components/AddDeadlineModal").then((mod) => mod.AddDeadlineModal);
const loadOnboardingModal = () =>
  import("@/components/OnboardingModal").then((mod) => mod.OnboardingModal);
const loadDeadlineDetailSheet = () =>
  import("@/components/DeadlineDetailSheet").then(
    (mod) => mod.DeadlineDetailSheet
  );
const loadCopyForGcDrawer = () =>
  import("@/components/CopyForGcDrawer").then((mod) => mod.CopyForGcDrawer);

const CalendarView = dynamic(
  () => import("@/components/CalendarView").then((mod) => mod.CalendarView),
  {
    ssr: false,
    loading: () => (
      <div className="cs2do-skeleton h-[460px] w-full rounded-[6px] border border-hairline" />
    ),
  }
);

const ConfirmDialog = dynamic(loadConfirmDialog, { ssr: false });

const AddDeadlineModal = dynamic(loadAddDeadlineModal, { ssr: false });

const OnboardingModal = dynamic(loadOnboardingModal, { ssr: false });

const DeadlineDetailSheet = dynamic(loadDeadlineDetailSheet, { ssr: false });

const CopyForGcDrawer = dynamic(loadCopyForGcDrawer, { ssr: false });
import {
  CS2DO_THEMES,
  DEFAULT_THEME_ID,
  applyThemeToDocument,
  normalizeThemeId,
  resetThemeToDefault,
} from "@/lib/constants/themes";
import type { DemoPersonaId, DemoState } from "@/lib/data/demo-seed";
import {
  createDemoDeadline,
  deleteDemoDeadline,
  getActiveDemoUser,
  getDemoUserCourses,
  loadDemoState,
  markDemoNotificationsSeen,
  projectPublicDeadlines,
  resetDemoState,
  saveDemoOnboarding,
  switchDemoPersona,
  updateDemoDeadline,
  updateDemoUserBoardScale,
  updateDemoUserTheme,
} from "@/lib/data/demo-store";
import {
  DEFAULT_BOARD_LAYOUT,
  DEFAULT_BOARD_SCALE,
  filterCoursesForTab,
  filterDeadlines,
  formatDeadlineDateSummary,
  getGreetingFirstName,
  groupDeadlinesByUrgency,
  hasDeadlinePassed,
  isModerator,
  normalizeBoardLayout,
  normalizeBoardScale,
} from "@/lib/filters";
import { useMinuteClock } from "@/lib/hooks/useMinuteClock";
import {
  buildNotificationFeed,
  countUnreadNotifications,
  getNotificationScopeLabel,
} from "@/lib/notifications";
import { buildMySubmissions } from "@/lib/submissions";
import { subscribeToBoardSync } from "@/lib/supabase/realtime";
import type {
  BoardLayout,
  BoardScale,
  CategoryFilter,
  Course,
  CreateDeadlineInput,
  DataStoreSnapshot,
  MySubmission,
  PublicDeadline,
  SaveOnboardingInput,
  ThemeId,
  TrackTab,
} from "@/types/cs2do";

interface CS2DOBoardProps {
  initialSnapshot: DataStoreSnapshot;
  initialNowIso?: string;
}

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

export function CS2DOBoard({ initialSnapshot, initialNowIso }: CS2DOBoardProps) {
  const router = useRouter();
  const isDemo = initialSnapshot.mode === "demo";

  const [demoState, setDemoState] = useState<DemoState | null>(null);
  const [liveCourses, setLiveCourses] = useState<Course[]>(
    () => initialSnapshot.courses
  );
  const [liveDeadlines, setLiveDeadlines] = useState<PublicDeadline[]>(
    () => initialSnapshot.publicDeadlines
  );
  const [livePendingCount, setLivePendingCount] = useState<number>(
    () => initialSnapshot.pendingCount
  );
  const [liveSubmissions, setLiveSubmissions] = useState<MySubmission[]>(
    () => initialSnapshot.mySubmissions ?? []
  );
  const [dismissedPostIds, setDismissedPostIds] = useState<Set<string>>(
    () => new Set()
  );
  const [trackTab, setTrackTab] = useState<TrackTab>(() =>
    initialSnapshot.currentUser && initialSnapshot.userCourses.length > 0
      ? "my"
      : "all"
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string | "all">("all");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("exams_deadlines");
  const [includeUpmCalendar, setIncludeUpmCalendar] = useState(false);
  const [includeHolidays, setIncludeHolidays] = useState(false);
  const [pastExpanded, setPastExpanded] = useState(false);
  const [calendarMonthKey, setCalendarMonthKey] = useState<string | undefined>(
    undefined
  );
  const [calendarSelectedDayKey, setCalendarSelectedDayKey] = useState<
    string | undefined
  >(undefined);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(false);

  const [selectedDeadline, setSelectedDeadline] =
    useState<PublicDeadline | null>(null);
  const [pendingDeleteDeadline, setPendingDeleteDeadline] =
    useState<PublicDeadline | null>(null);
  const [isDeletingDeadline, setIsDeletingDeadline] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState<PublicDeadline | null>(
    null
  );
  const [repostSource, setRepostSource] = useState<MySubmission | null>(null);
  const [gcDrawerOpen, setGcDrawerOpen] = useState(false);
  const [manualOnboardingOpen, setManualOnboardingOpen] = useState(false);
  const [dismissedOnboardingForUserId, setDismissedOnboardingForUserId] =
    useState<string | null>(null);
  const [mountDetail, setMountDetail] = useState(false);
  const [mountConfirm, setMountConfirm] = useState(false);
  const [mountAddModal, setMountAddModal] = useState(false);
  const [mountOnboarding, setMountOnboarding] = useState(false);
  const [mountGcDrawer, setMountGcDrawer] = useState(false);
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(initialSnapshot.completedDeadlineIds ?? [])
  );
  const [reopenedIds, setReopenedIds] = useState<Set<string>>(() => new Set());
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [listScale, setListScale] = useState<BoardScale>(() =>
    normalizeBoardScale(initialSnapshot.currentUser?.list_scale)
  );
  const [calendarScale, setCalendarScale] = useState<BoardScale>(() =>
    normalizeBoardScale(initialSnapshot.currentUser?.calendar_scale)
  );
  const [boardLayout, setBoardLayout] = useState<BoardLayout>(() =>
    normalizeBoardLayout(initialSnapshot.currentUser?.board_layout)
  );
  const scaleSaveSeqRef = useRef({ list: 0, calendar: 0 });
  const [listOpen, setListOpen] = useState(true);
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [activeTheme, setActiveTheme] = useState<ThemeId>(() =>
    normalizeThemeId(initialSnapshot.currentUser?.theme)
  );
  const now = useMinuteClock(initialNowIso);
  const [notificationNow, setNotificationNow] = useState<Date>(() =>
    initialNowIso ? new Date(initialNowIso) : new Date()
  );
  const [notificationsSeenAt, setNotificationsSeenAt] = useState<string | null>(
    () => initialSnapshot.currentUser?.notifications_seen_at ?? null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncSeqRef = useRef(0);
  const lastSyncAtRef = useRef(0);
  const broadcastChangeRef = useRef<(() => void) | null>(null);
  const broadcastDebounceRef = useRef<number | null>(null);
  const [authBanner, setAuthBanner] = useState<string | null>(
    initialSnapshot.authError
      ? AUTH_ERROR_MESSAGES[initialSnapshot.authError] ??
          "Sign-in was blocked."
      : null
  );

  useEffect(() => {
    setLiveCourses(initialSnapshot.courses);
  }, [initialSnapshot.courses]);

  useEffect(() => {
    setLiveDeadlines(initialSnapshot.publicDeadlines);
  }, [initialSnapshot.publicDeadlines]);

  useEffect(() => {
    setLivePendingCount(initialSnapshot.pendingCount);
  }, [initialSnapshot.pendingCount]);

  useEffect(() => {
    setLiveSubmissions(initialSnapshot.mySubmissions ?? []);
  }, [initialSnapshot.mySubmissions]);

  useEffect(() => {
    if (!isDemo) return;
    const loaded = loadDemoState();
    setDemoState(loaded);
    const demoUser = getActiveDemoUser(loaded);
    const demoCourses = getDemoUserCourses(loaded, demoUser?.id);
    setTrackTab(demoUser && demoCourses.length > 0 ? "my" : "all");

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "cs2do_demo_state_v1") {
        setDemoState(loadDemoState());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [isDemo]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMsg(null);
    }, 3200);
  }, []);

  const activeCourses = useMemo(
    () => (isDemo && demoState ? demoState.courses : liveCourses),
    [isDemo, demoState, liveCourses]
  );

  const activeDeadlines = useMemo(
    () =>
      isDemo && demoState ? projectPublicDeadlines(demoState) : liveDeadlines,
    [isDemo, demoState, liveDeadlines]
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

  const mySubmissions = useMemo(() => {
    if (!currentUser) return [];
    const posts =
      isDemo && demoState
        ? buildMySubmissions(
            demoState.deadlines.filter((d) => d.created_by === currentUser.id)
          )
        : liveSubmissions;
    return posts.filter(
      (post) => post.status === "pending" || !dismissedPostIds.has(post.id)
    );
  }, [currentUser, isDemo, demoState, liveSubmissions, dismissedPostIds]);

  const hasPendingPostRef = useRef(false);
  useEffect(() => {
    hasPendingPostRef.current = mySubmissions.some(
      (post) => post.status === "pending"
    );
  }, [mySubmissions]);

  const dismissedPostsKey = currentUser
    ? `cs2do_dismissed_posts_${currentUser.id}`
    : null;

  useEffect(() => {
    let saved: string[] = [];
    try {
      const raw = dismissedPostsKey
        ? window.localStorage.getItem(dismissedPostsKey)
        : null;
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) {
        saved = parsed.filter((v): v is string => typeof v === "string");
      }
    } catch {
      // Ignore storage errors
    }
    setDismissedPostIds(new Set(saved));
  }, [dismissedPostsKey]);

  const dismissPost = (postId: string) => {
    const next = new Set(dismissedPostIds).add(postId);
    setDismissedPostIds(next);
    if (!dismissedPostsKey) return;
    try {
      window.localStorage.setItem(
        dismissedPostsKey,
        JSON.stringify(Array.from(next))
      );
    } catch {
      // Ignore storage errors
    }
  };

  const localCompletionKey = useMemo(() => {
    if (isDemo && currentUser) {
      return `cs2do_completions_demo_${currentUser.id}`;
    }
    return null;
  }, [isDemo, currentUser]);

  const localReopenedKey = useMemo(() => {
    if (!currentUser) return null;
    return isDemo
      ? `cs2do_reopened_demo_${currentUser.id}`
      : `cs2do_reopened_${currentUser.id}`;
  }, [isDemo, currentUser]);

  const updateReopenedIds = useCallback(
    (updater: (prev: Set<string>) => Set<string>) => {
      setReopenedIds((curr) => {
        const next = updater(curr);
        if (localReopenedKey) {
          try {
            window.localStorage.setItem(
              localReopenedKey,
              JSON.stringify(Array.from(next))
            );
          } catch {
            // Ignore storage errors
          }
        }
        return next;
      });
    },
    [localReopenedKey]
  );

  useEffect(() => {
    if (!localReopenedKey) {
      setReopenedIds(new Set());
      return;
    }
    try {
      const raw = window.localStorage.getItem(localReopenedKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReopenedIds(
            new Set(parsed.filter((v): v is string => typeof v === "string"))
          );
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }
    setReopenedIds(new Set());
  }, [localReopenedKey]);

  useEffect(() => {
    if (!currentUser) {
      setCompletedIds(new Set());
      return;
    }
    if (!localCompletionKey) {
      setCompletedIds(new Set(initialSnapshot.completedDeadlineIds ?? []));
      return;
    }
    try {
      const raw = window.localStorage.getItem(localCompletionKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCompletedIds(
            new Set(parsed.filter((v): v is string => typeof v === "string"))
          );
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }
    setCompletedIds(new Set());
  }, [currentUser, localCompletionKey, initialSnapshot.completedDeadlineIds]);

  useEffect(() => {
    if (currentUser) {
      const nextTheme = normalizeThemeId(currentUser.theme);
      setActiveTheme(nextTheme);
      applyThemeToDocument(nextTheme, true);
    } else {
      setActiveTheme(DEFAULT_THEME_ID);
      resetThemeToDefault();
    }
  }, [currentUser]);

  useEffect(() => {
    setNotificationNow(new Date());
  }, []);

  const currentUserId = currentUser?.id ?? null;
  const currentUserSeenAt = currentUser?.notifications_seen_at ?? null;
  const currentUserListScale = currentUser?.list_scale;
  const currentUserCalendarScale = currentUser?.calendar_scale;
  const currentUserBoardLayout = currentUser?.board_layout;

  useEffect(() => {
    if (!currentUserId) {
      setListScale(DEFAULT_BOARD_SCALE);
      setCalendarScale(DEFAULT_BOARD_SCALE);
      return;
    }
    setListScale(normalizeBoardScale(currentUserListScale));
    setCalendarScale(normalizeBoardScale(currentUserCalendarScale));
  }, [currentUserId, currentUserListScale, currentUserCalendarScale]);

  useEffect(() => {
    setBoardLayout(
      currentUserId
        ? normalizeBoardLayout(currentUserBoardLayout)
        : DEFAULT_BOARD_LAYOUT
    );
  }, [currentUserId, currentUserBoardLayout]);

  useEffect(() => {
    if (!currentUserId) {
      setNotificationsSeenAt(null);
      return;
    }
    setNotificationsSeenAt(currentUserSeenAt);
  }, [currentUserId, currentUserSeenAt]);

  const notificationItems = useMemo(
    () =>
      buildNotificationFeed({
        deadlines: activeDeadlines,
        courses: activeCourses,
        currentUser,
        userCourses: activeUserCourses,
        now: notificationNow,
      }),
    [
      activeDeadlines,
      activeCourses,
      currentUser,
      activeUserCourses,
      notificationNow,
    ]
  );

  const unreadNotificationCount = useMemo(
    () =>
      countUnreadNotifications(
        notificationItems,
        notificationsSeenAt,
        Boolean(currentUser)
      ),
    [notificationItems, notificationsSeenAt, currentUser]
  );

  const notificationScopeLabel = useMemo(
    () => getNotificationScopeLabel(currentUser, activeUserCourses),
    [currentUser, activeUserCourses]
  );

  const handleOpenNotifications = () => {
    const now = new Date();
    setNotificationNow(now);
    if (!currentUser) return;

    const latestMs = notificationItems[0]?.timestampMs ?? 0;
    const shouldPersist =
      unreadNotificationCount > 0 ||
      (!notificationsSeenAt && notificationItems.length > 0);
    if (!shouldPersist) return;

    const prevSeenAt = notificationsSeenAt;
    const nextSeenIso = new Date(Math.max(now.getTime(), latestMs)).toISOString();
    setNotificationsSeenAt(nextSeenIso);

    if (isDemo && demoState) {
      setDemoState(markDemoNotificationsSeen(demoState, nextSeenIso));
      return;
    }

    void markNotificationsSeenAction(nextSeenIso).then((res) => {
      if (!res.ok) {
        setNotificationsSeenAt(prevSeenAt);
      }
    });
  };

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
        : livePendingCount,
    [isDemo, demoState, livePendingCount]
  );
  const moderator = isModerator(currentUser);

  const syncBoard = useCallback(
    async ({
      fresh = false,
      force = false,
    }: { fresh?: boolean; force?: boolean } = {}) => {
      if (isDemo) return;
      const nowMs = Date.now();
      if (!force && !fresh && nowMs - lastSyncAtRef.current < 5000) {
        return;
      }

      lastSyncAtRef.current = nowMs;
      const seq = ++syncSeqRef.current;

      const params = new URLSearchParams();
      if (fresh) params.set("fresh", "1");
      if (moderator) params.set("includePending", "1");
      if (hasPendingPostRef.current) params.set("includeMine", "1");
      const query = params.toString();

      try {
        const res = await fetch(`/api/board${query ? `?${query}` : ""}`, {
          cache: "no-store",
        });
        if (!res.ok || seq !== syncSeqRef.current) return;

        const data = (await res.json()) as {
          courses?: Course[];
          publicDeadlines?: PublicDeadline[];
          pendingCount?: number;
          mySubmissions?: MySubmission[];
        };
        if (seq !== syncSeqRef.current) return;

        if (Array.isArray(data.courses)) {
          const nextCourses = data.courses;
          setLiveCourses((prev) =>
            JSON.stringify(prev) === JSON.stringify(nextCourses)
              ? prev
              : nextCourses
          );
        }
        if (Array.isArray(data.publicDeadlines)) {
          const nextDeadlines = data.publicDeadlines;
          setLiveDeadlines((prev) =>
            JSON.stringify(prev) === JSON.stringify(nextDeadlines)
              ? prev
              : nextDeadlines
          );
          setNotificationNow(new Date());
          setSelectedDeadline((curr) => {
            if (!curr) return curr;
            const match = nextDeadlines.find((d) => d.id === curr.id);
            if (!match) {
              showToast("This deadline was removed");
              return null;
            }
            return JSON.stringify(curr) === JSON.stringify(match)
              ? curr
              : match;
          });
        }
        if (typeof data.pendingCount === "number") {
          setLivePendingCount(data.pendingCount);
        }
        if (Array.isArray(data.mySubmissions)) {
          const nextSubmissions = data.mySubmissions;
          setLiveSubmissions((prev) =>
            JSON.stringify(prev) === JSON.stringify(nextSubmissions)
              ? prev
              : nextSubmissions
          );
        }
      } catch {
        // Ignore transient network errors; next trigger/heartbeat will retry.
      }
    },
    [isDemo, moderator, showToast]
  );

  useEffect(() => {
    if (isDemo) return;

    const subscription = subscribeToBoardSync(() => {
      if (broadcastDebounceRef.current !== null) {
        window.clearTimeout(broadcastDebounceRef.current);
      }
      broadcastDebounceRef.current = window.setTimeout(() => {
        broadcastDebounceRef.current = null;
        void syncBoard({ fresh: true, force: true });
      }, 150);
    });
    broadcastChangeRef.current = subscription.broadcastChange;

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void syncBoard({ fresh: false });
      }
    };
    const handleFocus = () => {
      void syncBoard({ fresh: false });
    };
    const handleOnline = () => {
      void syncBoard({ fresh: false, force: true });
    };

    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        void syncBoard({ fresh: false });
      }
    }, 30_000);

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);

    return () => {
      broadcastChangeRef.current = null;
      if (broadcastDebounceRef.current !== null) {
        window.clearTimeout(broadcastDebounceRef.current);
        broadcastDebounceRef.current = null;
      }
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      subscription.unsubscribe();
    };
  }, [isDemo, syncBoard]);

  // Download the pop-ups this person can open once the browser is free.
  const signedIn = Boolean(currentUser);
  useEffect(() => {
    const preload = () => {
      const loaders: Array<() => Promise<unknown>> = [loadDeadlineDetailSheet];
      if (signedIn) {
        loaders.push(
          loadAddDeadlineModal,
          loadConfirmDialog,
          loadOnboardingModal
        );
      }
      if (moderator) loaders.push(loadCopyForGcDrawer);
      for (const load of loaders) {
        // A failed preload is harmless: opening the pop-up tries again.
        load().catch(() => {});
      }
    };

    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback !== "function") {
      const timeoutId = window.setTimeout(preload, 1000);
      return () => window.clearTimeout(timeoutId);
    }
    const idleId = window.requestIdleCallback(preload, { timeout: 3000 });
    return () => window.cancelIdleCallback(idleId);
  }, [signedIn, moderator]);

  useEffect(() => {
    if (selectedDeadline) setMountDetail(true);
  }, [selectedDeadline]);

  useEffect(() => {
    if (pendingDeleteDeadline) setMountConfirm(true);
  }, [pendingDeleteDeadline]);

  useEffect(() => {
    if (addModalOpen) setMountAddModal(true);
  }, [addModalOpen]);

  useEffect(() => {
    if (onboardingOpen) setMountOnboarding(true);
  }, [onboardingOpen]);

  useEffect(() => {
    if (moderator && gcDrawerOpen) setMountGcDrawer(true);
  }, [moderator, gcDrawerOpen]);

  const visibleCourses = useMemo(
    () =>
      filterCoursesForTab(
        activeCourses,
        effectiveTrackTab,
        false,
        activeUserCourses
      ),
    [activeCourses, effectiveTrackTab, activeUserCourses]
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
          sharedOnly: false,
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
      selectedCourseId,
      selectedCategory,
      includeUpmCalendar,
      includeHolidays,
      activeUserCourses,
    ]
  );

  const mastheadSummary = useMemo(() => {
    const taskDeadlines = visibleDeadlines.filter(
      (d) =>
        d.category === "exam" ||
        d.category === "task" ||
        d.category === "activity"
    );
    const grouped = groupDeadlinesByUrgency(
      taskDeadlines,
      now,
      completedIds,
      reopenedIds
    );
    const dueThisWeek = grouped
      .filter(
        (g) =>
          g.bucket === "Today" ||
          g.bucket === "Tomorrow" ||
          g.bucket === "This Week"
      )
      .reduce((acc, g) => acc + g.items.length, 0);
    const activeItems = grouped
      .filter((g) => g.bucket !== "Past")
      .flatMap((g) => g.items);
    const upcomingExams = activeItems.filter(
      (d) => d.category === "exam"
    ).length;

    return `${dueThisWeek} due this week · ${upcomingExams} upcoming ${
      upcomingExams === 1 ? "exam" : "exams"
    } · ${activeItems.length} total ${
      activeItems.length === 1 ? "task" : "tasks"
    } left`;
  }, [visibleDeadlines, now, completedIds, reopenedIds]);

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
  };

  const handlePersonaChange = (personaId: DemoPersonaId) => {
    if (!demoState) return;
    const next = switchDemoPersona(demoState, personaId);
    setDemoState(next);
    const nextUser = getActiveDemoUser(next);
    const nextCourses = getDemoUserCourses(next, nextUser?.id);
    setTrackTab(nextUser && nextCourses.length > 0 ? "my" : "all");
    setSelectedCourseId("all");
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
        const savedTheme = normalizeThemeId(input.theme);
        setActiveTheme(savedTheme);
        applyThemeToDocument(savedTheme, true);
        if (input.board_layout) setBoardLayout(input.board_layout);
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
      const savedTheme = normalizeThemeId(input.theme);
      setActiveTheme(savedTheme);
      applyThemeToDocument(savedTheme, true);
      if (input.board_layout) setBoardLayout(input.board_layout);
      handleTrackTabChange("my");
      showToast(`Saved ${input.enrollments.length} subjects`);
      router.refresh();
    }
    return res;
  };

  const handleSelectTheme = async (nextTheme: ThemeId) => {
    if (!currentUser || nextTheme === activeTheme) return;

    const prevTheme = activeTheme;
    const themeLabel =
      CS2DO_THEMES.find((t) => t.id === nextTheme)?.name ?? nextTheme;

    setActiveTheme(nextTheme);
    applyThemeToDocument(nextTheme, true);

    if (isDemo && demoState) {
      setDemoState(updateDemoUserTheme(demoState, nextTheme));
      showToast(`Switched to ${themeLabel} theme`);
      return;
    }

    const res = await updateUserThemeAction(nextTheme);
    if (!res.ok) {
      setActiveTheme(prevTheme);
      applyThemeToDocument(prevTheme, true);
      showToast(res.error ?? "Unable to save theme.");
      return;
    }

    showToast(`Switched to ${themeLabel} theme`);
  };

  const handleSelectBoardScale = async (
    target: "list" | "calendar",
    nextScale: BoardScale
  ) => {
    const prevScale = target === "list" ? listScale : calendarScale;
    if (nextScale === prevScale) return;

    if (target === "list") {
      setListScale(nextScale);
    } else {
      setCalendarScale(nextScale);
    }

    if (!currentUser) return;

    const payload =
      target === "list"
        ? { list_scale: nextScale }
        : { calendar_scale: nextScale };

    if (isDemo && demoState) {
      setDemoState(updateDemoUserBoardScale(demoState, payload));
      return;
    }

    const seq = ++scaleSaveSeqRef.current[target];
    const res = await updateUserBoardScaleAction(payload);
    if (!res.ok && scaleSaveSeqRef.current[target] === seq) {
      if (target === "list") {
        setListScale(prevScale);
      } else {
        setCalendarScale(prevScale);
      }
      showToast(res.error ?? "Unable to save display size.");
    }
  };

  const handleResetDemo = () => {
    const next = resetDemoState();
    setDemoState(next);
    showToast("Demo data reset to initial 2nd Sem state");
  };

  const handleSignInGoogle = () => {
    window.location.assign("/auth/google");
  };

  const handleOpenAddDeadline = () => {
    if (!currentUser && !isDemo) {
      handleSignInGoogle();
      return;
    }
    setEditingDeadline(null);
    setRepostSource(null);
    setAddModalOpen(true);
  };

  const handleEditDeadline = (deadline: PublicDeadline) => {
    setSelectedDeadline(null);
    setRepostSource(null);
    setEditingDeadline(deadline);
    setAddModalOpen(true);
  };

  const handleRepost = (post: MySubmission) => {
    setEditingDeadline(null);
    setRepostSource(post);
    setAddModalOpen(true);
  };

  const handleOpenEditProfile = () => {
    if (!currentUser && !isDemo) {
      handleSignInGoogle();
      return;
    }
    setManualOnboardingOpen(true);
  };

  const handleOpenCopyForGc = () => {
    if (!currentUser && !isDemo) {
      handleSignInGoogle();
      return;
    }
    setGcDrawerOpen(true);
  };

  const handleSignOut = async () => {
    const { createSupabaseBrowserClient } = await import(
      "@/lib/supabase/client"
    );
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut({ scope: "local" });
    setActiveTheme(DEFAULT_THEME_ID);
    resetThemeToDefault();
    setNotificationsSeenAt(null);
    setCompletedIds(new Set());
    setTrackTab("all");
    setSelectedCourseId("all");
    router.refresh();
  };

  /**
   * Saving already returns the updated board, so this only tells other open
   * boards, and drops any older sync still on its way.
   */
  const announceSavedChange = () => {
    syncSeqRef.current += 1;
    lastSyncAtRef.current = Date.now();
    broadcastChangeRef.current?.();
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
        if (repostSource) dismissPost(repostSource.id);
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
        announceSavedChange();
      }
      return res;
    }

    const res = await createDeadlineAction(input);
    if (res.ok) {
      if (repostSource) dismissPost(repostSource.id);
      showToast(
        res.data?.status === "approved"
          ? "Deadline published to board"
          : "Submitted for Moderator approval"
      );
      announceSavedChange();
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
      announceSavedChange();
    } else {
      showToast(res.error ?? "Cannot delete deadline.");
    }
  };

  const isPastDeadline = (deadline: PublicDeadline) =>
    hasDeadlinePassed(deadline, now);

  const isDeadlineArchived = (deadline: PublicDeadline) =>
    completedIds.has(deadline.id) ||
    (isPastDeadline(deadline) && !reopenedIds.has(deadline.id));

  const activeCount = visibleDeadlines.filter(
    (d) => !isDeadlineArchived(d)
  ).length;

  const handleToggleComplete = async (deadline: PublicDeadline) => {
    if (!currentUser) {
      if (!isDemo) {
        handleSignInGoogle();
      } else {
        showToast("Switch to a signed-in persona to mark tasks as done.");
      }
      return;
    }

    const wasCompleted = completedIds.has(deadline.id);

    // If an uncompleted past-due item is currently in Archive, "Mark as Undone"
    // moves it back into the active list without marking it completed.
    if (!wasCompleted && isPastDeadline(deadline) && !reopenedIds.has(deadline.id)) {
      updateReopenedIds((curr) => {
        const next = new Set(curr);
        next.add(deadline.id);
        return next;
      });
      showToast("Moved back to active list");
      return;
    }

    const nextCompleted = !wasCompleted;

    const nextSet = new Set(completedIds);
    if (nextCompleted) {
      nextSet.add(deadline.id);
      updateReopenedIds((curr) => {
        if (!curr.has(deadline.id)) return curr;
        const next = new Set(curr);
        next.delete(deadline.id);
        return next;
      });
    } else {
      nextSet.delete(deadline.id);
      if (isPastDeadline(deadline)) {
        updateReopenedIds((curr) => {
          const next = new Set(curr);
          next.add(deadline.id);
          return next;
        });
      }
    }
    setCompletedIds(nextSet);

    if (nextCompleted) {
      setConfettiTrigger((n) => n + 1);
    }

    showToast(
      nextCompleted
        ? "Marked as done — moved to Archive"
        : "Moved back to active list"
    );

    if (localCompletionKey) {
      try {
        window.localStorage.setItem(
          localCompletionKey,
          JSON.stringify(Array.from(nextSet))
        );
      } catch {
        // Ignore storage errors
      }
      return;
    }

    const res = await toggleDeadlineCompletionAction(
      deadline.id,
      nextCompleted
    );
    if (!res.ok) {
      setCompletedIds((curr) => {
        const reverted = new Set(curr);
        if (wasCompleted) reverted.add(deadline.id);
        else reverted.delete(deadline.id);
        return reverted;
      });
      showToast(res.error ?? "Unable to update status.");
    }
  };

  const confirmDeleteDeadline = async () => {
    if (!pendingDeleteDeadline || isDeletingDeadline) return;
    setIsDeletingDeadline(true);
    try {
      await handleDeleteDeadline(pendingDeleteDeadline);
      setPendingDeleteDeadline(null);
    } finally {
      setIsDeletingDeadline(false);
    }
  };

  const selectedCourse = selectedDeadline?.course_id
    ? activeCourses.find((c) => c.id === selectedDeadline.course_id) ?? null
    : null;
  const pendingDeleteCourse = pendingDeleteDeadline?.course_id
    ? activeCourses.find((c) => c.id === pendingDeleteDeadline.course_id) ??
      null
    : null;

  const isDeletingOwnPost = mySubmissions.some(
    (post) => post.id === pendingDeleteDeadline?.id
  );
  const editingOwnPost = mySubmissions.find(
    (post) => post.id === editingDeadline?.id
  );

  const mastheadTitle = selectedCourseObj
    ? selectedCourseObj.code
    : TRACK_HEADINGS[effectiveTrackTab];
  const mastheadSubtitle = selectedCourseObj?.title ?? null;
  const defaultTrackTab: TrackTab = hasMySubjects ? "my" : "all";
  const hasActiveFilters =
    selectedCategory !== "exams_deadlines" ||
    selectedCourseId !== "all" ||
    effectiveTrackTab !== defaultTrackTab;

  return (
    <div className="cs2do-page-canvas relative z-10 flex min-h-[var(--cs2do-svh)] flex-col lg:h-[var(--cs2do-vh)] lg:overflow-hidden">
      <Header
        mode={initialSnapshot.mode}
        currentUser={currentUser}
        activePersona={demoState?.activePersona ?? "block_rep"}
        onPersonaChange={handlePersonaChange}
        onResetDemo={handleResetDemo}
        onOpenMobileNav={() => setMobileNavOpen(true)}
        desktopSidebarOpen={desktopSidebarOpen}
        onToggleDesktopSidebar={() => setDesktopSidebarOpen((prev) => !prev)}
        onOpenAddDeadline={handleOpenAddDeadline}
        onOpenCopyForGc={handleOpenCopyForGc}
        onOpenEditProfile={handleOpenEditProfile}
        onSignInGoogle={handleSignInGoogle}
        notificationSlot={
          <NotificationCenter
            items={notificationItems}
            unreadCount={unreadNotificationCount}
            seenAtIso={notificationsSeenAt}
            isLoggedIn={Boolean(currentUser)}
            scopeLabel={notificationScopeLabel}
            referenceNow={notificationNow}
            onOpenPanel={handleOpenNotifications}
            onSelectDeadline={setSelectedDeadline}
            onColoredHeader
          />
        }
      />

      <div className="flex min-h-0 flex-1 lg:overflow-hidden">
        <LedgerSidebar
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          desktopOpen={desktopSidebarOpen}
          hasMySubjects={hasMySubjects}
          mySubjectsCount={myActiveSubjectsCount}
          trackTab={effectiveTrackTab}
          onTrackTabChange={handleTrackTabChange}
          courses={visibleCourses}
          selectedCourseId={selectedCourseId}
          onCourseChange={setSelectedCourseId}
          includeUpmCalendar={includeUpmCalendar}
          onIncludeUpmCalendarChange={setIncludeUpmCalendar}
          includeHolidays={includeHolidays}
          onIncludeHolidaysChange={setIncludeHolidays}
          canManageSubjects={Boolean(currentUser)}
          onOpenManageSubjects={handleOpenEditProfile}
          activeTheme={activeTheme}
          onSelectTheme={handleSelectTheme}
          showModeration={moderator}
          pendingCount={pendingCount}
          showSignOut={initialSnapshot.mode === "supabase" && Boolean(currentUser)}
          onSignOut={handleSignOut}
        />

        <main className="cs2do-page-canvas min-w-0 flex-1 lg:h-full lg:overflow-y-auto">
          <div className="mx-auto min-h-[calc(var(--cs2do-svh)-3.75rem)] max-w-5xl px-4 pt-5 pb-8 sm:px-8 sm:py-6">
            <div className="space-y-5">
              <AnimatePresence>
                {authBanner && (
                  <m.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex items-start justify-between gap-3 rounded-[4px] border border-accent-hairline bg-accent-tint px-4 py-3 text-sm text-ink"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{authBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuthBanner(null)}
                      aria-label="Dismiss alert"
                      className="text-accent hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </m.div>
                )}
              </AnimatePresence>

              {boardLayout === "default" && (
                <LiveDateplate
                  greetingName={
                    currentUser ? getGreetingFirstName(currentUser) : null
                  }
                  initialNowIso={initialNowIso}
                />
              )}

              <FilterBar
                compact={boardLayout === "compact"}
                mastheadTitle={mastheadTitle}
                mastheadSubtitle={mastheadSubtitle}
                mastheadSummary={mastheadSummary}
                isSubjectView={Boolean(selectedCourseObj)}
                showProfileButton={Boolean(currentUser)}
                profileButtonLabel={
                  activeUserCourses.length === 0
                    ? "Set up Profile & Subjects"
                    : "Edit Profile & Subjects"
                }
                onOpenManageSubjects={handleOpenEditProfile}
                onOpenAddDeadline={handleOpenAddDeadline}
                hasMySubjects={hasMySubjects}
                trackTab={effectiveTrackTab}
                onTrackTabChange={handleTrackTabChange}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
              />

              <div className="space-y-8">
                <MySubmissions
                  submissions={mySubmissions}
                  courses={activeCourses}
                  onEdit={handleEditDeadline}
                  onDelete={setPendingDeleteDeadline}
                  onRepost={handleRepost}
                  onDismiss={(post) => dismissPost(post.id)}
                />

                <section
                  aria-labelledby="todo-list-heading"
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ListTodo className="h-4 w-4 text-accent" />
                      <h2
                        id="todo-list-heading"
                        className="font-serif-display text-[19px] font-semibold tracking-tight text-ink sm:text-[21px]"
                      >
                        To Do List
                      </h2>
                      <span className="font-mono-tabular text-xs text-ink-muted">
                        ({activeCount})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div
                        role="group"
                        aria-label="To Do List scale"
                        className="inline-flex items-center rounded-[4px] border border-hairline bg-rail p-0.5 font-mono-tabular text-[13px] font-medium sm:text-[11px]"
                      >
                        {(["sm", "md", "lg"] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => void handleSelectBoardScale("list", sz)}
                            aria-pressed={listScale === sz}
                            title={
                              sz === "sm"
                                ? "Compact list"
                                : sz === "md"
                                ? "Default list size"
                                : "Expanded list"
                            }
                            className={`h-9 w-9 rounded-[2px] uppercase transition-colors sm:h-auto sm:w-auto sm:px-1.5 sm:py-0.5 ${
                              listScale === sz
                                ? "bg-surface text-ink shadow-2xs"
                                : "text-ink-muted hover:text-ink"
                            }`}
                          >
                            {sz === "sm" ? "S" : sz === "md" ? "M" : "L"}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setListOpen((prev) => !prev)}
                        aria-expanded={listOpen}
                        aria-label={
                          listOpen ? "Collapse To Do List" : "Expand To Do List"
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted sm:h-7 sm:w-7 transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
                      >
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            listOpen ? "" : "-rotate-90"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {listOpen && (
                    <ListView
                      deadlines={visibleDeadlines}
                      courses={activeCourses}
                      activeTrackTab={effectiveTrackTab}
                      completedIds={completedIds}
                      reopenedIds={reopenedIds}
                      hasActiveFilters={hasActiveFilters}
                      onResetFilters={() => {
                        setTrackTab(defaultTrackTab);
                        setSelectedCourseId("all");
                        setSelectedCategory("exams_deadlines");
                      }}
                      pastExpanded={pastExpanded}
                      onPastExpandedChange={setPastExpanded}
                      onToggleComplete={handleToggleComplete}
                      onSelectDeadline={setSelectedDeadline}
                      onOpenAddDeadline={handleOpenAddDeadline}
                      now={now}
                      scale={listScale}
                    />
                  )}
                </section>

                <section
                  aria-labelledby="calendar-heading"
                  className="space-y-3 border-t border-hairline pt-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-forest" />
                      <h2
                        id="calendar-heading"
                        className="font-serif-display text-[19px] font-semibold tracking-tight text-ink sm:text-[21px]"
                      >
                        Calendar
                      </h2>
                      <span className="hidden text-xs text-ink-muted sm:inline">
                        · Tap for agenda, double-tap to pop up
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div
                        role="group"
                        aria-label="Calendar scale"
                        className="inline-flex items-center rounded-[4px] border border-hairline bg-rail p-0.5 font-mono-tabular text-[13px] font-medium sm:text-[11px]"
                      >
                        {(["sm", "md", "lg"] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => void handleSelectBoardScale("calendar", sz)}
                            aria-pressed={calendarScale === sz}
                            title={
                              sz === "sm"
                                ? "Compact calendar"
                                : sz === "md"
                                ? "Default calendar size"
                                : "Expanded calendar"
                            }
                            className={`h-9 w-9 rounded-[2px] uppercase transition-colors sm:h-auto sm:w-auto sm:px-1.5 sm:py-0.5 ${
                              calendarScale === sz
                                ? "bg-surface text-ink shadow-2xs"
                                : "text-ink-muted hover:text-ink"
                            }`}
                          >
                            {sz === "sm" ? "S" : sz === "md" ? "M" : "L"}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setCalendarOpen((prev) => !prev)}
                        aria-expanded={calendarOpen}
                        aria-label={
                          calendarOpen
                            ? "Collapse Calendar"
                            : "Expand Calendar"
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted sm:h-7 sm:w-7 transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
                      >
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            calendarOpen ? "" : "-rotate-90"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {calendarOpen && (
                    <CalendarView
                      deadlines={visibleDeadlines}
                      courses={activeCourses}
                      completedIds={completedIds}
                      isArchived={isDeadlineArchived}
                      semesterStartsAt={initialSnapshot.semester.starts_at}
                      monthKey={calendarMonthKey}
                      selectedDayKey={calendarSelectedDayKey}
                      onMonthKeyChange={setCalendarMonthKey}
                      onSelectedDayKeyChange={setCalendarSelectedDayKey}
                      onToggleComplete={handleToggleComplete}
                      onSelectDeadline={setSelectedDeadline}
                      onOpenAddDeadline={handleOpenAddDeadline}
                      scale={calendarScale}
                    />
                  )}
                </section>
              </div>
            </div>
          </div>
          <SiteFooter />
        </main>
      </div>

      {mountDetail && (
        <DeadlineDetailSheet
          deadline={selectedDeadline}
          course={selectedCourse}
          currentUser={currentUser}
          isCompleted={Boolean(
            selectedDeadline && completedIds.has(selectedDeadline.id)
          )}
          isArchived={Boolean(
            selectedDeadline && isDeadlineArchived(selectedDeadline)
          )}
          onToggleComplete={handleToggleComplete}
          onClose={() => setSelectedDeadline(null)}
          onEdit={handleEditDeadline}
          onDelete={(d) => setPendingDeleteDeadline(d)}
        />
      )}

      {mountConfirm && (
        <ConfirmDialog
          open={Boolean(pendingDeleteDeadline)}
          title={isDeletingOwnPost ? "Delete your post?" : "Delete deadline?"}
          details={
            pendingDeleteDeadline ? (
              <div className="space-y-0.5">
                <div className="font-mono-tabular font-semibold text-ink">
                  {pendingDeleteCourse
                    ? pendingDeleteCourse.code
                    : "UPM Calendar"}{" "}
                  · {pendingDeleteDeadline.title}
                </div>
                <div className="font-mono-tabular text-ink-muted">
                  {formatDeadlineDateSummary(pendingDeleteDeadline)}
                </div>
              </div>
            ) : null
          }
          description={
            isDeletingOwnPost
              ? "This permanently deletes your post before a Moderator reviews it. This action cannot be undone."
              : "This permanently deletes the deadline from the shared board for all students. This action cannot be undone."
          }
          confirmLabel={isDeletingOwnPost ? "Delete post" : "Delete deadline"}
          loadingLabel="Deleting..."
          busy={isDeletingDeadline}
          onCancel={() => {
            if (!isDeletingDeadline) setPendingDeleteDeadline(null);
          }}
          onConfirm={confirmDeleteDeadline}
        />
      )}

      {mountAddModal && (
        <AddDeadlineModal
          open={addModalOpen}
          semesterId={initialSnapshot.semester.id}
          courses={activeCourses}
          enrolledCourseIds={enrolledCourseIds}
          existingDeadlines={activeDeadlines}
          currentUser={currentUser}
          editingDeadline={editingDeadline}
          draftFrom={repostSource}
          keepEditAnonymous={Boolean(editingOwnPost?.is_anonymous)}
          onClose={() => {
            setAddModalOpen(false);
            setEditingDeadline(null);
            setRepostSource(null);
          }}
          onSubmit={handleSaveDeadline}
        />
      )}

      {mountOnboarding && (
        <OnboardingModal
          open={onboardingOpen}
          isFirstTime={needsOnboarding}
          semester={initialSnapshot.semester}
          courses={activeCourses}
          currentUser={currentUser}
          currentTheme={activeTheme}
          initialEnrollments={activeUserCourses}
          onClose={() => {
            setManualOnboardingOpen(false);
            if (currentUser) {
              setDismissedOnboardingForUserId(currentUser.id);
            }
          }}
          onSave={handleSaveOnboarding}
        />
      )}

      {mountGcDrawer && (
        <CopyForGcDrawer
          open={moderator && gcDrawerOpen}
          deadlines={activeDeadlines}
          courses={activeCourses}
          initialTrackTab="all"
          onClose={() => setGcDrawerOpen(false)}
          onCopiedToast={showToast}
        />
      )}

      <ConfettiBurst trigger={confettiTrigger} />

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
