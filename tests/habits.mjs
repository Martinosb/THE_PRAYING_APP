import assert from "node:assert/strict";
import {
  apply,
  deleteRequest,
  empty,
  recordPrayer,
  unrecordPrayer,
} from "../src/book.js";
import {
  currentStreak,
  daysAfter,
  longestStreak,
  weekProgress,
  weekStart,
} from "../src/habits/streak.js";
import { evaluateMilestones } from "../src/habits/milestones.js";
import { verseOfDay } from "../src/habits/verses.js";
import { isWithin } from "../src/habits/paths.js";

const set = (...dates) => new Set(dates);

// Week boundaries are Monday-based. 2026-03-10 is a Tuesday.
assert.equal(weekStart("2026-03-10"), "2026-03-09");
assert.equal(weekStart("2026-03-09"), "2026-03-09");
assert.equal(weekStart("2026-03-15"), "2026-03-09");
assert.equal(
  daysAfter("2026-03-07", 2),
  "2026-03-09",
  "crosses the DST change",
);

// Nothing prayed.
assert.deepEqual(currentStreak(set(), "2026-03-10"), {
  count: 0,
  graced: [],
  todayDone: false,
  alive: false,
  atRisk: false,
});

// Today not prayed yet does not break a streak that ran through yesterday.
{
  const streak = currentStreak(
    set("2026-03-07", "2026-03-08", "2026-03-09"),
    "2026-03-10",
  );
  assert.equal(streak.count, 3);
  assert.equal(streak.atRisk, true);
  assert.equal(streak.todayDone, false);
}

// Praying today extends it.
{
  const streak = currentStreak(
    set("2026-03-08", "2026-03-09", "2026-03-10"),
    "2026-03-10",
  );
  assert.equal(streak.count, 3);
  assert.equal(streak.atRisk, false);
}

// One isolated missed day is graced.
{
  const streak = currentStreak(
    set("2026-03-05", "2026-03-06", "2026-03-08", "2026-03-09"),
    "2026-03-09",
  );
  assert.equal(streak.count, 4);
  assert.deepEqual(streak.graced, ["2026-03-07"]);
}

// Two missed days in a row end the streak.
{
  const streak = currentStreak(
    set("2026-03-04", "2026-03-05", "2026-03-08", "2026-03-09"),
    "2026-03-09",
  );
  assert.equal(streak.count, 2);
  assert.deepEqual(streak.graced, []);
}

// Only one grace per week: two isolated gaps in the same week break it.
// Week of Mon 2026-03-09: gaps on Tue 10 and Thu 12.
{
  const streak = currentStreak(
    set("2026-03-09", "2026-03-11", "2026-03-13"),
    "2026-03-13",
  );
  assert.equal(
    streak.count,
    2,
    "11 and 13, graced 12, then the 10 gap is the second in that week",
  );
  assert.deepEqual(streak.graced, ["2026-03-12"]);
}

// A gap in each of two different weeks is graced twice.
{
  const streak = currentStreak(
    set("2026-03-06", "2026-03-08", "2026-03-10"),
    "2026-03-10",
  );
  assert.equal(streak.count, 3);
  assert.deepEqual(streak.graced, ["2026-03-09", "2026-03-07"]);
}

// Yesterday missed and today not yet prayed: the grace keeps it alive.
{
  const streak = currentStreak(set("2026-03-07", "2026-03-08"), "2026-03-10");
  assert.equal(streak.count, 2);
  assert.equal(streak.atRisk, true);
  assert.deepEqual(streak.graced, ["2026-03-09"]);
}

// Longest streak uses the same rule and ignores future dates.
assert.equal(longestStreak(set(), "2026-03-10"), 0);
assert.equal(
  longestStreak(
    set("2026-03-01", "2026-03-02", "2026-03-04", "2026-03-05", "2026-03-20"),
    "2026-03-10",
  ),
  4,
);
assert.equal(longestStreak(set("2026-03-01", "2026-03-04"), "2026-03-10"), 1);

// Week progress against a goal.
{
  const week = weekProgress(set("2026-03-09", "2026-03-10"), "2026-03-11", 3);
  assert.equal(week.days.length, 7);
  assert.equal(week.days[0].date, "2026-03-09");
  assert.equal(week.count, 2);
  assert.equal(week.met, false);
  assert.equal(week.days[2].today, true);
  assert.equal(week.days[3].future, true);
}

// Milestones report what is earned and the closest next one.
{
  const result = evaluateMilestones({
    prayers: 30,
    longest: 8,
    answered: 0,
    minutes: 0,
  });
  assert.deepEqual(
    result.earned.map((item) => item.id),
    ["first-prayer", "streak-3", "streak-7", "prayers-25"],
  );
  assert.ok(result.next);
  assert.ok(result.next.progress > 0.5);
}

// The verse of the day is stable within a day and changes the next.
assert.equal(verseOfDay("2026-03-10"), verseOfDay("2026-03-10"));
assert.notEqual(verseOfDay("2026-03-10"), verseOfDay("2026-03-11"));

// Deleting a request removes its logs and scriptures, then the request, and
// queues children before the parent.
{
  let book = {
    ...empty(),
    prayerQueue: { pinned: ["r"] },
    testimonies: { r: { note: "x" } },
  };
  book = apply(book, 1, {
    id: "r",
    title: "Peace",
    status: "active",
    created_at: "2026-03-01",
  });
  book = recordPrayer(book, "r", new Date(2026, 2, 10, 9), () => "log-1");
  book = apply(book, 3, {
    id: "s",
    request_id: "r",
    content: "Peace",
    position: 0,
    created_at: "x",
  });
  book = deleteRequest(book, "r");
  assert.equal(book.requests.length, 0);
  assert.equal(book.logs.length, 0);
  assert.equal(book.scriptures.length, 0);
  assert.deepEqual(book.prayerQueue.pinned, []);
  assert.equal(book.testimonies.r, undefined);
  const deletes = book.pending.filter(
    (operation) => operation.kind === "delete",
  );
  assert.deepEqual(
    deletes.map((operation) => operation.index),
    [2, 3, 1],
  );
}

// Undoing a quick prayer removes only today's quick log.
{
  let book = apply(empty(), 1, {
    id: "r",
    title: "Peace",
    status: "active",
    created_at: "x",
  });
  book = recordPrayer(book, "r", new Date(2026, 2, 10, 9), () => "quick");
  book = apply(book, 2, {
    id: "noted",
    request_id: "r",
    prayed_on: "2026-03-10",
    note: "kept",
    created_at: "x",
  });
  book = unrecordPrayer(book, "r", "2026-03-10");
  assert.deepEqual(
    book.logs.map((log) => log.id),
    ["noted"],
  );
}

// Celebrations wait on busy screens, matched by whole path segment.
assert.equal(isWithin("/pray", "/pray"), true);
assert.equal(isWithin("/pray/summary", "/pray"), true);
assert.equal(
  isWithin("/prayer", "/pray"),
  false,
  "request detail is not Pray mode",
);
assert.equal(isWithin("/new", "/new"), true);

console.log("habits: all checks passed");
