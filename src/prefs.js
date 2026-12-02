import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import storage from "./storage";
import { setHapticsEnabled } from "./motion/haptics";

const key = "prefs.v1";

export const defaultPrefs = {
  onboarded: false,
  name: "",
  weeklyGoal: 5,
  haptics: true,
  breathIntro: true,
  focusMinutes: 0,
  reminders:
    /** @type {{ id: string, time: string, enabled: boolean }[]} */ ([]),
  streakSaver: true,
  privateNotifications: false,
  // Opt-in: AI features send request text to the server, so they start off.
  ai: false,
  seenMilestones: /** @type {string[]} */ ([]),
  milestonesReady: false,
  reflectionSeenWeek: "",
  reviewPromptedAt: "",
  hints: /** @type {Record<string, boolean>} */ ({}),
};

/** @typedef {typeof defaultPrefs} Prefs */

/** Whether any prayer book on this device (guest or account) has content. */
function usedBefore() {
  try {
    if (storage.getItemSync("daily-time")) return true;
    const keys = storage.getAllKeysSync?.() ?? ["book.v1.guest"];
    return keys
      .filter((key) => key.startsWith("book.v1."))
      .some((key) => {
        const book = JSON.parse(storage.getItemSync(key) || "null");
        return !!(book?.requests?.length || book?.logs?.length);
      });
  } catch {
    return false;
  }
}

/** @returns {Prefs} */
function readPrefs() {
  let saved = {};
  try {
    saved = JSON.parse(storage.getItemSync(key) || "{}") || {};
  } catch {
    saved = {};
  }
  const prefs = { ...defaultPrefs, ...saved };
  // Earlier versions stored a single reminder time on its own.
  if (!saved.reminders) {
    try {
      const legacy = storage.getItemSync("daily-time");
      if (legacy)
        prefs.reminders = [{ id: "morning", time: legacy, enabled: true }];
    } catch {
      // No earlier reminder.
    }
    // Anyone who used the app before onboarding existed skips it.
    if (usedBefore()) prefs.onboarded = true;
  }
  setHapticsEnabled(prefs.haptics);
  return prefs;
}

const PrefsContext = createContext(
  /** @type {{ prefs: Prefs, update: (patch: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) => void }} */ (
    null
  ),
);

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(readPrefs);
  const update = useCallback((patch) => {
    setPrefs((current) => {
      const next = {
        ...current,
        ...(typeof patch === "function" ? patch(current) : patch),
      };
      setHapticsEnabled(next.haptics);
      try {
        storage.setItemSync(key, JSON.stringify(next));
      } catch {
        // Keep the in-memory value if storage is unavailable.
      }
      return next;
    });
  }, []);
  const value = useMemo(() => ({ prefs, update }), [prefs, update]);
  return (
    <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
  );
}

export function usePrefs() {
  return useContext(PrefsContext);
}
