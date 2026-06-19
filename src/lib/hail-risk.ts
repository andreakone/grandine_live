export const HAIL_CODES = new Set([96, 99]);
export const STORM_CODES = new Set([95, 96, 99]);

export type RiskTone = "low" | "mid" | "high";

export type Forecast = {
  current: {
    time: string;
    temperature_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    precipitation: number;
  };
  hourly: {
    time: string[];
    weather_code: number[];
    temperature_2m: number[];
    apparent_temperature: number[];
    relative_humidity_2m: number[];
    precipitation: number[];
    precipitation_probability: number[];
    cape?: number[];
  };
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
};

export function evaluateRisk(
  forecast: Forecast | null,
  horizonHours = 12
): { tone: RiskTone; label: string; detail: string } {
  if (!forecast) return { tone: "low", label: "—", detail: "" };
  const codes = forecast.hourly.weather_code.slice(0, horizonHours);
  const cape = forecast.hourly.cape?.slice(0, horizonHours) ?? [0];
  const capeMax = Math.max(...cape);
  const hailNow = HAIL_CODES.has(forecast.current.weather_code);
  const hailSoon = codes.some((c) => HAIL_CODES.has(c));
  const stormSoon = codes.some((c) => STORM_CODES.has(c));
  if (hailNow)
    return { tone: "high", label: "Grandine in corso", detail: "Cercare riparo immediatamente." };
  if (hailSoon)
    return { tone: "high", label: "Grandine prevista", detail: "Possibile grandine nelle prossime 12 ore." };
  if (stormSoon && capeMax > 1500)
    return { tone: "high", label: "Rischio elevato", detail: `Forte instabilità atmosferica (CAPE ${Math.round(capeMax)} J/kg).` };
  if (stormSoon)
    return { tone: "mid", label: "Rischio moderato", detail: "Temporali in arrivo, monitorare l'evoluzione." };
  if (capeMax > 1000)
    return { tone: "mid", label: "Atmosfera instabile", detail: `CAPE ${Math.round(capeMax)} J/kg, possibili celle isolate.` };
  return { tone: "low", label: "Rischio basso", detail: "Nessun segnale di grandine nelle prossime ore." };
}

export function describeCode(code: number): string {
  if (code === 0) return "Sereno";
  if (code <= 3) return "Parzialmente nuvoloso";
  if (code <= 48) return "Nebbia";
  if (code <= 57) return "Pioviggine";
  if (code <= 67) return "Pioggia";
  if (code <= 77) return "Neve";
  if (code <= 82) return "Rovesci";
  if (code === 95) return "Temporale";
  if (HAIL_CODES.has(code)) return "Temporale con grandine";
  return "Condizioni variabili";
}
