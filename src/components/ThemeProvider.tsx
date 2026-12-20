"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

const ThemeContext = createContext<{
  theme: Theme;
  toggle: (button: HTMLButtonElement) => void;
}>({
  theme: "dark",
  toggle: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const busy = useRef(false);

  useEffect(() => {
    let stored: Theme = "dark";
    try {
      if (localStorage.getItem("theme") === "light") stored = "light";
    } catch { /* Storage is optional. */ }
    document.documentElement.classList.toggle("dark", stored === "dark");
    document.documentElement.classList.toggle("light", stored === "light");
    setTheme(stored);
  }, []);

  // Paper / Night's reveal starts at the actual control, including keyboard activation.
  const toggle = async (button: HTMLButtonElement) => {
    if (busy.current) return;
    const next = theme === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.classList.toggle("dark", next === "dark");
      document.documentElement.classList.toggle("light", next === "light");
      setTheme(next);
      try { localStorage.setItem("theme", next); } catch { /* Session only. */ }
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!document.startViewTransition || motion.matches) return apply();

    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => flushSync(apply));
    busy.current = true;
    const skip = () => transition.skipTransition();
    motion.addEventListener("change", skip);
    try {
      await transition.ready;
      document.documentElement.animate({
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
      }, { duration: 700, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" });
      await transition.finished;
    } catch {
      // A skipped transition still commits its update.
      skip();
    } finally {
      busy.current = false;
      motion.removeEventListener("change", skip);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}
