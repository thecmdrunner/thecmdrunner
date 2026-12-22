import { clamp, lerp, smooth } from "./util.js";

const LAT = 12.97, LON = 77.59;

/** Sun height over Bengaluru, in degrees. Good to about a degree, which is plenty for a sky. */
export function sunElevation(date) {
  const day = (date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5;
  const g = (2 * Math.PI * (day - 1)) / 365.25;
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const mins = date.getUTCHours() * 60 + date.getUTCMinutes() + eq + 4 * LON;
  const ha = ((mins / 4 - 180) * Math.PI) / 180;
  const la = (LAT * Math.PI) / 180;
  return (Math.asin(Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha)) * 180) / Math.PI;
}

const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const NIGHT = { sea: [0.5, 0.78, 1.12], sun: [0.62, 0.86, 1.05], zenith: [0.006, 0.016, 0.034], horizon: [0.035, 0.075, 0.115], cloud: [0.028, 0.05, 0.075] };
const DUSK = { sea: [2.3, 1.55, 1.42], sun: [2.9, 1.25, 0.52], zenith: [0.10, 0.20, 0.32], horizon: [0.95, 0.50, 0.24], cloud: [0.86, 0.42, 0.26] };
const DAY = { sea: [3.0, 2.85, 2.6], sun: [3.0, 2.85, 2.5], zenith: [0.07, 0.27, 0.50], horizon: [0.56, 0.76, 0.83], cloud: [0.98, 0.99, 0.98] };

export function daylight(date) {
  const e = sunElevation(date);
  const d = smooth(2, 20, e), n = 1 - smooth(-9, 1, e);
  const out = {};
  for (const k of Object.keys(DAY)) out[k] = mix(mix(DUSK[k], DAY[k], d), NIGHT[k], n);
  out.night = n;
  const h = n > 0.5 ? 12 : clamp(e, 5, 38);
  const r = (h * Math.PI) / 180, az = n > 0.5 ? 0.17 : lerp(0.17, 0.5, d);
  out.dir = [Math.sin(az) * Math.cos(r), Math.sin(r), -Math.cos(az) * Math.cos(r)];
  const [r1, g1, b1] = out.horizon;
  out.ink = 0.21 * r1 + 0.72 * g1 + 0.07 * b1 > 0.2 ? "#08242f" : "#eaf4f2";
  return out;
}

const parts = (date, o) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", ...o }).format(date);
export function istClock(date) {
  const text = parts(date, { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase().replace(/\s/g, " ");
  const hour = Number(parts(date, { hour: "2-digit", hourCycle: "h23" }));
  const aside =
    hour >= 23 || hour < 6 ? "so I'm either asleep or shouldn't be awake."
    : hour < 10 ? "probably starting the day with coffee."
    : hour < 19 ? "probably at my desk shipping something."
    : "winding down or still at the keyboard.";
  return { text, hour, aside };
}

/** Midnight on 1 June 2027 in India. */
const REVEAL = Date.UTC(2027, 5, 1) - 19.8e6;
export function countdown() {
  const ms = REVEAL - Date.now();
  if (ms <= 0) return { arrived: true };
  const s = Math.floor(ms / 1000);
  const p = (n) => String(n).padStart(2, "0");
  return { arrived: false, ms, days: Math.floor(s / 86400), hms: `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` };
}
