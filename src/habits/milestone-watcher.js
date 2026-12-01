import { useEffect, useRef } from "react";
import { router, usePathname } from "expo-router";
import { usePrayer } from "../context";
import { usePrefs } from "../prefs";
import { useInsights, useToday } from "./use-insights";

// Screens where a celebration would interrupt something.
const busy = [
  "/pray",
  "/celebrate",
  "/onboarding",
  "/new",
  "/session",
  "/scripture",
  "/category",
  "/answered",
];

// Whole path segments only: "/prayer" is not inside "/pray".
export function isWithin(pathname, path) {
  return pathname === path || pathname.startsWith(path + "/");
}

/**
 * Celebrates each newly earned milestone once. Milestones that were already
 * earned when this version first ran are recorded quietly instead.
 */
export function MilestoneWatcher() {
  const { book } = usePrayer();
  const { prefs, update } = usePrefs();
  const today = useToday();
  const insights = useInsights(book, today, prefs.weeklyGoal);
  const pathname = usePathname();
  const pending = useRef(null);

  useEffect(() => {
    if (!insights || !prefs.onboarded) return;
    const earned = insights.milestones.earned.map((item) => item.id);
    if (!prefs.milestonesReady) {
      update({ milestonesReady: true, seenMilestones: earned });
      return;
    }
    const fresh = earned.find((id) => !prefs.seenMilestones.includes(id));
    if (!fresh || busy.some((path) => isWithin(pathname, path))) return;
    clearTimeout(pending.current);
    // Let the prayer's own celebration finish first.
    pending.current = setTimeout(() => {
      update((current) => ({
        seenMilestones: [...new Set([...current.seenMilestones, fresh])],
      }));
      router.push({ pathname: "/celebrate", params: { milestone: fresh } });
    }, 1700);
    return () => clearTimeout(pending.current);
  }, [
    insights,
    prefs.onboarded,
    prefs.milestonesReady,
    prefs.seenMilestones,
    pathname,
    update,
  ]);

  return null;
}
