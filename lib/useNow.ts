import { useSyncExternalStore } from "react";

// One shared clock for the whole page. Returns 0 on the server and during
// hydration, then the current time (rounded to the second) on the client.
function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 250);
  return () => clearInterval(id);
}

const getSnapshot = () => Math.floor(Date.now() / 1000) * 1000;
const getServerSnapshot = () => 0;

export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
