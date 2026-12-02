import { useCallback, useEffect, useRef, useState } from "react";
import { client } from "../account";
import { usePrayer } from "../context";
import { usePrefs } from "../prefs";
import { askAI } from "./client";
import { clearCache, readCache, writeCache } from "./cache";

/**
 * @typedef {"unavailable" | "signed-out" | "off" | "ready"} AIStatus
 *
 * unavailable: this build has no server to talk to.
 * signed-out:  AI runs on the account's server function, so sign-in comes first.
 * off:         the person hasn't turned AI on.
 */

/** Whether AI can run, and a way to run a task with on-device caching. */
export function useAI() {
  const { prefs, update } = usePrefs();
  const { session, owner } = usePrayer();
  /** @type {AIStatus} */
  const status = !client
    ? "unavailable"
    : !session
      ? "signed-out"
      : !prefs.ai
        ? "off"
        : "ready";

  const run = useCallback(
    /**
     * @param {string} task
     * @param {object} input
     * @param {{ cacheKey?: string, fresh?: boolean }} [options]
     */
    async (task, input, { cacheKey = undefined, fresh = false } = {}) => {
      if (cacheKey && !fresh) {
        const cached = readCache(owner, cacheKey);
        if (cached !== undefined) return cached;
      }
      const result = await askAI(task, input);
      if (cacheKey) writeCache(owner, cacheKey, result);
      return result;
    },
    [owner],
  );

  const setEnabled = useCallback(
    (enabled) => {
      update({ ai: enabled });
      if (!enabled) clearCache(owner);
    },
    [owner, update],
  );

  return { status, ready: status === "ready", owner, run, setEnabled };
}

/**
 * One AI result for a screen: shows any cached answer at once, loads on
 * demand (or automatically with `auto`), and keeps loading and error state.
 *
 * @param {string} task
 * @param {() => object} makeInput Called only when a request is sent.
 * @param {string | null} cacheKey
 * @param {{ auto?: boolean }} [options]
 */
export function useAIResult(task, makeInput, cacheKey, { auto = false } = {}) {
  const ai = useAI();
  const [state, setState] = useState({
    key: /** @type {string | null} */ (null),
    value: /** @type {any} */ (null),
    loading: false,
    error: "",
  });
  const latest = useRef(makeInput);
  useEffect(() => {
    latest.current = makeInput;
  });

  const current = state.key === cacheKey ? state : null;
  const cached = ai.ready && cacheKey ? readCache(ai.owner, cacheKey) : null;
  const value = current?.value ?? cached ?? null;
  const { run, ready } = ai;

  const load = useCallback(
    async ({ fresh = false } = {}) => {
      if (!ready || !cacheKey) return null;
      setState({ key: cacheKey, value: null, loading: true, error: "" });
      try {
        const result = await run(task, latest.current(), {
          cacheKey,
          fresh,
        });
        setState({ key: cacheKey, value: result, loading: false, error: "" });
        return result;
      } catch (error) {
        setState({
          key: cacheKey,
          value: null,
          loading: false,
          error: error.message || String(error),
        });
        return null;
      }
    },
    [ready, cacheKey, run, task],
  );

  const started = current !== null;
  useEffect(() => {
    if (!auto || !ready || !cacheKey || cached || started) return;
    // Start after this render; clearing it avoids a double request when an
    // effect runs twice in development.
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [auto, ready, cacheKey, cached, started, load]);

  return {
    ai,
    value,
    loading: !!current?.loading,
    error: current?.error ?? "",
    load,
  };
}
