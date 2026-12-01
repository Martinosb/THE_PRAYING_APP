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
  sounds: false,
  breathIntro: true,
  focusMinutes: 0,
  reminders:
    /** @type {{ id: string, time: string, enabled: boolean }[]} */ ([]),
  streakSaver: true,
  privateNotifications: false,
  seenMilestones: /** @type {string[]} */ ([]),
  milestonesReady: false,
  reflectionSeenWeek: "",
  reviewPromptedAt: "",
  hints: /** @type {Record<string, boolean>} */ ({}),
};

/** @typedef {typeof defaultPrefs} Prefs */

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
    // Anyone who used the app before onboarding existed has a book already.
    try {
      const guest = JSON.parse(storage.getItemSync("book.v1.guest") || "null");
      if (guest?.requests?.length) prefs.onboarded = true;
    } catch {
      // Treat as a new person.
    }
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
