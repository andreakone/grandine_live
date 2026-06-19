import { Sun, Moon } from "lucide-react";
import { getStoredTheme, setStoredTheme } from "@/lib/theme";
import { useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState(getStoredTheme);
  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  function toggle() {
    const next = isDark ? "light" : "dark";
    setTheme(next);
    setStoredTheme(next);
  }

  return (
    <button
      onClick={toggle}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/60 text-muted-foreground backdrop-blur transition hover:text-foreground"
      aria-label="Cambia tema"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
