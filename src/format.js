import { localDate } from "./prayer-stats";

/** Whole days from `from` to `to` (both YYYY-MM-DD), safe across DST. */
export function daysBetween(from, to) {
  return Math.round(
    (localDate(to).getTime() - localDate(from).getTime()) / 86400000,
  );
}

/** "Nov 30", or "Nov 30, 2025" when not this year. */
export function shortDate(date, today) {
  const value = localDate(date);
  const sameYear = value.getFullYear() === localDate(today).getFullYear();
  return value.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** "Today", "Yesterday", "3 days ago", or a short date. */
export function relativeDay(date, today) {
  const gap = daysBetween(date, today);
  if (gap <= 0) return "Today";
  if (gap === 1) return "Yesterday";
  if (gap < 7) return `${gap} days ago`;
  return shortDate(date, today);
}

/** How recently a request was prayed for, in a few words. */
export function lastPrayedLabel(last, today) {
  if (!last) return "Not prayed for yet";
  const gap = daysBetween(last, today);
  if (gap <= 0) return "Prayed today";
  if (gap === 1) return "Prayed yesterday";
  if (gap < 7) return `Prayed ${gap} days ago`;
  return `Last prayed ${shortDate(last, today)}`;
}

export function plural(count, one, many = one + "s") {
  return `${count} ${count === 1 ? one : many}`;
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return "Peace be with you";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function longDate(date = new Date()) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/** "07:30" → "7:30 AM" in the device's style. */
export function clockLabel(time) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const value = new Date();
  value.setHours(hours, minutes, 0, 0);
  return value.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function minutesLabel(minutes) {
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : plural(hours, "hour");
}
