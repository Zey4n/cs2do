import type { ThemeId } from "@/types/cs2do";

export const CS2DO_THEME_IDS = ["classic", "cosmos"] as const satisfies readonly ThemeId[];
export const DEFAULT_THEME_ID: ThemeId = "classic";
export const THEME_STORAGE_KEY = "cs2do.theme.v1";

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  swatches: {
    canvas: string;
    primary: string;
    accent: string;
  };
}

export const CS2DO_THEMES: readonly ThemeDefinition[] = [
  {
    id: "classic",
    name: "Classic",
    description: "Archival paper, UP Maroon & Forest Green",
    swatches: {
      canvas: "#F8F6F1",
      primary: "#7B1113",
      accent: "#0F5132",
    },
  },
  {
    id: "cosmos",
    name: "Cosmos",
    description: "Interstellar nebula, cosmic glass & living starfield",
    swatches: {
      canvas: "#080614",
      primary: "#DF577B",
      accent: "#42BDB9",
    },
  },
] as const;

export function normalizeThemeId(value: string | null | undefined): ThemeId {
  if (value && (CS2DO_THEME_IDS as readonly string[]).includes(value)) {
    return value as ThemeId;
  }
  return DEFAULT_THEME_ID;
}

export function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME_ID;
  try {
    return normalizeThemeId(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function applyThemeToDocument(
  theme: ThemeId,
  persist = true
): void {
  if (typeof document !== "undefined") {
    const html = document.documentElement;
    if (html.dataset.theme !== theme) {
      html.classList.add("cs2do-theme-switching");
      html.dataset.theme = theme;
      void html.offsetHeight;
      window.requestAnimationFrame(() => {
        html.classList.remove("cs2do-theme-switching");
      });
    } else {
      html.dataset.theme = theme;
    }
  }
  if (persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures in restricted/private browsing contexts
    }
  }
}
