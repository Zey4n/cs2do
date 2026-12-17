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

export function clearStoredTheme(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Ignore storage failures in restricted/private browsing contexts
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

export function resetThemeToDefault(): void {
  clearStoredTheme();
  applyThemeToDocument(DEFAULT_THEME_ID, false);
}

export function buildThemeBootstrapScript(supabaseConfigured: boolean): string {
  const key = JSON.stringify(THEME_STORAGE_KEY);
  const valid = JSON.stringify(CS2DO_THEME_IDS);
  const fallback = JSON.stringify(DEFAULT_THEME_ID);

  if (supabaseConfigured) {
    return `(function(){try{var hasSession=/(?:^|;\\s*)sb-[^=]+-auth-token(?:\\.\\d+)?=/.test(document.cookie||"");if(!hasSession){localStorage.removeItem(${key});document.documentElement.dataset.theme=${fallback};return;}var t=localStorage.getItem(${key});var valid=${valid};document.documentElement.dataset.theme=t&&valid.indexOf(t)!==-1?t:${fallback};}catch(e){}})();`;
  }

  return `(function(){try{var raw=localStorage.getItem("cs2do_demo_state_v1");var isGuest=!raw;if(raw){var parsed=JSON.parse(raw);isGuest=!parsed||parsed.activePersona==="guest";}if(isGuest){localStorage.removeItem(${key});document.documentElement.dataset.theme=${fallback};return;}var t=localStorage.getItem(${key});var valid=${valid};document.documentElement.dataset.theme=t&&valid.indexOf(t)!==-1?t:${fallback};}catch(e){}})();`;
}
