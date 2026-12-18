import { day } from "../book.ts";
import { daysBefore, localDate } from "../prayer-stats.ts";
import type { PrayerLog } from "../types.ts";

/** Every calendar day with at least one prayer logged. */
export function prayedDays(logs: PrayerLog[]): Set<string> {
  return new Set(logs.map((log) => log.prayed_on));
}

/** The Monday that starts the week containing `date` (YYYY-MM-DD). */
export function weekStart(date: string): string {
  const value = localDate(date);
  const offset = (value.getDay() + 6) % 7;
  value.setDate(value.getDate() - offset);
  return day(value);
}

export function daysAfter(date: string, offset: number): string {
  const value = localDate(date);
  value.setDate(value.getDate() + offset);
  return day(value);
}

/**
 * The current streak, forgiving one isolated missed day per week.
 *
 * Today never breaks a streak: until it ends, it is simply "not yet". A
 * missed day is graced only when the day before it was prayed and no other
 * day in that same week has already been graced, so two missed days in a
 * row always end the streak.
 */
export function currentStreak(dates: Set<string>, today: string) {
  const todayDone = dates.has(today);
  let cursor = todayDone ? today : daysBefore(today, 1);
  let count = 0;
  const graced = [];
  const usedWeeks = new Set();
  for (let guard = 0; guard < 4000; guard++) {
    if (dates.has(cursor)) {
      count++;
      cursor = daysBefore(cursor, 1);
      continue;
    }
    const before = daysBefore(cursor, 1);
    const week = weekStart(cursor);
    if (dates.has(before) && !usedWeeks.has(week)) {
      graced.push(cursor);
      usedWeeks.add(week);
      cursor = before;
      continue;
    }
    break;
  }
  if (count === 0) graced.length = 0;
  return {
    count,
    graced,
    todayDone,
    // Prayed recently enough that praying today continues the streak.
    alive: count > 0,
    // The streak needs today's prayer to survive past midnight.
    atRisk: count > 0 && !todayDone,
  };
}

/** The longest streak ever reached, using the same grace rule. */
export function longestStreak(dates: Set<string>, today: string): number {
  const sorted = [...dates].filter((date) => date <= today).sort();
  if (!sorted.length) return 0;
  let best = 0;
  let run = 0;
  let usedWeeks = new Set<string>();
  let previous: string | null = null;
  for (const date of sorted) {
    if (previous === null) run = 1;
    else {
      const gap =
        daysBefore(date, 1) === previous
          ? 0
          : daysBefore(date, 2) === previous
            ? 1
            : 2;
      if (gap === 0) run++;
      else if (gap === 1 && !usedWeeks.has(weekStart(daysBefore(date, 1)))) {
        usedWeeks.add(weekStart(daysBefore(date, 1)));
        run++;
      } else {
        run = 1;
        usedWeeks = new Set();
      }
    }
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

/**
 * This week, Monday to Sunday, measured against the weekly goal.
 */
export function weekProgress(dates: Set<string>, today: string, goal: number, graced: string[] = []) {
  const start = weekStart(today);
  const grace = new Set(graced);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = daysAfter(start, index);
    return {
      date,
      prayed: dates.has(date),
      graced: grace.has(date),
      today: date === today,
      future: date > today,
    };
  });
  const count = days.filter((item) => item.prayed).length;
  return { days, count, goal, met: count >= goal };
}
