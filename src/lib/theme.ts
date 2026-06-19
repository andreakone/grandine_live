export type Theme = "light" | "dark" | "system";
const KEY = "grandine.theme.v1";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const v = localStorage.getItem(KEY);
  if (v === "light" || v === "dark" || v === "system") return v;
  return "dark";
}

export function setStoredTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, theme);
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else if (theme === "light") root.classList.remove("dark");
  else {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.matches) root.classList.add("dark");
    else root.classList.remove("dark");
  }
}
