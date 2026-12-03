import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* Local cache — keeps the console useful after a refresh while the    */
/* backend is restarting, clearly flagged as "cached" in the UI.       */
/* ------------------------------------------------------------------ */

const CACHE_PREFIX = "riverguard:v2:";

function readCache(key) {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  if (!key) return;
  try {
    window.localStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({ at: Date.now(), value })
    );
  } catch {
    /* storage full / disabled — caching is best effort */
  }
}

/**
 * Fetch a resource, optionally poll it and cache the last good payload.
 *
 * `key` identifies the request; changing it invalidates the view but keeps
 * the previous render until the new payload arrives (no flash of empty UI).
 */
export function useResource(key, loader, options = {}) {
  const { pollMs = 0, cache = false } = options;

  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const [entry, setEntry] = useState(() => {
    const cached = cache ? readCache(key) : null;
    return {
      key,
      data: cached?.value ?? null,
      status: cached ? "ready" : "loading",
      error: null,
      syncedAt: cached?.at ?? null,
      fromCache: Boolean(cached),
    };
  });

  const [nonce, setNonce] = useState(0);
  const refresh = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    let alive = true;
    let timer;

    const run = async () => {
      try {
        const data = await loaderRef.current();
        if (!alive) return;
        if (cache) writeCache(key, data);
        setEntry({
          key,
          data,
          status: "ready",
          error: null,
          syncedAt: Date.now(),
          fromCache: false,
        });
      } catch (error) {
        if (!alive) return;
        setEntry((prev) => ({
          ...prev,
          key,
          status: prev.data ? "stale" : "error",
          error,
          fromCache: Boolean(prev.data),
        }));
      } finally {
        if (alive && pollMs > 0) {
          timer = setTimeout(run, pollMs);
        }
      }
    };

    run();

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, nonce, pollMs, cache]);

  const isCurrent = entry.key === key;
  const data = isCurrent ? entry.data : null;
  const status = isCurrent ? entry.status : "loading";

  return {
    data,
    error: isCurrent ? entry.error : null,
    status,
    syncedAt: isCurrent ? entry.syncedAt : null,
    fromCache: isCurrent ? entry.fromCache : false,
    isLoading: status === "loading",
    refresh,
  };
}

/* ------------------------------------------------------------------ */
/* Clock                                                               */
/* ------------------------------------------------------------------ */

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}

/* ------------------------------------------------------------------ */
/* Animated counters                                                   */
/* ------------------------------------------------------------------ */

export function useCountUp(target, { duration = 850, enabled = true } = {}) {
  const numeric = Number(target);
  const valid = Number.isFinite(numeric);
  const [value, setValue] = useState(valid && enabled ? 0 : numeric);

  useEffect(() => {
    if (!valid || !enabled) return undefined;

    let frame;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numeric * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [numeric, duration, valid, enabled]);

  return valid && enabled ? value : target;
}
