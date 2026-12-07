import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ThemeMode = "dark" | "light";

type ThemeContextValue = {
  theme: ThemeMode;
  toggleTheme: (origin?: { x: number; y: number }) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "qi.theme";

function readInitial(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* ignore */
  }
  return "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() =>
    typeof window === "undefined" ? "dark" : readInitial(),
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    const x = origin?.x ?? window.innerWidth - 48;
    const y = origin?.y ?? 48;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const reduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const apply = () => {
      document.documentElement.setAttribute("data-theme", next);
      setTheme(next);
      localStorage.setItem(STORAGE_KEY, next);
    };

    // View Transitions API with circular reveal
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!reduced && typeof doc.startViewTransition === "function") {
      const transition = doc.startViewTransition(apply);
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 560,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          /* ignore */
        });
      return;
    }

    // Fallback wave overlay
    if (!reduced) {
      const wave = document.createElement("div");
      wave.className = "qi-theme-wave";
      wave.style.setProperty("--qi-wave-x", `${x}px`);
      wave.style.setProperty("--qi-wave-y", `${y}px`);
      wave.style.setProperty("--qi-wave-color", next === "light" ? "#F7F3EA" : "#0B1210");
      document.body.appendChild(wave);
      requestAnimationFrame(() => wave.classList.add("is-expanding"));
      window.setTimeout(() => {
        apply();
        wave.classList.add("is-done");
        window.setTimeout(() => wave.remove(), 220);
      }, 420);
      return;
    }

    apply();
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme outside provider");
  return ctx;
}
