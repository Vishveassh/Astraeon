"use client";

import { useState } from "react";
import OrbitScene from "./OrbitScene";
import NextFlyby from "./NextFlyby";
import FlybyList from "./FlybyList";
import type { Asteroid } from "../lib/mockData";
import { useNow } from "../lib/useNow";

export default function Astreon({ asteroids, isLive }: { asteroids: Asteroid[]; isLive: boolean }) {
  const now = useNow(); // 0 until the page has hydrated
  const [pickedId, setPickedId] = useState<string | null>(null);

  const ready = now > 0;
  const upcoming = ready ? asteroids.find((a) => Date.parse(a.approachDate) > now) : undefined;
  const fallbackId = ready ? asteroids[asteroids.length - 1].id : null;
  const selectedId = pickedId ?? upcoming?.id ?? fallbackId;
  const selected = asteroids.find((a) => a.id === selectedId) ?? null;

  return (
    <main className="relative min-h-screen">
      <div className="scene-in fixed inset-0 z-0">
        <OrbitScene asteroids={asteroids} selectedId={selectedId} onSelect={setPickedId} />
      </div>
      <div className="shade-bottom pointer-events-none fixed inset-x-0 bottom-0 z-[1] h-2/3" />

      <div className="pointer-events-none relative z-10 flex min-h-screen flex-col lg:flex-row">
        <section className="flex min-h-[88svh] flex-1 flex-col justify-between p-6 sm:p-10 lg:min-h-screen">
          <header className="max-w-sm">
            <h1 className="display text-xl font-light tracking-[0.18em]">Astreon</h1>
            <p className="t-dust mt-3 text-sm leading-relaxed">
              Asteroids passing Earth, counted down to the second and measured in Moon distances.
            </p>
          </header>

          <div className="pointer-events-auto mt-16 max-w-2xl">
            {ready && selected ? (
              <NextFlyby asteroid={selected} now={now} />
            ) : (
              <p className="t-dust text-sm">Finding the next flyby&hellip;</p>
            )}
          </div>
        </section>

        <aside className="bg-panel pointer-events-auto p-6 backdrop-blur-md sm:p-8 lg:h-screen lg:w-[24rem] lg:shrink-0 lg:overflow-y-auto">
          {ready && (
            <FlybyList asteroids={asteroids} now={now} selectedId={selectedId} onSelect={setPickedId} isLive={isLive} />
          )}
        </aside>
      </div>
    </main>
  );
}
