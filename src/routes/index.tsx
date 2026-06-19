import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CloudHail, Search, MapPin, Loader2, AlertTriangle,
  CloudLightning, CloudRain, Cloud, Sun, Snowflake,
  Star, X, Bell, Sparkles, Settings,
} from "lucide-react";
import { RadarMap } from "@/components/RadarMap";
import { ThemeToggle } from "@/components/ThemeToggle";
import { showInterstitialNow, showBanner } from "@/lib/ads";
import { HAIL_CODES, STORM_CODES, describeCode, evaluateRisk, type Forecast } from "@/lib/hail-risk";

type Place = { name: string; country?: string; admin1?: string; latitude: number; longitude: number };

const DEFAULT_PLACE: Place = { name: "Milano", country: "Italia", admin1: "Lombardia", latitude: 45.4642, longitude: 9.19 };
const SAVED_KEY = "grandine.saved-cities.v1";
const TEMP_UNIT_KEY = "grandine.temp-unit.v1";

function loadSaved(): Place[] {
  try { const r = localStorage.getItem(SAVED_KEY); return r ? JSON.parse(r) : []; } catch { return []; }
}
function loadTempUnit(): "C" | "F" {
  return localStorage.getItem(TEMP_UNIT_KEY) === "F" ? "F" : "C";
}
function formatTemp(c: number, unit: "C" | "F") {
  return unit === "C" ? `${Math.round(c)}°` : `${Math.round(c * 9 / 5 + 32)}°`;
}

function CodeIcon({ code, className }: { code: number; className?: string }) {
  if (HAIL_CODES.has(code)) return <CloudHail className={className} />;
  if (code === 95) return <CloudLightning className={className} />;
  if (code >= 71 && code <= 77) return <Snowflake className={className} />;
  if (code >= 51 && code <= 82) return <CloudRain className={className} />;
  if (code === 0) return <Sun className={className} />;
  return <Cloud className={className} />;
}

function cardStyle(code: number): { border: string; bg: string; icon: string } {
  if (HAIL_CODES.has(code)) return { border: "hsl(0 84% 60% / 0.6)", bg: "hsl(0 84% 60% / 0.08)", icon: "hsl(0 84% 60%)" };
  if (code === 95) return { border: "hsl(270 60% 65% / 0.5)", bg: "hsl(270 60% 60% / 0.08)", icon: "hsl(270 60% 65%)" };
  if (code >= 71 && code <= 77) return { border: "hsl(199 100% 75% / 0.5)", bg: "hsl(199 100% 75% / 0.08)", icon: "hsl(199 100% 75%)" };
  if (code >= 51 && code <= 82) return { border: "hsl(213 100% 65% / 0.5)", bg: "hsl(213 100% 65% / 0.08)", icon: "hsl(213 100% 65%)" };
  if (code === 0) return { border: "hsl(43 96% 56% / 0.5)", bg: "hsl(43 96% 56% / 0.08)", icon: "hsl(43 96% 56%)" };
  return { border: "hsl(217 32% 17%)", bg: "hsl(222 47% 9% / 0.4)", icon: "hsl(210 100% 60%)" };
}

