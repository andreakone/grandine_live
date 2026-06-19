import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, CloudHail, Bell, BellOff, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Place = { name: string; latitude: number; longitude: number; admin1?: string };
const SAVED_KEY = "grandine.saved-cities.v1";

function loadSaved(): Place[] {
  try { const r = localStorage.getItem(SAVED_KEY); return r ? JSON.parse(r) : []; } catch { return []; }
}

export default function NotifichePage() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [saved, setSaved] = useState<Place[]>([]);
  const [subscribed, setSubscribed] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { navigate("/auth"); return; }
      setAuthed(true);
    });
    setSaved(loadSaved());
  }, [navigate]);

  function toggleCity(key: string) {
    setSubscribed((s) => ({ ...s, [key]: !s[key] }));
    toast.success(subscribed[key] ? "Allerta disattivata" : "Allerta attivata 🔔");
  }

  if (authed === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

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
        <h1 className="text-2xl font-bold tracking-tight">Notifiche grandine</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Attiva le allerte per le città salvate. Riceverai una notifica push quando è prevista grandine.
        </p>

        {saved.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-6 text-center">
            <Bell className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              Nessuna città salvata. Torna alla mappa, cerca una città e salvala con la stella.
            </p>
            <Link
              to="/"
              className="mt-4 inline-block rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Vai alla mappa
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {saved.map((c, i) => {
              const key = `${c.latitude}-${c.longitude}`;
              const on = subscribed[key] ?? false;
              return (
                <div key={i} className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-4">
                  <div>
                    <div className="text-sm font-medium">{c.name}</div>
                    {c.admin1 && <div className="text-xs text-muted-foreground">{c.admin1}</div>}
                  </div>
                  <button
                    onClick={() => toggleCity(key)}
                    disabled={loading}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      on ? "border-primary/40 bg-primary/15 text-primary" : "border-border bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {on ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                    {on ? "Attiva" : "Disattiva"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-8 rounded-2xl border border-border bg-card/50 p-4 text-xs text-muted-foreground">
          <strong className="text-foreground">Nota:</strong> Le notifiche push richiedono l'app Android. Sul browser riceverai allerte soltanto se la pagina è aperta.
        </div>
      </main>
    </div>
  );
}
