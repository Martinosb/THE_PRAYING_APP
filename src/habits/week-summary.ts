import { daysAfter, weekStart } from "./streak.ts";
import { daysBefore, localDate } from "../prayer-stats.ts";
import type { Book } from "../types.ts";

/** Last week, Monday to Sunday, in numbers. */
export function lastWeekSummary(book: Book, today: string) {
  const start = daysBefore(weekStart(today), 7);
  const end = daysAfter(start, 6);
  const logs = book.logs.filter(
    (log) => log.prayed_on >= start && log.prayed_on <= end,
  );
  const days = new Set(logs.map((log) => log.prayed_on));
  const answered = book.requests.filter((item) => {
    const date = item.answered_at?.slice(0, 10);
    return item.status === "answered" && date && date >= start && date <= end;
  });
  return {
    start,
    days: days.size,
    prayers: logs.length,
    requests: new Set(logs.map((log) => log.request_id)).size,
    minutes: logs.reduce(
      (sum, log) => sum + (log.duration_minutes > 0 ? log.duration_minutes : 0),
      0,
    ),
    answered: answered.length,
    dots: Array.from({ length: 7 }, (_, index) =>
      days.has(daysAfter(start, index)),
    ),
  };
}

/** Show early in the week, once, when last week had any prayer at all. */
export function shouldReflect(
  book: Book,
  today: string,
  seenWeek: string,
): boolean {
  const weekday = (localDate(today).getDay() + 6) % 7;
  if (weekday > 2 || seenWeek === weekStart(today)) return false;
  return lastWeekSummary(book, today).prayers > 0;
}
