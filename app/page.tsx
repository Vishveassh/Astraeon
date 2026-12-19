import Astreon from "../components/Astreon";
import { fetchAsteroids } from "../lib/nasa";
import { buildAsteroids, type Asteroid } from "../lib/mockData";

// Re-fetch from NASA at most once an hour.
export const revalidate = 3600;

export default async function Home() {
  let asteroids: Asteroid[];
  let isLive = true;

  try {
    asteroids = await fetchAsteroids();
  } catch (error) {
    // If NASA is unreachable or rate-limiting us, fall back to sample data
    // so the page still works.
    console.error("Could not load NASA data:", error);
    asteroids = buildAsteroids();
    isLive = false;
  }

  return <Astreon asteroids={asteroids} isLive={isLive} />;
}
