import assert from "node:assert/strict";
import test from "node:test";
import { empty } from "../src/book.ts";
import { fullScope } from "../src/backup.ts";
import { buildJournalHtml, escapeHtml, formatDay, journalFileName } from "../src/journal.ts";

const book = () => ({
  ...empty(),
  categories: [{ id: "c1", name: "Family" }],
  requests: [
    { id: "r1", title: "Mum's <health>", details: "Line one\nLine two", status: "active", category_id: "c1", created_at: "2026-11-01T08:00:00Z" },
    { id: "r2", title: "Exams", status: "answered", created_at: "2026-10-01T08:00:00Z", answered_at: "2026-12-01T10:00:00Z" },
    { id: "r3", title: "Old worry", status: "archived", created_at: "2026-09-01T08:00:00Z" },
    { id: "r4", title: "Unsorted", status: "active", created_at: "2026-11-05T08:00:00Z" },
  ],
  logs: [
    { id: "l1", request_id: "r1", prayed_on: "2026-11-02", note: "Peace <b>came</b>", duration_minutes: 5 },
    { id: "l2", request_id: "r1", prayed_on: "2026-11-10" },
  ],
  scriptures: [{ id: "s1", request_id: "r1", content: "Be still & know", reference: "Psalm 46:10" }],
  testimonies: { r2: { note: "I passed!", at: "2026-12-02" } },
});
const now = new Date("2026-12-18T12:00:00Z");

test("dates read as day, month, year", () => {
  assert.equal(formatDay("2026-12-18"), "18 Dec 2026");
  assert.equal(formatDay("2026-01-05T23:59:00Z"), "5 Jan 2026");
  assert.equal(formatDay(""), "");
  assert.equal(formatDay("garbage"), "");
  assert.equal(formatDay("2026-13-01"), "");
});

test("prayer text can never inject HTML", () => {
  assert.equal(escapeHtml(`<script>alert("x")</script> & 'y'`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;");
  const html = buildJournalHtml(book(), fullScope, { name: "<img onerror=x>", now });
  assert.ok(!html.includes("<health>"));
  assert.ok(!html.includes("<b>came</b>"));
  assert.ok(!html.includes("<img onerror"));
  assert.ok(html.includes("Mum&#39;s &lt;health&gt;"));
  assert.ok(html.includes("Be still &amp; know"));
});

test("the full journal has every section in a sensible order", () => {
  const html = buildJournalHtml(book(), fullScope, { name: "Martin", now });
  const order = ["Answered prayers", "Praying for", "Archived", "Prayer history"].map((h) => html.indexOf(`<h2>${h}</h2>`));
  assert.ok(order.every((i) => i > 0), "all sections present");
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.ok(html.includes("Martin · Made on 18 Dec 2026"));
  assert.ok(html.includes("4 requests, 1 answered"));
  assert.ok(html.includes("2 prayers logged"));
  assert.ok(html.includes("1 testimony"));
  assert.ok(html.includes("I passed!"));
  assert.ok(html.includes("Psalm 46:10"));
  assert.ok(html.includes("Prayed 2 times, last on 10 Nov 2026"));
  assert.ok(html.includes("<h3>Family</h3>") && html.includes("<h3>Other</h3>"));
  assert.ok(html.indexOf("<h3>Family</h3>") < html.indexOf("<h3>Other</h3>"));
});

test("leaving parts out leaves them out", () => {
  const onlyRequests = buildJournalHtml(book(), { requests: true, history: false, testimonies: false }, { now });
  assert.ok(!onlyRequests.includes("I passed!"));
  assert.ok(!onlyRequests.includes("Prayer history"));
  assert.ok(!onlyRequests.includes("Prayed 2 times"));
  const onlyTestimonies = buildJournalHtml(book(), { requests: false, history: false, testimonies: true }, { now });
  assert.ok(onlyTestimonies.includes("I passed!"));
  assert.ok(!onlyTestimonies.includes("Praying for"));
  assert.ok(!onlyTestimonies.includes("Be still"));
  const onlyHistory = buildJournalHtml(book(), { requests: false, history: true, testimonies: false }, { now });
  assert.ok(onlyHistory.includes("Prayer history") && onlyHistory.includes("5 minutes"));
  assert.ok(!onlyHistory.includes("Praying for"));
});

test("an empty book still makes a valid page", () => {
  const html = buildJournalHtml(empty(), fullScope, { now });
  assert.ok(html.startsWith("<!DOCTYPE html>"));
  assert.ok(html.includes("nothing to show"));
});

test("the output is the same every time", () => {
  assert.equal(buildJournalHtml(book(), fullScope, { now }), buildJournalHtml(book(), fullScope, { now }));
});

test("file name carries the local date", () => {
  assert.equal(journalFileName(new Date(2026, 11, 18)), "prayer-journal-2026-12-18.pdf");
});
