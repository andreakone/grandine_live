import { useEffect, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";

type Frame = { time: number; path: string };
type ApiResponse = {
  host: string;
  radar: { past: Frame[]; nowcast: Frame[] };
};

export function RadarMap({ lat, lon, placeName }: { lat: number; lon: number; placeName: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const layersRef = useRef<any[]>([]);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [host, setHost] = useState("");
  const [idx, setIdx] = useState(0);
  const [liveIdx, setLiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  // Init map
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, {
        center: [lat, lon],
        zoom: 7,
        maxZoom: 7,
        zoomControl: true,
        attributionControl: false,
      });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 7,
        subdomains: "abcd",
      }).addTo(map);
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:14px;height:14px;border-radius:9999px;background:#3b9eff;box-shadow:0 0 0 4px rgba(59,158,255,0.3),0 0 0 10px rgba(59,158,255,0.15)"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      markerRef.current = L.marker([lat, lon], { icon }).addTo(map);
      mapRef.current = map;

      const toggleZoom = (enable: boolean) => {
        const method = enable ? "enable" : "disable";
        map.scrollWheelZoom[method]();
        map.touchZoom[method]();
        map.doubleClickZoom[method]();
        map.boxZoom[method]();
      };
      const observer = new IntersectionObserver(
        ([entry]) => toggleZoom(entry.isIntersecting),
        { threshold: 0 }
      );
      observer.observe(containerRef.current!);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update center
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView([lat, lon], mapRef.current.getZoom());
      if (markerRef.current) markerRef.current.setLatLng([lat, lon]);
    }
  }, [lat, lon]);

  // Fetch radar frames
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
        const data: ApiResponse = await res.json();
        if (cancelled) return;
        const all = [...data.radar.past, ...data.radar.nowcast];
        setHost(data.host);
        setFrames(all);
        const last = Math.max(0, data.radar.past.length - 1);
        setLiveIdx(last);
        setIdx(last);
      } catch {}
    }
    load();
    const id = setInterval(load, 5 * 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  // Animate
  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % frames.length), 700);
    return () => clearInterval(id);
  }, [playing, frames.length]);

  // Render frame
  useEffect(() => {
    (async () => {
      if (!mapRef.current || !host || frames.length === 0) return;
      const L = (await import("leaflet")).default;
      const frame = frames[idx];
      const url = `${host}${frame.path}/256/{z}/{x}/{y}/4/1_1.png`;
      const layer = L.tileLayer(url, { opacity: 0, zIndex: 5, tileSize: 256, maxZoom: 7 }).addTo(mapRef.current);
      layer.once("load", () => {
        layer.setOpacity(0.75);
        const previous = layersRef.current.filter((l) => l !== layer);
        layersRef.current = [layer];
        for (const old of previous) { try { old.remove(); } catch {} }
      });
      layersRef.current.push(layer);
    })();
  }, [idx, host, frames]);

  const currentFrameDate = frames[idx]?.time ? new Date(frames[idx].time * 1000) : null;
  const currentTime = currentFrameDate
    ? currentFrameDate.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })
    : "—";
  const isFuture = !!currentFrameDate && currentFrameDate.getTime() > Date.now() + 60_000;

  const liveFrameDate = frames[liveIdx]?.time ? new Date(frames[liveIdx].time * 1000) : null;
  const liveTime = liveFrameDate
    ? liveFrameDate.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "—";
  const liveAgoMin = liveFrameDate
    ? Math.max(0, Math.round((Date.now() - liveFrameDate.getTime()) / 60000))
    : null;

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card/70 backdrop-blur">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-medium">Radar in tempo reale</h2>
          <p className="truncate text-xs text-muted-foreground">{placeName} · ultime 2 ore + nowcast</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs">
          <span className={`hidden sm:inline ${isFuture ? "text-accent" : "text-muted-foreground"}`}>
            {isFuture ? "Previsione " : ""}{currentTime}
          </span>
          <button
            onClick={() => { setPlaying(false); setIdx(liveIdx); }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
              idx === liveIdx && !playing
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-background/60 hover:bg-muted"
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Live
          </button>
          <button
            onClick={() => mapRef.current?.setView([lat, lon], 7)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-xs hover:bg-muted"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Centra</span>
          </button>
          <button
            onClick={() => setPlaying((p) => !p)}
            className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs hover:bg-muted"
          >
            {playing ? "Pausa" : "Play"}
          </button>
        </div>
      </div>

      <div className="relative mt-3 sm:mt-4">
        <div
          ref={containerRef}
          className="h-[260px] w-full sm:h-[360px]"
          style={{ background: "#0a0f1a" }}
        />
        <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-col gap-1 rounded-lg border border-border/60 bg-background/80 px-2.5 py-1.5 text-[11px] leading-tight shadow-md backdrop-blur">
          <div className="flex items-center gap-1.5">
            <span className={`font-semibold ${isFuture ? "text-accent" : "text-foreground"}`}>
              {isFuture ? "Previsione" : "Frame"} {currentTime}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            <span>Live: {liveTime}{liveAgoMin !== null ? ` · ${liveAgoMin === 0 ? "adesso" : `${liveAgoMin}m fa`}` : ""}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3 text-[10px] text-muted-foreground sm:px-5">
        <span className="font-medium text-foreground">Intensità:</span>
        <LegendDot color="#3b82f6" label="Pioggia debole" />
        <LegendDot color="#22c55e" label="Moderata" />
        <LegendDot color="#eab308" label="Forte" />
        <LegendDot color="#ef4444" label="Burrasca" />
        <LegendDot color="#ec4899" label="Grandine / estremo" />
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
