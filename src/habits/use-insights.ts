import type { Book } from "../types";
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { day } from "../book";
import { evaluateMilestones } from "./milestones";
import {
  currentStreak,
  longestStreak,
  prayedDays,
  weekProgress,
} from "./streak";

/** Today's date (YYYY-MM-DD), kept current across midnight and resumes. */
export function useToday() {
  const [today, setToday] = useState(() => day());
  useEffect(() => {
    const refresh = () =>
      setToday((previous) => (previous === day() ? previous : day()));
    const timer = setInterval(refresh, 30000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return today;
}

/** Pure version for tests and non-React callers. */
export function computeInsights(book: Book, today: string, weeklyGoal: number) {
  const dates = prayedDays(book.logs);
  const streak = currentStreak(dates, today);
  const longest = Math.max(longestStreak(dates, today), streak.count);
  const week = weekProgress(dates, today, weeklyGoal, streak.graced);
  const answered = book.requests.filter((item) => item.status === "answered");
  const minutes = book.logs.reduce(
    (sum, log) => sum + (log.duration_minutes > 0 ? log.duration_minutes : 0),
    0,
  );
  const stats = {
    prayers: book.logs.length,
    longest,
    answered: answered.length,
    minutes,
  };
  return {
    dates,
    streak,
    longest,
    week,
    stats,
    answered,
    milestones: evaluateMilestones(stats),
    prayedToday: new Set(
      book.logs
        .filter((log) => log.prayed_on === today)
        .map((log) => log.request_id),
    ),
  };
}

export function useInsights(
  book: Book | null | undefined,
  today: string,
  weeklyGoal: number,
) {
  return useMemo(
    () => (book ? computeInsights(book, today, weeklyGoal) : null),
    [book, today, weeklyGoal],
  );
}
