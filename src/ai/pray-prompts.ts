import { useEffect, useState } from "react";
import { usePrayer } from "../context";
import { useAI } from "./use-ai";
import { readCache, writeCache } from "./cache";
import { promptsInput, requestKey } from "./payloads";
import type { PrayerRequest } from "../types";

/**
 * Guiding lines for a Pray mode session, keyed by request id. Cached lines
 * show at once; the rest are fetched in one request. Pray mode falls back to
 * its own prompts for anything missing, so failures stay silent.
 */
export function usePrayPrompts(
  list: PrayerRequest[] | null,
): Record<string, string> {
  const { book } = usePrayer();
  const { ready, owner, run } = useAI();
  const [fetched, setFetched] = useState(
    ({} as Record<string, string>),
  );

  const items = ready && book && list ? list.slice(0, 12) : [];
  const keyed = items.map((request) => ({
    request,
    key: requestKey("prompt", book, request),
  }));
  const cached: Record<string, string> = {};
  for (const { request, key } of keyed) {
    const line = readCache(owner, key);
    if (line) cached[request.id] = line;
  }
  const missing = keyed.filter(
    ({ request }) => !cached[request.id] && !(request.id in fetched),
  );
  const signature = missing.map(({ key }) => key).join("|");

  useEffect(() => {
    if (!signature) return;
    let alive = true;
    run("prompts", promptsInput(book, missing.map((item) => item.request)))
      .then(({ prompts }) => {
        const next: Record<string, string> = {};
        missing.forEach(({ request, key }, index) => {
          next[request.id] = prompts[index] ?? "";
          if (prompts[index]) writeCache(owner, key, prompts[index]);
        });
        if (alive) setFetched((current) => ({ ...current, ...next }));
      })
      .catch(() => {
        // Mark these as tried so the session doesn't ask again.
        const tried = Object.fromEntries(
          missing.map(({ request }) => [request.id, ""]),
        );
        if (alive) setFetched((current) => ({ ...current, ...tried }));
      });
    return () => {
      alive = false;
    };
    // The signature captures everything that should trigger a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const result = { ...cached };
  for (const [id, line] of Object.entries(fetched)) if (line) result[id] = line;
  return result;
}
