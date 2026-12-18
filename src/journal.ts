// The printable prayer journal: a readable keepsake, built as one HTML page
// that is turned into a PDF on the device. Pure functions so they can be tested.
import type { Book, Category, PrayerRequest } from "./types.ts";
import type { BackupScope } from "./backup.ts";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `2026-12-18` or an ISO time → `18 Dec 2026`. Empty if it can't be read. */
export function formatDay(value?: string | null): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return "";
  const month = months[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month} ${match[1]}` : "";
}

/** Prayer text is untrusted as far as HTML goes: always escape it. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const plural = (count: number, one: string, many = one + "s") =>
  `${count} ${count === 1 ? one : many}`;

const css = `
  @page { margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1c1c1a; font-size: 12pt; line-height: 1.5; margin: 0; padding: 24px; }
  h1 { font-size: 26pt; margin: 0 0 4px; color: #193c33; font-weight: 600; }
  h2 { font-size: 16pt; margin: 30px 0 4px; color: #193c33; border-bottom: 2px solid #e3b35c; padding-bottom: 4px; page-break-after: avoid; }
  h3 { font-size: 11pt; margin: 18px 0 6px; color: #7a6a3a; text-transform: uppercase; letter-spacing: .08em; font-family: Helvetica, Arial, sans-serif; page-break-after: avoid; }
  .sub { color: #6b6b66; font-size: 10.5pt; margin: 0; }
  .summary { margin: 14px 0 0; padding: 10px 14px; background: #f6f1e4; border-radius: 6px; font-size: 11pt; }
  .item { margin: 0 0 14px; padding: 0 0 12px; border-bottom: 1px solid #e6e2d6; page-break-inside: avoid; }
  .title { font-size: 13pt; font-weight: 600; margin: 0; }
  .meta { color: #6b6b66; font-size: 9.5pt; font-family: Helvetica, Arial, sans-serif; margin: 2px 0 0; }
  .text { margin: 6px 0 0; white-space: pre-wrap; }
  .quote { margin: 8px 0 0; padding: 2px 0 2px 12px; border-left: 3px solid #e3b35c; font-style: italic; white-space: pre-wrap; }
  .ref { display: block; font-style: normal; font-size: 9.5pt; color: #7a6a3a; font-family: Helvetica, Arial, sans-serif; }
  .testimony { margin: 8px 0 0; padding: 8px 12px; background: #f6f1e4; border-radius: 6px; white-space: pre-wrap; }
  .log { margin: 0 0 8px; page-break-inside: avoid; }
  .empty { color: #6b6b66; font-style: italic; }
  .foot { margin-top: 36px; color: #8a8a84; font-size: 9pt; text-align: center; font-family: Helvetica, Arial, sans-serif; }
`;

type Context = {
  book: Book;
  scope: BackupScope;
  categories: Map<string, Category>;
  prayed: Map<string, { count: number; last: string }>;
};

function categoryName(ctx: Context, request: PrayerRequest): string {
  return (request.category_id && ctx.categories.get(request.category_id)?.name) || "";
}

function requestBlock(ctx: Context, request: PrayerRequest): string {
  const { scope, book } = ctx;
  const meta: string[] = [];
  const category = categoryName(ctx, request);
  if (category) meta.push(escapeHtml(category));
  const added = formatDay(request.created_at);
  if (added && scope.requests) meta.push(`Added ${added}`);
  if (request.status === "answered") {
    const answered = formatDay(request.answered_at);
    if (answered) meta.push(`Answered ${answered}`);
  }
  if (scope.history) {
    const stats = ctx.prayed.get(request.id);
    if (stats?.count)
      meta.push(`Prayed ${plural(stats.count, "time")}, last on ${formatDay(stats.last)}`);
  }
  const parts = [`<p class="title">${escapeHtml(request.title)}</p>`];
  if (meta.length) parts.push(`<p class="meta">${meta.join(" · ")}</p>`);
  if (scope.requests && request.details)
    parts.push(`<p class="text">${escapeHtml(request.details)}</p>`);
  if (scope.requests)
    for (const verse of book.scriptures.filter((row) => row.request_id === request.id))
      parts.push(
        `<p class="quote">${escapeHtml(verse.content)}${
          verse.reference ? `<span class="ref">${escapeHtml(verse.reference)}</span>` : ""
        }</p>`,
      );
  const testimony = book.testimonies?.[request.id];
  if (scope.testimonies && testimony?.note)
    parts.push(
      `<div class="testimony"><span class="meta">How God answered${
        formatDay(testimony.at) ? ` · ${formatDay(testimony.at)}` : ""
      }</span><br>${escapeHtml(testimony.note)}</div>`,
    );
  return `<div class="item">${parts.join("")}</div>`;
}

/** Newest first, then by title, so the order is the same every time. */
const byNewest = (field: "answered_at" | "created_at") => (a: PrayerRequest, b: PrayerRequest) =>
  (b[field] ?? "").localeCompare(a[field] ?? "") || a.title.localeCompare(b.title);

export function buildJournalHtml(
  book: Book,
  scope: BackupScope,
  options: { name?: string; now?: Date } = {},
): string {
  const now = options.now ?? new Date();
  const categories = new Map(book.categories.map((item) => [item.id, item]));
  const prayed = new Map<string, { count: number; last: string }>();
  for (const log of book.logs) {
    const entry = prayed.get(log.request_id) ?? { count: 0, last: "" };
    entry.count += 1;
    if (log.prayed_on > entry.last) entry.last = log.prayed_on;
    prayed.set(log.request_id, entry);
  }
  const ctx: Context = { book, scope, categories, prayed };
  const name = options.name?.trim();

  const answered = book.requests.filter((item) => item.status === "answered");
  const active = book.requests.filter((item) => item.status === "active");
  const archived = book.requests.filter((item) => item.status === "archived");
  const testimonyCount = answered.filter((item) => book.testimonies?.[item.id]?.note).length;

  const summary: string[] = [];
  if (scope.requests)
    summary.push(
      `${plural(book.requests.length, "request")}, ${answered.length} answered`,
    );
  if (scope.history) summary.push(`${plural(book.logs.length, "prayer")} logged`);
  if (scope.testimonies) summary.push(plural(testimonyCount, "testimony", "testimonies"));

  const body: string[] = [];
  if (scope.requests || scope.testimonies) {
    const shown = scope.requests
      ? answered
      : answered.filter((item) => book.testimonies?.[item.id]?.note);
    if (shown.length)
      body.push(
        `<h2>Answered prayers</h2>`,
        ...shown.sort(byNewest("answered_at")).map((item) => requestBlock(ctx, item)),
      );
  }
  if (scope.requests) {
    if (active.length) {
      body.push(`<h2>Praying for</h2>`);
      const groups = new Map<string, PrayerRequest[]>();
      for (const item of active) {
        const key = categoryName(ctx, item) || "Other";
        groups.set(key, [...(groups.get(key) ?? []), item]);
      }
      const order = [...groups.keys()].sort((a, b) =>
        a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b),
      );
      for (const key of order)
        body.push(
          `<h3>${escapeHtml(key)}</h3>`,
          ...groups.get(key)!.sort(byNewest("created_at")).map((item) => requestBlock(ctx, item)),
        );
    }
    if (archived.length)
      body.push(
        `<h2>Archived</h2>`,
        ...archived.sort(byNewest("created_at")).map((item) => requestBlock(ctx, item)),
      );
  }
  if (scope.history && book.logs.length) {
    const titles = new Map(book.requests.map((item) => [item.id, item.title]));
    body.push(`<h2>Prayer history</h2>`);
    const logs = [...book.logs].sort(
      (a, b) =>
        b.prayed_on.localeCompare(a.prayed_on) ||
        (b.prayed_at ?? b.created_at ?? "").localeCompare(a.prayed_at ?? a.created_at ?? ""),
    );
    for (const log of logs) {
      const details = [
        log.duration_minutes && log.duration_minutes > 0 ? plural(log.duration_minutes, "minute") : "",
      ].filter(Boolean);
      body.push(
        `<div class="log"><span class="meta">${escapeHtml(formatDay(log.prayed_on))}${
          details.length ? ` · ${details.join(" · ")}` : ""
        }</span><br><strong>${escapeHtml(titles.get(log.request_id) ?? "A request")}</strong>${
          log.note ? `<div class="text">${escapeHtml(log.note)}</div>` : ""
        }</div>`,
      );
    }
  }
  if (!body.length)
    body.push(`<p class="empty">There is nothing to show for the parts you chose.</p>`);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Prayer journal</title>
<style>${css}</style>
</head>
<body>
<h1>Prayer journal</h1>
<p class="sub">${name ? `${escapeHtml(name)} · ` : ""}Made on ${escapeHtml(formatDay(now.toISOString()))}</p>
${summary.length ? `<p class="summary">${escapeHtml(summary.join(" · "))}</p>` : ""}
${body.join("\n")}
<p class="foot">The Praying App · kept only on this phone</p>
</body>
</html>`;
}

/** `prayer-journal-2026-12-18.pdf` */
export function journalFileName(date = new Date()): string {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  return `prayer-journal-${day}.pdf`;
}
