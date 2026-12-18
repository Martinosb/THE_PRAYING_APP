import storage from "../storage";
import { prune } from "./payloads";

// AI results are kept on the device so the same request isn't sent twice.
// Keys include a hash of what was sent, so editing a request starts fresh.

const LIMIT = 150;
type Entries = Record<string, { at: number; value: any }>;

const memory = new Map<string, Entries>();

function key(owner: string): string {
  return `ai.v1.${owner}`;
}

function load(owner: string): Entries {
  if (!memory.has(owner)) {
    let saved: Entries = {};
    try {
      saved = JSON.parse(storage.getItemSync(key(owner)) || "{}") || {};
    } catch {
      saved = {};
    }
    memory.set(owner, saved);
  }
  return memory.get(owner);
}

export function readCache(owner: string, name: string) {
  return load(owner)[name]?.value;
}

export function writeCache(owner: string, name: string, value: unknown) {
  const next = prune(
    { ...load(owner), [name]: { at: Date.now(), value } },
    LIMIT,
  );
  memory.set(owner, next);
  storage.setItem(key(owner), JSON.stringify(next)).catch(() => {});
}

/** Forget every AI result for this person, for example when AI is turned off. */
export function clearCache(owner: string) {
  memory.set(owner, {});
  storage.removeItem?.(key(owner))?.catch?.(() => {});
}
