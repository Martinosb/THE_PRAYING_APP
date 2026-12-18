import assert from "node:assert/strict";
import test from "node:test";
import { empty } from "../src/book.ts";
import { csvFileName, csvText, csvValue, historyCsv, requestsCsv } from "../src/csv.ts";

const book = () => ({
  ...empty(),
  categories: [{ id: "c1", name: "Family, close" }],
  requests: [
    { id: "r1", title: 'Mum said "rest", then slept', details: "Line one\nLine two", status: "active", category_id: "c1", created_at: "2026-11-01T08:00:00Z" },
    { id: "r2", title: "=HYPERLINK(\"http://evil\")", status: "answered", created_at: "2026-10-01T08:00:00Z", answered_at: "2026-12-01T10:00:00Z" },
  ],
  logs: [
    { id: "l1", request_id: "r1", prayed_on: "2026-11-02", note: "Peace, finally", duration_minutes: 5 },
    { id: "l2", request_id: "r1", prayed_on: "2026-11-10" },
    { id: "l3", request_id: "r2", prayed_on: "2026-11-11", note: "-1 point" },
  ],
  scriptures: [{ id: "s1", request_id: "r1", content: "Be still", reference: "Psalm 46:10" }],
  testimonies: { r2: { note: "@home safe", at: "2026-12-02" } },
});

// A small CSV reader, so the tests check what a spreadsheet would actually see.
function parse(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = text.replace(/^﻿/, "").length ? 0 : 0, t = text.replace(/^﻿/, ""); i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r") { /* skip */ }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  return rows;
}

test("cells with commas, quotes and new lines survive a round trip", () => {
  const rows = parse(requestsCsv(book()));
  const mum = rows.find((r) => r[0].startsWith("Mum"));
  assert.equal(mum[0], 'Mum said "rest", then slept');
  assert.equal(mum[2], "Family, close");
  assert.equal(mum[3], "Line one\nLine two");
  assert.equal(rows[0].length, 11);
  assert.ok(rows.every((r) => r.length === 11));
});

test("text that would run as a formula is neutralised", () => {
  assert.equal(csvText("=1+1"), "'=1+1");
  assert.equal(csvText("+44 20"), "'+44 20");
  assert.equal(csvText("-1 point"), "'-1 point");
  assert.equal(csvText("@home"), "'@home");
  assert.equal(csvText("\tx"), "'\tx");
  assert.equal(csvText("plain"), "plain");
  const rows = parse(requestsCsv(book()));
  const evil = rows.find((r) => r[1] === "answered");
  assert.ok(evil[0].startsWith("'="));
  assert.equal(evil[10], "'@home safe");
  // Numbers and dates the app writes are left alone.
  assert.equal(csvValue(0), "0");
  assert.equal(csvValue("2026-12-01"), "2026-12-01");
});

test("requests carry prayer counts, scripture and testimonies", () => {
  const rows = parse(requestsCsv(book()));
  assert.deepEqual(rows[0].slice(0, 2), ["Title", "Status"]);
  const mum = rows.find((r) => r[0].startsWith("Mum"));
  assert.equal(mum[4], "2026-11-01");
  assert.equal(mum[6], "2");
  assert.equal(mum[7], "5");
  assert.equal(mum[8], "2026-11-10");
  assert.equal(mum[9], "Be still (Psalm 46:10)");
  const oldest = rows[1];
  assert.equal(oldest[1], "answered");
  assert.equal(oldest[5], "2026-12-01");
});

test("history is newest first with notes and minutes", () => {
  const rows = parse(historyCsv(book()));
  assert.deepEqual(rows[0], ["Date", "Request", "Minutes", "Note"]);
  assert.deepEqual(rows.slice(1).map((r) => r[0]), ["2026-11-11", "2026-11-10", "2026-11-02"]);
  assert.equal(rows[3][2], "5");
  assert.equal(rows[3][3], "Peace, finally");
  assert.equal(rows[1][3], "'-1 point");
});

test("files start with a byte-order mark and use Windows line endings", () => {
  const text = requestsCsv(book());
  assert.equal(text.charCodeAt(0), 0xfeff);
  assert.ok(text.includes("\r\n") && text.endsWith("\r\n"));
});

test("an empty book gives just the header", () => {
  assert.equal(parse(requestsCsv(empty())).length, 1);
  assert.equal(parse(historyCsv(empty())).length, 1);
});

test("file names say what is inside", () => {
  assert.equal(csvFileName("requests", new Date(2026, 11, 18)), "prayer-requests-2026-12-18.csv");
  assert.equal(csvFileName("history", new Date(2026, 11, 18)), "prayer-history-2026-12-18.csv");
});
