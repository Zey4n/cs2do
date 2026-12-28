import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OverlayEntry } from "@/lib/overlay-stack";

type Listener = (event: unknown) => void;

/** A small stand-in for the browser's history and events. */
function createBrowser() {
  const listeners = new Map<string, Listener[]>();
  const entries: { state: unknown }[] = [{ state: { __NA: true } }];
  let index = 0;
  const on = (type: string, fn: Listener) =>
    listeners.set(type, [...(listeners.get(type) ?? []), fn]);
  const routerSaw = vi.fn();

  const emit = (type: string, event: Record<string, unknown>) => {
    let stopped = false;
    const full = {
      stopImmediatePropagation: () => (stopped = true),
      ...event,
    };
    for (const fn of listeners.get(type) ?? []) if (!stopped) fn(full);
    if (type === "popstate" && !stopped) routerSaw();
  };
  const move = (steps: number) => {
    const next = index + steps;
    if (next < 0 || next >= entries.length) return;
    index = next;
    emit("popstate", {});
  };

  const history = {
    scrollRestoration: "auto",
    get state() {
      return entries[index].state;
    },
    pushState(state: unknown) {
      entries.splice(index + 1);
      entries.push({ state });
      index += 1;
    },
    replaceState(state: unknown) {
      entries[index] = { state };
    },
    go: (steps: number) => void setTimeout(() => move(steps), 0),
  };
  const location = { pathname: "/", search: "", origin: "https://x.test" };

  return {
    window: {
      history,
      location,
      addEventListener: on,
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    },
    document: { addEventListener: on },
    location,
    move,
    press: (key: string) => emit("keydown", { key }),
    routerSaw,
    position: () => index,
  };
}

let browser: ReturnType<typeof createBrowser>;
let openOverlay: (entry: OverlayEntry) => () => void;

const settle = () => vi.advanceTimersByTimeAsync(20);

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  browser = createBrowser();
  vi.stubGlobal("window", browser.window);
  vi.stubGlobal("document", browser.document);
  vi.stubGlobal("location", browser.location);
  ({ openOverlay } = await import("@/lib/overlay-stack"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("openOverlay", () => {
  it("closes only the top pop-up when Back is pressed", async () => {
    const closeSheet = vi.fn();
    const closeQuestion = vi.fn();
    openOverlay({ onClose: closeSheet });
    openOverlay({ onClose: closeQuestion });

    browser.move(-1);
    await settle();
    expect(closeQuestion).toHaveBeenCalledTimes(1);
    expect(closeSheet).not.toHaveBeenCalled();

    browser.move(-1);
    await settle();
    expect(closeSheet).toHaveBeenCalledTimes(1);
    expect(browser.position()).toBe(0);
    expect(browser.routerSaw).not.toHaveBeenCalled();
  });

  it("leaves no extra history step when closed with a button", async () => {
    const close = openOverlay({ onClose: vi.fn() });
    expect(browser.position()).toBe(1);

    close();
    await settle();
    expect(browser.position()).toBe(0);
  });

  it("reuses the step when one pop-up replaces another", async () => {
    const closeSecond = vi.fn();
    const closeFirst = openOverlay({ onClose: vi.fn() });
    closeFirst();
    openOverlay({ onClose: closeSecond });
    await settle();
    expect(browser.position()).toBe(1);

    browser.move(-1);
    await settle();
    expect(closeSecond).toHaveBeenCalledTimes(1);
    expect(browser.position()).toBe(0);
  });

  it("stays open while it is busy", async () => {
    const onClose = vi.fn();
    let busy = true;
    openOverlay({ onClose, isBusy: () => busy });

    browser.move(-1);
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(browser.position()).toBe(1);

    busy = false;
    browser.move(-1);
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not get stuck when Forward returns to a closed pop-up", async () => {
    openOverlay({ onClose: vi.fn() });
    browser.move(-1);
    await settle();

    browser.move(1);
    await settle();
    expect(browser.position()).toBe(0);
  });

  it("sends key presses to the top pop-up only", () => {
    const lower = vi.fn();
    const upper = vi.fn();
    openOverlay({ onClose: vi.fn(), onKeyDown: lower });
    const closeUpper = openOverlay({ onClose: vi.fn(), onKeyDown: upper });

    browser.press("Escape");
    expect(upper).toHaveBeenCalledTimes(1);
    expect(lower).not.toHaveBeenCalled();

    closeUpper();
    browser.press("Escape");
    expect(lower).toHaveBeenCalledTimes(1);
  });
});
