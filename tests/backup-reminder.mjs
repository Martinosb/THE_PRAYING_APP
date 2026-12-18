import assert from "node:assert/strict";
import test from "node:test";
import { empty } from "../src/book.ts";
import { shouldRemindBackup, snoozeUntil } from "../src/habits/backup-reminder.ts";

const day = (n) => new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString();
const book = (created = [0], logs = []) => ({
  ...empty(),
  requests: created.map((n, i) => ({ id: `r${i}`, title: "x", status: "active", created_at: day(n) })),
  logs: logs.map((n, i) => ({ id: `l${i}`, request_id: "r0", prayed_on: "2026-01-01", created_at: day(n) })),
});
const never = { lastBackupAt: "", backupSnoozedUntil: "" };
const now = (n) => new Date(day(n));

test("an empty or missing book never asks", () => {
  assert.equal(shouldRemindBackup(null, never, now(100)), false);
  assert.equal(shouldRemindBackup(empty(), never, now(100)), false);
});

test("never backed up: asks only after two weeks", () => {
  assert.equal(shouldRemindBackup(book([0]), never, now(13)), false);
  assert.equal(shouldRemindBackup(book([0]), never, now(14)), true);
});

test("the first nudge counts from the oldest request", () => {
  assert.equal(shouldRemindBackup(book([10, 0]), never, now(14)), true);
});

test("a recent backup keeps the card away", () => {
  const state = { lastBackupAt: day(20), backupSnoozedUntil: "" };
  assert.equal(shouldRemindBackup(book([0], [25]), state, now(49)), false);
});

test("after a month it asks again, but only if something is new", () => {
  const state = { lastBackupAt: day(20), backupSnoozedUntil: "" };
  assert.equal(shouldRemindBackup(book([0], [30]), state, now(50)), true);
  assert.equal(shouldRemindBackup(book([0], [10]), state, now(50)), false);
});

test("not now hides it until the snooze ends", () => {
  const snoozed = { lastBackupAt: "", backupSnoozedUntil: snoozeUntil(now(14)) };
  assert.equal(shouldRemindBackup(book([0]), snoozed, now(20)), false);
  assert.equal(shouldRemindBackup(book([0]), snoozed, now(28)), true);
});

test("bad dates never crash or nag", () => {
  const odd = { ...empty(), requests: [{ id: "r", title: "x", status: "active" }] };
  assert.equal(shouldRemindBackup(odd, never, now(100)), false);
  assert.equal(shouldRemindBackup(book([0]), { lastBackupAt: "garbage", backupSnoozedUntil: "garbage" }, now(14)), true);
});
