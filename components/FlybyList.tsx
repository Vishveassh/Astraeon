import type { Asteroid } from "../lib/mockData";
import { compactDuration, formatMoons, trackPosition } from "../lib/format";

type Props = {
  asteroids: Asteroid[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  isLive: boolean;
};

export default function FlybyList({ asteroids, now, selectedId, onSelect, isLive }: Props) {
  const moonNotch = trackPosition(1);

  return (
    <div>
      <h2 className="display text-base font-light">Upcoming flybys</h2>

      <ul className="mt-5 divide-y divide-white/10">
        {asteroids.map((a) => {
          const diff = Date.parse(a.approachDate) - now;
          const passed = diff <= 0;
          const selected = a.id === selectedId;
          const moons = formatMoons(a.missDistanceLD);

          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => onSelect(a.id)}
                aria-pressed={selected}
                className={`block w-full border-l-2 py-4 pl-4 pr-2 text-left transition-colors ${
                  selected ? "edge-earth bg-white/5" : "border-transparent hover:bg-white/[0.03]"
                }`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="flex items-center gap-2">
                    {a.name}
                    {a.hazardous && (
                      <>
                        <span className="dot dot-ember" aria-hidden="true" />
                        <span className="sr-only">Potentially hazardous</span>
                      </>
                    )}
                  </span>
                  <span className={`text-sm tabular-nums ${passed ? "t-dust" : ""}`}>
                    {passed ? `${compactDuration(diff)} ago` : `in ${compactDuration(diff)}`}
                  </span>
                </span>

                <span className="mt-3 flex items-center gap-3">
                  <span className="relative block h-px flex-1 bg-white/15" aria-hidden="true">
                    <span
                      className="absolute top-[-3px] block h-[7px] w-px bg-white/40"
                      style={{ left: `${moonNotch}%` }}
                      title="1 Moon distance"
                    />
                    <span
                      className="dot dot-moon absolute top-[-3px] -translate-x-1/2"
                      style={{ left: `${trackPosition(a.missDistanceLD)}%` }}
                    />
                  </span>
                  <span className="t-dust shrink-0 text-xs">
                    {moons.value} {moons.unit}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="t-dust mt-6 flex items-start gap-3 text-xs leading-relaxed">
        <span className="dot dot-ember mt-1 shrink-0" aria-hidden="true" />
        <span>
          Marks asteroids NASA classes as potentially hazardous. The small tick on each line is one Moon distance.{" "}
          {isLive
            ? "Live data from NASA, refreshed hourly."
            : "Showing sample flybys because NASA could not be reached."}
        </span>
      </p>
    </div>
  );
}
