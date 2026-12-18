import assert from "node:assert/strict";
import test from "node:test";
import { empty } from "../src/book.ts";
import {
  BackupError,
  backupFileName,
  createBackup,
  fullScope,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from "../src/backup.ts";

function sampleBook() {
  return {
    ...empty(),
    categories: [{ id: "c1", name: "Family", color: "#c9a24a" }],
    requests: [
      { id: "r1", title: "Mum's health", status: "active", category_id: "c1" },
      { id: "r2", title: "Exams", status: "answered", answered_at: "2026-12-01T10:00:00Z" },
    ],
    logs: [
      { id: "l1", request_id: "r1", prayed_on: "2026-12-10", note: "Peace" },
      { id: "l2", request_id: "r2", prayed_on: "2026-12-11" },
    ],
    scriptures: [{ id: "s1", request_id: "r1", content: "Be still", reference: "Psalm 46:10" }],
    testimonies: { r2: { note: "Passed!", at: "2026-12-02" } },
    // These must never end up in a backup file.
    pending: [{ index: 1, kind: "create", row: { id: "r1" } }],
    categoryIds: { c1: "server-1" },
    imported: { x: "y" },
  };
}

test("a backup round-trips into an empty book", () => {
  const book = sampleBook();
  const text = serializeBackup(createBackup(book, fullScope, new Date("2026-12-18T12:00:00Z")));
  const { book: restored, summary } = restoreBackup(empty(), parseBackup(text), "merge");
  assert.deepEqual(restored.categories, book.categories);
  assert.deepEqual(restored.logs, book.logs);
  assert.deepEqual(restored.scriptures, book.scriptures);
  assert.deepEqual(restored.testimonies, book.testimonies);
  assert.deepEqual(restored.requests.map((r) => r.id), ["r1", "r2"]);
  assert.equal(summary.requests, 2);
  assert.equal(summary.logs, 2);
  assert.equal(summary.testimonies, 1);
  assert.equal(summary.skipped, 0);
});

test("a backup never contains sync bookkeeping", () => {
  const text = serializeBackup(createBackup(sampleBook()));
  assert.ok(!text.includes("pending"));
  assert.ok(!text.includes("categoryIds"));
  assert.ok(!text.includes("server-1"));
});

test("scope leaves parts out", () => {
  const book = sampleBook();
  const only = createBackup(book, { requests: true, history: false, testimonies: false });
  assert.equal(only.data.requests.length, 2);
  assert.equal(only.data.logs.length, 0);
  assert.deepEqual(only.data.testimonies, {});
  const history = createBackup(book, { requests: false, history: true, testimonies: false });
  assert.equal(history.data.requests.length, 0);
  assert.equal(history.data.logs.length, 2);
});

test("merge adds what is missing and never changes what is there", () => {
  const backup = parseBackup(serializeBackup(createBackup(sampleBook())));
  const current = {
    ...empty(),
    categories: [{ id: "local-family", name: "family" }],
    requests: [{ id: "r1", title: "Edited title", status: "active", category_id: "local-family" }],
  };
  const { book, summary } = restoreBackup(current, backup, "merge");
  assert.equal(book.requests.find((r) => r.id === "r1").title, "Edited title");
  assert.equal(book.requests.length, 2);
  // Same category name joins the existing one instead of duplicating.
  assert.equal(book.categories.length, 1);
  assert.equal(summary.requests, 1);
  assert.equal(summary.logs, 2);
  // Running it again adds nothing.
  const again = restoreBackup(book, backup, "merge");
  assert.equal(again.summary.requests + again.summary.logs + again.summary.testimonies, 0);
  assert.equal(again.book.logs.length, 2);
});

test("a request from the backup is re-pointed at a merged category", () => {
  const backup = parseBackup(serializeBackup(createBackup(sampleBook())));
  const current = { ...empty(), categories: [{ id: "mine", name: "FAMILY" }] };
  const { book } = restoreBackup(current, backup, "merge");
  assert.equal(book.requests.find((r) => r.id === "r1").category_id, "mine");
});

test("replace swaps the book for the backup", () => {
  const backup = parseBackup(serializeBackup(createBackup(sampleBook())));
  const current = {
    ...empty(),
    requests: [{ id: "old", title: "Old", status: "active" }],
    prayerQueue: { pinned: ["old"] },
    pending: [{ index: 1, kind: "create", row: { id: "old" } }],
  };
  const { book } = restoreBackup(current, backup, "replace");
  assert.deepEqual(book.requests.map((r) => r.id), ["r1", "r2"]);
  assert.equal(book.prayerQueue, undefined);
  assert.deepEqual(book.pending, []);
});

test("history for a request that is not there is skipped, not invented", () => {
  const backup = createBackup(sampleBook(), { requests: false, history: true, testimonies: false });
  const { book, summary } = restoreBackup(empty(), parseBackup(serializeBackup(backup)), "merge");
  assert.equal(book.logs.length, 0);
  assert.equal(summary.skipped, 2);
});

test("bad files are rejected with a clear message", () => {
  const cases = [
    "not json at all",
    "[]",
    JSON.stringify({ format: "something-else", version: 1, data: {} }),
    JSON.stringify({ format: "stillhour-backup", data: {} }),
    JSON.stringify({ format: "stillhour-backup", version: 99, data: {} }),
    JSON.stringify({ format: "stillhour-backup", version: 1, data: { requests: [{ id: "a", title: "x", status: "weird" }] } }),
    JSON.stringify({ format: "stillhour-backup", version: 1, data: { logs: [{ id: "a", request_id: "r", prayed_on: "yesterday" }] } }),
    JSON.stringify({ format: "stillhour-backup", version: 1, data: { requests: "nope" } }),
  ];
  for (const text of cases) assert.throws(() => parseBackup(text), BackupError);
});

test("a newer backup version asks for an app update", () => {
  assert.throws(
    () => parseBackup(JSON.stringify({ format: "stillhour-backup", version: 99, data: {} })),
    /newer version/,
  );
});

test("file name carries the local date", () => {
  assert.equal(backupFileName(new Date(2026, 11, 18)), "stillhour-backup-2026-12-18.json");
});
