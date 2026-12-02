import storage from "../storage";
import { prune } from "./payloads";

// AI results are kept on the device so the same request isn't sent twice.
// Keys include a hash of what was sent, so editing a request starts fresh.

const LIMIT = 150;
/** @type {Map<string, Record<string, { at: number, value: any }>>} */
const memory = new Map();

function key(owner) {
  return `ai.v1.${owner}`;
}

function load(owner) {
  if (!memory.has(owner)) {
    /** @type {Record<string, { at: number, value: any }>} */
    let saved = {};
    try {
      saved = JSON.parse(storage.getItemSync(key(owner)) || "{}") || {};
    } catch {
      saved = {};
    }
    memory.set(owner, saved);
  }
  return memory.get(owner);
}

export function readCache(owner, name) {
  return load(owner)[name]?.value;
}

export function writeCache(owner, name, value) {
  const next = prune(
    { ...load(owner), [name]: { at: Date.now(), value } },
    LIMIT,
  );
  memory.set(owner, next);
  storage.setItem(key(owner), JSON.stringify(next)).catch(() => {});
}

/** Forget every AI result for this person, for example when AI is turned off. */
export function clearCache(owner) {
  memory.set(owner, {});
  storage.removeItem?.(key(owner))?.catch?.(() => {});
}