export default function HomePage() {
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [saved, setSaved] = useState<Place[]>([]);
  const [mounted, setMounted] = useState(false);
  const [tempUnit, setTempUnit] = useState<"C" | "F">("C");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const radarRef = useRef<HTMLElement | null>(null);
  const radarSeenRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    setSaved(loadSaved());
    setTempUnit(loadTempUnit());
    void showBanner();
  }, []);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(TEMP_UNIT_KEY, tempUnit);
  }, [tempUnit, mounted]);

  useEffect(() => {
    if (!mounted) return;
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch {}
  }, [saved, mounted]);

  // Radar intersection → interstitial
  useEffect(() => {
    if (!mounted) return;
    const el = radarRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && !radarSeenRef.current) {
          radarSeenRef.current = true;
          void showInterstitialNow();
          io.disconnect();
          break;
        }
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [mounted]);

  const isSaved = useMemo(
    () => saved.some((s) => Math.abs(s.latitude - place.latitude) < 0.01 && Math.abs(s.longitude - place.longitude) < 0.01),
    [saved, place]
  );

  function toggleSave() {
    if (isSaved) {
      setSaved((s) => s.filter((c) => !(Math.abs(c.latitude - place.latitude) < 0.01 && Math.abs(c.longitude - place.longitude) < 0.01)));
    } else {
      setSaved((s) => [...s, place].slice(0, 12));
    }
  }

  // Fetch weather
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m,precipitation&hourly=weather_code,temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,precipitation_probability,cape&daily=temperature_2m_max,temperature_2m_min&forecast_days=2&timezone=auto`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Errore di rete");
        const data = await res.json() as Forecast;
        if (cancelled) return;
        setForecast(data);
        setUpdatedAt(new Date());
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Errore");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    const id = setInterval(load, 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [place.latitude, place.longitude]);

  // Search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=it&format=json`);
        const data = await res.json();
        setResults(data?.results ?? []);
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 300);
  }, [query]);

  const risk = useMemo(() => evaluateRisk(forecast), [forecast]);

  function useGeolocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setPlace({ name: "La mia posizione", latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => setError("Impossibile ottenere la posizione")
    );
  }

  const nextHours = useMemo(() => {
    if (!forecast) return [];
    const nowIdx = forecast.hourly.time.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600_000);
    const start = Math.max(0, nowIdx);
    return forecast.hourly.time.slice(start, start + 12).map((t, i) => ({
      time: t,
      code: forecast.hourly.weather_code[start + i],
      temp: forecast.hourly.temperature_2m[start + i],
      feelsLike: forecast.hourly.apparent_temperature[start + i],
      humidity: forecast.hourly.relative_humidity_2m[start + i],
      precip: forecast.hourly.precipitation[start + i],
      prob: forecast.hourly.precipitation_probability[start + i],
      cape: forecast.hourly.cape?.[start + i] ?? 0,
    }));
  }, [forecast]);

  const toneClass =
    risk.tone === "high" ? "bg-destructive/15 text-destructive border-destructive/40"
    : risk.tone === "mid" ? "bg-accent/15 text-accent border-accent/40"
    : "bg-primary/10 text-primary border-primary/30";

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Background gradient */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-60"
        style={{ background: "radial-gradient(1200px 600px at 10% -10%, hsl(222 80% 25% / 0.6), transparent 60%), radial-gradient(900px 500px at 110% 10%, hsl(210 100% 40% / 0.3), transparent 60%)" }}
      />

      <header className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-5 sm:py-6">
        <div className="flex min-w-0 items-center gap-2">
          <CloudHail className="h-6 w-6 shrink-0 text-primary sm:h-7 sm:w-7" />
          <span className="truncate text-base font-semibold tracking-tight sm:text-lg">Grandine Live</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <Link
            to="/pro"
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary backdrop-blur transition hover:bg-primary/20 sm:px-3 sm:text-sm"
          >
            <Sparkles className="h-4 w-4" /> <span>Pro</span>
          </Link>
          <Link
            to="/notifiche"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/60 text-muted-foreground backdrop-blur transition hover:text-foreground sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
            aria-label="Notifiche"
          >
            <Bell className="h-4 w-4" /> <span className="hidden sm:inline">Notifiche</span>
          </Link>
          <Link
            to="/impostazioni"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/60 text-muted-foreground backdrop-blur transition hover:text-foreground"
            aria-label="Impostazioni"
          >
            <Settings className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          <button
            onClick={useGeolocation}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/60 text-muted-foreground backdrop-blur transition hover:text-foreground sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm"
            aria-label="Usa la mia posizione"
          >
            <MapPin className="h-4 w-4" /> <span className="hidden sm:inline">Posizione</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-5">
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
          Meteo grandine <span className="text-primary">in tempo reale</span>
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Allerte istantanee, intensità delle precipitazioni e instabilità atmosferica per qualsiasi località.
        </p>

        {/* Search */}
        <div className="relative mt-6 max-w-xl">
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-card/70 px-4 py-3 shadow-lg shadow-black/20 backdrop-blur">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca una città…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {searching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
          {results.length > 0 && (
            <ul className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-popover shadow-xl">
              {results.map((r, i) => (
                <li key={`${r.latitude}-${r.longitude}-${i}`}>
                  <button
                    onClick={() => { setPlace(r); setQuery(""); setResults([]); }}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-muted"
                  >
                    <span>{r.name}</span>
                    <span className="text-xs text-muted-foreground">{[r.admin1, r.country].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Saved cities */}
        {saved.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {saved.map((c, i) => {
              const active = Math.abs(c.latitude - place.latitude) < 0.01 && Math.abs(c.longitude - place.longitude) < 0.01;
              return (
                <div
                  key={i}
                  className={`group inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition ${
                    active ? "border-primary/60 bg-primary/15 text-primary" : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <button onClick={() => setPlace(c)} className="inline-flex items-center gap-1.5">
                    <Star className="h-3 w-3" fill="currentColor" />
                    {c.name}
                  </button>
                  <button
                    onClick={() => setSaved((s) => s.filter((_, j) => j !== i))}
                    className="ml-1 opacity-50 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Hero */}
        <section className="mt-8 grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-3xl border border-border bg-card/70 p-4 backdrop-blur sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {place.name}{place.admin1 ? `, ${place.admin1}` : ""}
                </div>
                <div className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${toneClass}`}>
                  {risk.tone === "high" && <AlertTriangle className="h-3.5 w-3.5" />}
                  {risk.label}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{risk.detail}</p>
                <button
                  onClick={toggleSave}
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition ${
                    isSaved ? "border-accent/50 bg-accent/15 text-accent" : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Star className="h-3 w-3" fill={isSaved ? "currentColor" : "none"} />
                  {isSaved ? "Salvata" : "Salva città"}
                </button>
              </div>
              {forecast && (
                <div className="shrink-0 text-right">
                  <CodeIcon code={forecast.current.weather_code} className="ml-auto h-10 w-10 text-primary sm:h-14 sm:w-14" />
                  <div className="mt-1 text-xs text-muted-foreground">{describeCode(forecast.current.weather_code)}</div>
                </div>
              )}
            </div>

            {loading && !forecast ? (
              <div className="mt-8 flex h-32 items-center justify-center text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Caricamento…
              </div>
            ) : error ? (
              <div className="mt-8 text-sm text-destructive">{error}</div>
            ) : forecast ? (
              <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-4">
                <Stat
                  label="Temperatura"
                  value={`${Math.round(forecast.current.temperature_2m)}°`}
                  hint={forecast.daily ? `min ${Math.round(forecast.daily.temperature_2m_min[0])}° · max ${Math.round(forecast.daily.temperature_2m_max[0])}°` : undefined}
                />
                <Stat label="Precipitazioni" value={`${forecast.current.precipitation.toFixed(1)} mm`} />
                <Stat label="Vento" value={`${Math.round(forecast.current.wind_speed_10m)} km/h`} />
              </div>
            ) : null}

            {updatedAt && (
              <div className="mt-6 text-xs text-muted-foreground">
                Aggiornato alle {updatedAt.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })} · aggiornamento automatico ogni minuto
              </div>
            )}
          </div>

          {/* CAPE card */}
          <div className="rounded-3xl border border-border bg-card/70 p-4 backdrop-blur sm:p-6">
            <div className="text-sm font-medium">Instabilità atmosferica</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Il CAPE misura l'energia disponibile per i temporali. Sopra 1500 J/kg aumenta il rischio grandine.
            </p>
            <div className="mt-4 space-y-2">
              {nextHours.slice(0, 6).map((h) => {
                const pct = Math.min(100, (h.cape / 3000) * 100);
                const tone = h.cape > 1500 ? "bg-destructive" : h.cape > 800 ? "bg-accent" : "bg-primary";
                return (
                  <div key={h.time} className="flex items-center gap-2 text-xs">
                    <span className="w-12 tabular-nums text-muted-foreground">
                      {new Date(h.time).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-14 text-right tabular-nums text-muted-foreground">{Math.round(h.cape)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Radar */}
        <section ref={radarRef as React.RefObject<HTMLElement>} className="mt-6">
          {mounted ? (
            <RadarMap lat={place.latitude} lon={place.longitude} placeName={place.name} />
          ) : (
            <div className="h-[440px] rounded-3xl border border-border bg-card/60" />
          )}
        </section>

        {/* Hourly */}
        <section className="mt-6 rounded-3xl border border-border bg-card/70 p-4 backdrop-blur sm:p-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-medium">Prossime 12 ore</h2>
              <span className="text-xs text-muted-foreground">Temperatura, precipitazioni e codice meteo</span>
            </div>
            <div className="inline-flex items-center self-start rounded-full border border-border bg-background/40 p-0.5 text-xs">
              {(["C", "F"] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => setTempUnit(u)}
                  className={`rounded-full px-2.5 py-1 transition ${tempUnit === u ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>
          <div className="-mx-2 flex gap-2 overflow-x-auto px-2 pb-1">
            {nextHours.map((h, i) => {
              const cs = cardStyle(h.code);
              return (
                <div
                  key={i}
                  className="flex min-w-[88px] flex-col items-center rounded-2xl border px-3 py-3 text-center transition"
                  style={{ borderColor: cs.border, backgroundColor: cs.bg }}
                >
                  <div className="text-xs text-muted-foreground">
                    {new Date(h.time).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div className="text-sm font-semibold tabular-nums">{formatTemp(h.temp, tempUnit)}</div>
                  <div className="text-[10px] leading-tight text-muted-foreground">{formatTemp(h.feelsLike, tempUnit)} perc.</div>
                  <div className="text-[10px] leading-tight text-muted-foreground">{h.humidity}% umidità</div>
                  <span style={{ color: cs.icon }}>
                    <CodeIcon code={h.code} className="my-1 h-6 w-6" />
                  </span>
                  <div className="text-xs font-medium">{h.prob ?? 0}%</div>
                  <div className="text-[10px] text-muted-foreground">{h.precip.toFixed(1)} mm</div>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="mt-8 text-center text-xs text-muted-foreground">
          Dati forniti da Open-Meteo · WMO codici 96/99 = grandine ·{" "}
          <Link to="/privacy" className="underline hover:text-foreground">Privacy</Link>
        </footer>
      </main>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background/40 px-3 py-3 sm:px-4">
      <div className="text-[11px] text-muted-foreground sm:text-xs">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</div>
      {hint && <div className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">{hint}</div>}
    </div>
  );
}
