import { LUNAR_DISTANCE_KM } from "./mockData";

export function splitDuration(ms: number) {
  const total = Math.floor(Math.abs(ms) / 1000);
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function compactDuration(ms: number) {
  const { days, hours, minutes, seconds } = splitDuration(ms);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function formatMoons(ld: number) {
  const value = ld < 10 ? ld.toFixed(1) : String(Math.round(ld));
  const unit = value === "1.0" || value === "1" ? "Moon distance" : "Moon distances";
  return { value, unit };
}

export function formatKm(ld: number) {
  return `${Math.round(ld * LUNAR_DISTANCE_KM).toLocaleString("en-US")} km`;
}

export function formatApproach(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

const SIZE_REFERENCES: [number, string][] = [
  [12, "a city bus"],
  [30, "a blue whale"],
  [105, "a football pitch"],
  [330, "the Eiffel Tower"],
  [830, "the Burj Khalifa"],
];

export function sizeComparison(meters: number) {
  let best = SIZE_REFERENCES[0];
  for (const ref of SIZE_REFERENCES) {
    if (Math.abs(Math.log(meters / ref[0])) < Math.abs(Math.log(meters / best[0]))) best = ref;
  }
  return best[1];
}

// Position along the little distance track in the flyby list (log scale,
// 0 to 100%). Matches the spacing of the rings in the 3D view.
const TRACK_MAX_LD = 40;
export function trackPosition(ld: number) {
  return Math.min(100, (Math.log2(1 + ld) / Math.log2(1 + TRACK_MAX_LD)) * 100);
}
