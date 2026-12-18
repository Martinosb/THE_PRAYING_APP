import { day } from "./book.ts";
import type { Book, PrayerLog } from "./types.ts";

export function localDate(date: string): Date {
  return new Date(date + "T12:00:00");
}

export function daysBefore(date: string, offset: number): string {
  const previous = localDate(date);
  previous.setDate(previous.getDate() - offset);
  return day(previous);
}

export function formatPrayerDate(date: string): string {
  return localDate(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function requestStats(
  logs: PrayerLog[],
  through = day(),
): Map<string, { count: number; last: string }> {
  const stats = new Map<string, { count: number; last: string }>();
  for (const log of logs) {
    if (log.prayed_on > through) continue;
    const row = stats.get(log.request_id);
    stats.set(log.request_id, {
      count: (row?.count ?? 0) + 1,
      last: !row || log.prayed_on > row.last ? log.prayed_on : row.last,
    });
  }
  return stats;
}

export function prayerProgress(book: Book, range: number, today = day()) {
  const daily = Array.from({ length: range }, (_, index) => ({
    date: daysBefore(today, range - index - 1),
    count: 0,
  }));
  const dates = new Map(daily.map((item) => [item.date, item]));
  const requests = new Map(book.requests.map((item) => [item.id, item]));
  const categories = new Map(book.categories.map((item) => [item.id, item]));
  const byCategory = new Map<string, number>(),
    byRequest = new Map<string, number>();
  let sessions = 0,
    minutes = 0,
    timedSessions = 0;
  for (const log of book.logs) {
    const date = dates.get(log.prayed_on);
    if (!date) continue;
    date.count++;
    sessions++;
    if (log.duration_minutes > 0) {
      minutes += log.duration_minutes;
      timedSessions++;
    }
    const request = requests.get(log.request_id);
    if (!request) continue;
    const category = categories.get(request.category_id);
    byCategory.set(
      category?.id ?? "",
      (byCategory.get(category?.id ?? "") ?? 0) + 1,
    );
    byRequest.set(request.id, (byRequest.get(request.id) ?? 0) + 1);
  }

  const history = requestStats(book.logs, today);
  const overdueSince = daysBefore(today, 3);
  const overdue = book.requests
    .filter((item) => item.status === "active")
    .map((item) => ({ ...item, last: history.get(item.id)?.last }))
    .filter((item) => !item.last || item.last <= overdueSince)
    .sort(
      (a, b) =>
        (a.last ?? "").localeCompare(b.last ?? "") ||
        a.created_at.localeCompare(b.created_at) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 6);
  const rank = (counts: Map<string, number>) =>
    [...counts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
  return {
    daily,
    sessions,
    minutes,
    timedSessions,
    overdue,
    daysActive: daily.filter((item) => item.count > 0).length,
    categories: rank(byCategory).map(([id, count]) => ({
      id,
      count,
      name: categories.get(id)?.name ?? "Uncategorized",
      color: categories.get(id)?.color,
    })),
    requests: rank(byRequest)
      .slice(0, 5)
      .map(([id, count]) => ({ ...requests.get(id), count })),
  };
}
