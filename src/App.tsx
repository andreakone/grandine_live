import { Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { useEffect } from "react";
import HomePage from "./routes/index";
import ProPage from "./routes/pro";
import AuthPage from "./routes/auth";
import NotifichePage from "./routes/notifiche";
import ImpostazioniPage from "./routes/impostazioni";
import PrivacyPage from "./routes/privacy";
import { getStoredTheme } from "./lib/theme";

export default function App() {
  useEffect(() => {
    const theme = getStoredTheme();
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else if (theme === "light") {
      root.classList.remove("dark");
    } else {
      // system
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.matches) root.classList.add("dark");
      const handler = (e: MediaQueryListEvent) => {
        if (e.matches) root.classList.add("dark");
        else root.classList.remove("dark");
      };
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
  }, []);

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/pro" element={<ProPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/notifiche" element={<NotifichePage />} />
        <Route path="/impostazioni" element={<ImpostazioniPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>
      <Toaster richColors position="top-center" />
    </>
  );
}
