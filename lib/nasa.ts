// Fetches real near-Earth asteroid flybys from NASA's NeoWs feed and turns
// them into the same Asteroid shape the sample data uses.
// This runs on the server only, so the API key never reaches the browser.

import { cacheLife } from "next/cache";
import type { Asteroid } from "./mockData";

// Easy knobs to change later.
const MAX_ASTEROIDS = 12; // how many flybys the page shows
const MAX_MISS_LD = 40; // ignore anything passing farther than this (Moon distances)
const WINDOW_DAYS = 6; // NASA allows at most 7 days per request

type NeoApproach = {
  epoch_date_close_approach: number;
  relative_velocity: { kilometers_per_second: string };
  miss_distance: { lunar: string };
};

type NeoObject = {
  name: string;
  neo_reference_id?: string;
  id?: string;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter: {
    meters: { estimated_diameter_min: number; estimated_diameter_max: number };
  };
  close_approach_data: NeoApproach[];
};

type NeoFeed = { near_earth_objects: Record<string, NeoObject[]> };

const DAY_MS = 86_400_000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export async function fetchAsteroids(): Promise<Asteroid[]> {
  // Cache the result for about an hour so we stay well inside NASA's rate limits.
  "use cache";
  cacheLife("hours");

  const now = Date.now();
  const apiKey = process.env.NASA_API_KEY || "DEMO_KEY";

  // Start yesterday so one recently passed flyby shows up too.
  const url = new URL("https://api.nasa.gov/neo/rest/v1/feed");
  url.searchParams.set("start_date", isoDay(now - DAY_MS));
  url.searchParams.set("end_date", isoDay(now + (WINDOW_DAYS - 1) * DAY_MS));
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`NASA responded with ${res.status}`);
  const feed = (await res.json()) as NeoFeed;

  const all: Asteroid[] = Object.values(feed.near_earth_objects)
    .flat()
    .flatMap((obj) => {
      const approach = obj.close_approach_data?.[0];
      if (!approach) return [];

      const missDistanceLD = parseFloat(approach.miss_distance.lunar);
      const speedKps = parseFloat(approach.relative_velocity.kilometers_per_second);
      if (!Number.isFinite(missDistanceLD) || !Number.isFinite(speedKps)) return [];

      const { estimated_diameter_min: min, estimated_diameter_max: max } = obj.estimated_diameter.meters;
      const epoch = approach.epoch_date_close_approach;

      return [
        {
          id: `${obj.neo_reference_id ?? obj.id ?? obj.name}-${epoch}`,
          name: obj.name.replace(/[()]/g, "").trim(),
          diameterM: Math.max(1, Math.round((min + max) / 2)),
          speedKps,
          missDistanceLD,
          hazardous: obj.is_potentially_hazardous_asteroid,
          approachDate: new Date(epoch).toISOString(),
        },
      ];
    })
    .filter((a) => a.missDistanceLD <= MAX_MISS_LD)
    .sort((a, b) => Date.parse(a.approachDate) - Date.parse(b.approachDate));

  const passed = all.filter((a) => Date.parse(a.approachDate) <= now).slice(-1);
  const upcoming = all.filter((a) => Date.parse(a.approachDate) > now).slice(0, MAX_ASTEROIDS - passed.length);
  const result = [...passed, ...upcoming];

  if (result.length === 0) throw new Error("NASA returned no flybys in range");
  return result;
}
