import type { Asteroid } from "../lib/mockData";
import { formatApproach, formatKm, formatMoons, sizeComparison, splitDuration } from "../lib/format";

// Each digit sits in a fixed-width box so the countdown never jitters as
// the display font's digits change width.
function Segment({ value, unit }: { value: number; unit: string }) {
  const text = String(value).padStart(2, "0");
  return (
    <div>
      <div
        className="display flex text-[clamp(2.1rem,6.2vw,4.75rem)] font-light leading-none"
        aria-hidden="true"
      >
        {[...text].map((ch, i) => (
          <span key={i} className="inline-block w-[0.86em] text-center">
            {ch}
          </span>
        ))}
      </div>
      <div className="t-dust mt-2 text-xs">{unit}</div>
    </div>
  );
}

export default function NextFlyby({ asteroid, now }: { asteroid: Asteroid; now: number }) {
  const diff = Date.parse(asteroid.approachDate) - now;
  const passed = diff <= 0;
  const { days, hours, minutes, seconds } = splitDuration(diff);
  const moons = formatMoons(asteroid.missDistanceLD);

  return (
    <section aria-label={`Closest approach of ${asteroid.name}`}>
      <h2 className="display text-[clamp(1.25rem,2.6vw,1.75rem)] font-light">{asteroid.name}</h2>

      <div
        role="timer"
        aria-label={`${days} days, ${hours} hours, ${minutes} minutes and ${seconds} seconds ${passed ? "since" : "until"} closest approach`}
        className="mt-6 flex gap-[clamp(0.75rem,2.5vw,2rem)]"
      >
        <Segment value={days} unit="days" />
        <Segment value={hours} unit="hours" />
        <Segment value={minutes} unit="minutes" />
        <Segment value={seconds} unit="seconds" />
      </div>

      <p className="t-dust mt-4 text-sm">
        {passed ? "since closest approach on" : "until closest approach on"} {formatApproach(asteroid.approachDate)}
      </p>

      <dl className="mt-10 grid max-w-2xl grid-cols-1 gap-6 sm:grid-cols-3">
        <div>
          <dt className="t-dust text-xs">Miss distance</dt>
          <dd className="mt-1 text-lg">
            {moons.value} {moons.unit}
          </dd>
          <dd className="t-dust text-sm">{formatKm(asteroid.missDistanceLD)}</dd>
        </div>
        <div>
          <dt className="t-dust text-xs">Speed</dt>
          <dd className="mt-1 text-lg">{asteroid.speedKps.toFixed(1)} km/s</dd>
          <dd className="t-dust text-sm">{Math.round(asteroid.speedKps * 3600).toLocaleString("en-US")} km/h</dd>
        </div>
        <div>
          <dt className="t-dust text-xs">Width</dt>
          <dd className="mt-1 text-lg">{asteroid.diameterM} m</dd>
          <dd className="t-dust text-sm">About the size of {sizeComparison(asteroid.diameterM)}</dd>
        </div>
      </dl>

      {asteroid.hazardous && (
        <p className="mt-8 flex max-w-xl items-start gap-3 text-sm leading-relaxed">
          <span className="dot dot-ember mt-1.5 shrink-0" aria-hidden="true" />
          <span>
            Potentially hazardous by NASA&rsquo;s size and orbit rules. This pass still misses Earth.
          </span>
        </p>
      )}
    </section>
  );
}
