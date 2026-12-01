import assert from "node:assert/strict";
import { day, empty, recordPrayer } from "../src/book.js";
import { daysBefore, prayerProgress } from "../src/prayer-stats.js";

// Cross a daylight-saving transition when the suite runs in America/New_York.
const today = "2026-03-10";
const book = {
  ...empty(),
  categories: [
    { id: "a", name: "Family" },
    { id: "b", name: "Community" },
  ],
  requests: [
    {
      id: "one",
      title: "Peace",
      category_id: "a",
      status: "active",
      created_at: today,
    },
    {
      id: "two",
      title: "Peace",
      category_id: "b",
      status: "active",
      created_at: today,
    },
    {
      id: "three",
      title: "Answered",
      category_id: "a",
      status: "answered",
      created_at: today,
    },
    {
      id: "four",
      title: "Never prayed",
      category_id: "b",
      status: "active",
      created_at: today,
    },
  ],
  logs: [
    { request_id: "one", prayed_on: today },
    { request_id: "one", prayed_on: today, duration_minutes: 12 },
    { request_id: "two", prayed_on: "2026-03-04", duration_minutes: 5 },
    { request_id: "three", prayed_on: "2026-03-03", duration_minutes: 8 },
    { request_id: "four", prayed_on: "2026-03-11", duration_minutes: 25 },
  ],
};
const week = prayerProgress(book, 7, today);
assert.equal(week.daily[0].date, "2026-03-04");
assert.equal(week.daily[6].date, today);
assert.equal(week.sessions, 3);
assert.equal(week.minutes, 17);
assert.equal(week.daysActive, 2);
assert.deepEqual(
  week.categories.map(({ count }) => count),
  [2, 1],
);
assert.deepEqual(
  week.requests.map(({ id }) => id),
  ["one", "two"],
);
assert.deepEqual(
  week.overdue.map(({ id }) => id),
  ["four", "two"],
);
assert.equal(prayerProgress(book, 30, today).sessions, 4);
assert.equal(prayerProgress(book, 90, today).daily.length, 90);
assert.equal(daysBefore(today, 3), "2026-03-07");
const now = new Date(2026, 2, 10, 23, 55);
assert.equal(day(now), today);
assert.equal(
  recordPrayer(book, "one", now, () => "unused"),
  book,
);
console.log(
  "Passed date ranges, local day, multiple sessions, duplicate titles, and overdue requests.",
);
