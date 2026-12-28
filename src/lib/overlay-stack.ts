/**
 * Keeps track of open pop-ups so the browser or phone Back button closes the
 * top one instead of leaving the page.
 *
 * Each open pop-up adds one history entry. Closing it any other way removes
 * that entry again. When one pop-up replaces another in the same update, the
 * entry is reused, so nothing moves in the history.
 */
export interface OverlayEntry {
  onClose: () => void;
  /** While true, Back keeps the pop-up open (e.g. a delete is running). */
  isBusy?: () => boolean;
  /** Set when the page behind can still scroll, so closing never jumps it. */
  pageCanScroll?: boolean;
  /** Receives key presses while this is the top pop-up. */
  onKeyDown?: (event: KeyboardEvent) => void;
}

const STATE_KEY = "cs2doOverlay";

const stack: OverlayEntry[] = [];
let depth = 0;
let pageKey = "";
let ownTraversals = 0;
let ownTraversalTimer: number | undefined;
let syncQueued = false;
let leavingPage = false;
let installed = false;

function getPageKey(): string {
  return window.location.pathname + window.location.search;
}

function readDepth(): number {
  const value = (window.history.state as Record<string, unknown> | null)?.[
    STATE_KEY
  ];
  return typeof value === "number" ? value : 0;
}

function writeDepth(value: number) {
  window.history.replaceState(
    { ...window.history.state, [STATE_KEY]: value },
    ""
  );
}

function pushEntry(entry: OverlayEntry) {
  // Next.js drops custom keys when it refreshes the page data.
  if (depth > 0 && readDepth() !== depth) writeDepth(depth);
  if (entry.pageCanScroll) window.history.scrollRestoration = "manual";
  pageKey = getPageKey();
  depth += 1;
  window.history.pushState({ [STATE_KEY]: depth }, "");
}

function goBack(steps: number) {
  ownTraversals += 1;
  window.clearTimeout(ownTraversalTimer);
  ownTraversalTimer = window.setTimeout(() => {
    ownTraversals = 0;
  }, 1000);
  window.history.go(-steps);
}

function restoreScrollMode() {
  if (depth > 0 || window.history.scrollRestoration !== "manual") return;
  window.setTimeout(() => {
    if (depth === 0) window.history.scrollRestoration = "auto";
  }, 100);
}

function removeUnusedEntries() {
  syncQueued = false;
  if (depth <= stack.length) return;

  if (getPageKey() !== pageKey) {
    depth = readDepth();
    return;
  }
  if (leavingPage) {
    // A link in the pop-up is opening another page. Going back now could
    // cancel it, so the entry becomes a normal one for that page to replace.
    leavingPage = false;
    depth = 0;
    writeDepth(0);
    return;
  }

  const extra = depth - stack.length;
  depth = stack.length;
  goBack(extra);
}

function handlePopState(event: PopStateEvent) {
  const samePage = getPageKey() === pageKey;
  const landed = readDepth();

  if (ownTraversals > 0) {
    ownTraversals -= 1;
    if (samePage) event.stopImmediatePropagation();
    if (depth > 0 && landed !== depth) writeDepth(depth);
    restoreScrollMode();
    return;
  }

  if (!samePage) {
    depth = landed;
    return;
  }
  if (stack.length === 0 && landed === 0) {
    depth = 0;
    return;
  }

  // Same page, so the Next.js router has nothing to restore.
  event.stopImmediatePropagation();

  if (landed > stack.length) {
    // Forward onto a pop-up that is already closed.
    depth = stack.length;
    goBack(landed - stack.length);
    return;
  }

  depth = landed;
  while (stack.length > landed) {
    const top = stack[stack.length - 1];
    if (top.isBusy?.()) {
      while (depth < stack.length) pushEntry(stack[depth]);
      return;
    }
    stack.pop();
    top.onClose();
  }
  restoreScrollMode();
}

function handleLinkClick(event: MouseEvent) {
  if (stack.length === 0 || event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!(event.target instanceof Element)) return;

  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.target === "_blank" || link.origin !== location.origin) {
    return;
  }
  if (link.pathname + link.search === getPageKey()) return;

  leavingPage = true;
  window.setTimeout(() => {
    leavingPage = false;
  }, 1000);
}

function handleKeyDown(event: KeyboardEvent) {
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    const { onKeyDown } = stack[i];
    if (onKeyDown) {
      onKeyDown(event);
      return;
    }
  }
}

function install() {
  if (installed) return;
  installed = true;
  // After a reload with a pop-up open, its entry is still the current one.
  depth = readDepth();
  pageKey = getPageKey();
  // Capture runs before the Next.js router's own listener.
  window.addEventListener("popstate", handlePopState, true);
  document.addEventListener("click", handleLinkClick, true);
  window.addEventListener("keydown", handleKeyDown);
}

export function openOverlay(entry: OverlayEntry): () => void {
  install();
  stack.push(entry);
  if (depth < stack.length) pushEntry(entry);

  return () => {
    const index = stack.indexOf(entry);
    if (index !== -1) stack.splice(index, 1);
    if (!syncQueued) {
      syncQueued = true;
      queueMicrotask(removeUnusedEntries);
    }
  };
}
