import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowLeft, CloudHail, Sun, Moon, Monitor } from "lucide-react";
import { getStoredTheme, setStoredTheme, type Theme } from "@/lib/theme";
import { toast } from "sonner";

export default function ImpostazioniPage() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(getStoredTheme());
  }, []);

  function handleThemeChange(next: Theme) {
    setTheme(next);
    setStoredTheme(next);
    toast.success("Tema aggiornato");
  }

  const themeOptions: { value: Theme; label: string; Icon: React.ElementType }[] = [
    { value: "light", label: "Chiaro", Icon: Sun },
    { value: "dark", label: "Scuro", Icon: Moon },
    { value: "system", label: "Sistema", Icon: Monitor },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6">
        <Link to="/" className="flex items-center gap-2">
          <CloudHail className="h-7 w-7 text-primary" />
          <span className="text-lg font-semibold tracking-tight">Grandine Live</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Mappa
        </Link>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-20">
        <h1 className="text-2xl font-bold tracking-tight">Impostazioni</h1>

        {/* Theme */}
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-medium">Tema</h2>
          <div className="grid grid-cols-3 gap-3">
            {themeOptions.map(({ value, label, Icon }) => (
              <button
                key={value}
                onClick={() => handleThemeChange(value)}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-medium transition ${
                  theme === value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* App info */}
        <section className="mt-8 rounded-2xl border border-border bg-card p-5 text-sm">
          <h2 className="font-medium">Informazioni</h2>
          <div className="mt-3 space-y-2 text-muted-foreground">
            <div className="flex justify-between">
              <span>Versione</span>
              <span>1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span>Dati meteo</span>
              <span>Open-Meteo (gratuito)</span>
            </div>
            <div className="flex justify-between">
              <span>Radar</span>
              <span>RainViewer API</span>
            </div>
          </div>
        </section>

        {/* Links */}
        <section className="mt-6 space-y-2 text-sm">
          <Link to="/privacy" className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 hover:bg-muted">
            <span>Privacy Policy</span>
            <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground" />
          </Link>
          <Link to="/pro" className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 hover:bg-muted">
            <span>Grandine Live Pro</span>
            <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground" />
          </Link>
        </section>
      </main>
    </div>
  );
}
