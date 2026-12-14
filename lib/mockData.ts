// Sample data for Astreon. Swap this for the NASA NeoWs feed later;
// keep the Asteroid shape the same and the UI will not need changes.

export const LUNAR_DISTANCE_KM = 384_400;

export type Asteroid = {
  id: string;
  name: string;
  diameterM: number;
  speedKps: number; // kilometres per second
  missDistanceLD: number; // in Moon distances
  hazardous: boolean;
  approachDate: string; // ISO timestamp of closest approach
};

const HOUR_MS = 3_600_000;

// hoursFromNow is relative to page load, so the countdowns always have
// something upcoming (and one flyby that has already passed).
const SAMPLE = [
  { id: "2026-wn2", name: "2026 WN2", diameterM: 34, speedKps: 11.2, missDistanceLD: 2.9, hazardous: false, hoursFromNow: -5.2 },
  { id: "2026-xk4", name: "2026 XK4", diameterM: 46, speedKps: 9.8, missDistanceLD: 0.9, hazardous: false, hoursFromNow: 6.6 },
  { id: "2026-xa5", name: "2026 XA5", diameterM: 212, speedKps: 14.6, missDistanceLD: 7.4, hazardous: true, hoursFromNow: 31.3 },
  { id: "2026-xh12", name: "2026 XH12", diameterM: 88, speedKps: 6.1, missDistanceLD: 3.6, hazardous: false, hoursFromNow: 58.8 },
  { id: "2026-yc1", name: "2026 YC1", diameterM: 640, speedKps: 19.3, missDistanceLD: 18.2, hazardous: true, hoursFromNow: 96.4 },
  { id: "2026-vb7", name: "2026 VB7", diameterM: 17, speedKps: 4.8, missDistanceLD: 0.4, hazardous: false, hoursFromNow: 122.1 },
  { id: "2027-ab3", name: "2027 AB3", diameterM: 310, speedKps: 12.4, missDistanceLD: 11.8, hazardous: true, hoursFromNow: 171.7 },
  { id: "2027-bd9", name: "2027 BD9", diameterM: 125, speedKps: 8.7, missDistanceLD: 31.5, hazardous: false, hoursFromNow: 240.5 },
];

export const MOCK_BASE_TIME = Date.now();

export function buildAsteroids(base: number = MOCK_BASE_TIME): Asteroid[] {
  return SAMPLE.map(({ hoursFromNow, ...rest }) => ({
    ...rest,
    approachDate: new Date(base + hoursFromNow * HOUR_MS).toISOString(),
  })).sort((a, b) => Date.parse(a.approachDate) - Date.parse(b.approachDate));
}
