// Spreadsheet exports (CSV). Pure functions so they can be tested in Node.
import type { Book } from "./types.ts";

export type CsvKind = "requests" | "history";

const BOM = "﻿"; // so Excel reads accents and emoji as UTF-8

/**
 * One cell of text the person wrote. A cell that starts with = + - @ (or a tab
 * or return) would be run as a formula by Excel and Sheets, so it gets a
 * leading apostrophe, which spreadsheets show as plain text.
 */
export function csvText(value: unknown): string {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return quote(text);
}

/** A cell that is a number or a date the app wrote itself. */
export function csvValue(value: unknown): string {
  return quote(String(value ?? ""));
}

function quote(text: string): string {
  return /[",\r\n]|^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const row = (cells: string[]) => cells.join(",");
const date = (value?: string | null) => (/^\d{4}-\d{2}-\d{2}/.test(value ?? "") ? value!.slice(0, 10) : "");

/** One line per prayer request, with how often it was prayed for. */
export function requestsCsv(book: Book): string {
  const categories = new Map(book.categories.map((item) => [item.id, item.name]));
  const prayed = new Map<string, { count: number; last: string; minutes: number }>();
  for (const log of book.logs) {
    const entry = prayed.get(log.request_id) ?? { count: 0, last: "", minutes: 0 };
    entry.count += 1;
    entry.minutes += log.duration_minutes && log.duration_minutes > 0 ? log.duration_minutes : 0;
    if (log.prayed_on > entry.last) entry.last = log.prayed_on;
    prayed.set(log.request_id, entry);
  }
  const lines = [
    row([
      "Title", "Status", "Category", "Details", "Added", "Answered",
      "Times prayed", "Minutes prayed", "Last prayed", "Scripture", "Testimony",
    ].map(csvValue)),
  ];
  for (const request of [...book.requests].sort((a, b) =>
    (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.title.localeCompare(b.title),
  )) {
    const stats = prayed.get(request.id);
    const verses = book.scriptures
      .filter((item) => item.request_id === request.id)
      .map((item) => (item.reference ? `${item.content} (${item.reference})` : item.content))
      .join(" | ");
    lines.push(
      row([
        csvText(request.title),
        csvValue(request.status),
        csvText(request.category_id ? (categories.get(request.category_id) ?? "") : ""),
        csvText(request.details ?? ""),
        csvValue(date(request.created_at)),
        csvValue(date(request.answered_at)),
        csvValue(stats?.count ?? 0),
        csvValue(stats?.minutes ?? 0),
        csvValue(stats?.last ?? ""),
        csvText(verses),
        csvText(book.testimonies?.[request.id]?.note ?? ""),
      ]),
    );
  }
  return BOM + lines.join("\r\n") + "\r\n";
}

/** One line per time a request was prayed for, newest first. */
export function historyCsv(book: Book): string {
  const titles = new Map(book.requests.map((item) => [item.id, item.title]));
  const lines = [row(["Date", "Request", "Minutes", "Note"].map(csvValue))];
  for (const log of [...book.logs].sort(
    (a, b) =>
      b.prayed_on.localeCompare(a.prayed_on) ||
      (b.prayed_at ?? b.created_at ?? "").localeCompare(a.prayed_at ?? a.created_at ?? ""),
  ))
    lines.push(
      row([
        csvValue(log.prayed_on),
        csvText(titles.get(log.request_id) ?? ""),
        csvValue(log.duration_minutes && log.duration_minutes > 0 ? log.duration_minutes : ""),
        csvText(log.note ?? ""),
      ]),
    );
  return BOM + lines.join("\r\n") + "\r\n";
}

/** `prayer-requests-2026-12-18.csv` or `prayer-history-2026-12-18.csv` */
export function csvFileName(kind: CsvKind, date = new Date()): string {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  return `prayer-${kind === "requests" ? "requests" : "history"}-${day}.csv`;
}
