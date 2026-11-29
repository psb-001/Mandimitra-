import { useCallback, useEffect, useState } from "react";
import { currentLocation } from "./photo";

let lastFix: GeolocationPosition | null = null;

export type GeoState = "granted" | "prompt" | "denied" | "unsupported";

/** Real browser location permission (not just the saved consent flag), with a request() that triggers the prompt. */
export function useLocationPermission() {
  const [state, setState] = useState<GeoState>(() => (typeof navigator !== "undefined" && navigator.geolocation ? "prompt" : "unsupported"));
  const [accuracy, setAccuracy] = useState<number | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    let status: PermissionStatus | null = null;
    const sync = () => status && setState(status.state as GeoState);
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((s) => {
        status = s;
        sync();
        s.addEventListener("change", sync);
      })
      .catch(() => {});
    return () => status?.removeEventListener("change", sync);
  }, []);

  const request = useCallback(async () => {
    // Reuse the fix fetched in the background if it is fresh.
    if (lastFix && Date.now() - lastFix.timestamp < 120_000) return lastFix;
    try {
      const pos = await currentLocation();
      lastFix = pos;
      setState("granted");
      setAccuracy(Math.round(pos.coords.accuracy));
      return pos;
    } catch (e) {
      // code 1 = PERMISSION_DENIED; 2/3 = unavailable/timeout (GPS off or weak signal)
      if ((e as GeolocationPositionError)?.code === 1) setState("denied");
      throw e;
    }
  }, []);

  // Warm a location fix as soon as permission is known, so photo uploads don't wait for GPS.
  useEffect(() => {
    if (state === "granted" && !lastFix) request().catch(() => {});
  }, [state, request]);

  return { state, accuracy, request };
}
