import vm from "node:vm";
import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_ID,
  THEME_STORAGE_KEY,
  buildThemeBootstrapScript,
  clearStoredTheme,
  normalizeThemeId,
  resetThemeToDefault,
} from "@/lib/constants/themes";

function createMockStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function runBootstrapScript(
  supabaseConfigured: boolean,
  options: { cookie?: string; initialStorage?: Record<string, string> } = {}
) {
  const localStorage = createMockStorage(options.initialStorage);
  const document = {
    cookie: options.cookie ?? "",
    documentElement: {
      dataset: { theme: DEFAULT_THEME_ID } as Record<string, string>,
    },
  };

  const script = buildThemeBootstrapScript(supabaseConfigured);
  vm.runInNewContext(script, { localStorage, document });

  return {
    theme: document.documentElement.dataset.theme,
    storedTheme: localStorage.getItem(THEME_STORAGE_KEY),
  };
}

const originalWindow = globalThis.window;
const originalDocument = globalThis.document;

afterEach(() => {
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window;
  } else {
    globalThis.window = originalWindow;
  }
  if (originalDocument === undefined) {
    delete (globalThis as { document?: unknown }).document;
  } else {
    globalThis.document = originalDocument;
  }
});

describe("normalizeThemeId", () => {
  it("keeps valid theme IDs and falls back to classic for invalid/nullish values", () => {
    expect(normalizeThemeId("classic")).toBe("classic");
    expect(normalizeThemeId("cosmos")).toBe("cosmos");
    expect(normalizeThemeId("unknown")).toBe("classic");
    expect(normalizeThemeId(null)).toBe("classic");
    expect(normalizeThemeId(undefined)).toBe("classic");
  });
});

describe("clearStoredTheme & resetThemeToDefault", () => {
  it("clears stored theme and restores document theme to classic", () => {
    const localStorage = createMockStorage({ [THEME_STORAGE_KEY]: "cosmos" });
    const classes = new Set<string>();
    const html = {
      dataset: { theme: "cosmos" } as Record<string, string>,
      classList: {
        add(name: string) {
          classes.add(name);
        },
        remove(name: string) {
          classes.delete(name);
        },
      },
      offsetHeight: 0,
    };

    (globalThis as { window: unknown }).window = {
      localStorage,
      requestAnimationFrame(cb: () => void) {
        cb();
        return 1;
      },
    };
    (globalThis as { document: unknown }).document = {
      documentElement: html,
    };

    clearStoredTheme();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    localStorage.setItem(THEME_STORAGE_KEY, "cosmos");
    html.dataset.theme = "cosmos";

    resetThemeToDefault();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(html.dataset.theme).toBe("classic");
    expect(classes.has("cs2do-theme-switching")).toBe(false);
  });
});

describe("buildThemeBootstrapScript (Supabase mode)", () => {
  it("forces classic and clears stored cosmos when logged out", () => {
    const res = runBootstrapScript(true, {
      cookie: "",
      initialStorage: { [THEME_STORAGE_KEY]: "cosmos" },
    });
    expect(res.theme).toBe("classic");
    expect(res.storedTheme).toBeNull();
  });

  it("ignores non-session PKCE code verifier cookies and stays classic", () => {
    const res = runBootstrapScript(true, {
      cookie: "sb-ppfwwtokgayuotgnosdf-auth-token-code-verifier=abc123",
      initialStorage: { [THEME_STORAGE_KEY]: "cosmos" },
    });
    expect(res.theme).toBe("classic");
    expect(res.storedTheme).toBeNull();
  });

  it("restores stored cosmos when standard Supabase auth-token cookie exists", () => {
    const res = runBootstrapScript(true, {
      cookie: "foo=bar; sb-ppfwwtokgayuotgnosdf-auth-token=base64-jwt",
      initialStorage: { [THEME_STORAGE_KEY]: "cosmos" },
    });
    expect(res.theme).toBe("cosmos");
    expect(res.storedTheme).toBe("cosmos");
  });

  it("restores stored cosmos when chunked Supabase auth-token.0 cookie exists", () => {
    const res = runBootstrapScript(true, {
      cookie: "sb-ppfwwtokgayuotgnosdf-auth-token.0=chunk0; sb-ppfwwtokgayuotgnosdf-auth-token.1=chunk1",
      initialStorage: { [THEME_STORAGE_KEY]: "cosmos" },
    });
    expect(res.theme).toBe("cosmos");
    expect(res.storedTheme).toBe("cosmos");
  });
});

describe("buildThemeBootstrapScript (Demo mode)", () => {
  it("forces classic and clears stored cosmos when demo persona is guest", () => {
    const res = runBootstrapScript(false, {
      initialStorage: {
        [THEME_STORAGE_KEY]: "cosmos",
        cs2do_demo_state_v1: JSON.stringify({ activePersona: "guest" }),
      },
    });
    expect(res.theme).toBe("classic");
    expect(res.storedTheme).toBeNull();
  });

  it("forces classic when demo state does not exist yet", () => {
    const res = runBootstrapScript(false, {
      initialStorage: {
        [THEME_STORAGE_KEY]: "cosmos",
      },
    });
    expect(res.theme).toBe("classic");
    expect(res.storedTheme).toBeNull();
  });

  it("restores stored cosmos when demo persona is signed in", () => {
    const res = runBootstrapScript(false, {
      initialStorage: {
        [THEME_STORAGE_KEY]: "cosmos",
        cs2do_demo_state_v1: JSON.stringify({ activePersona: "block_rep" }),
      },
    });
    expect(res.theme).toBe("cosmos");
    expect(res.storedTheme).toBe("cosmos");
  });
});
