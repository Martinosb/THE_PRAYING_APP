// What each AI feature sends, built from the prayer book. Plain functions
// with no UI or storage, so they are covered by tests/ai.mjs.

import { apply, day } from "../book.ts";
import { categoryPresets, findCategory, nextColor } from "../categories.ts";
import { localDate } from "../prayer-stats.ts";
import { daysAfter } from "../habits/streak.ts";
import { lastWeekSummary } from "../habits/week-summary.ts";
import type { Book, Category, PrayerRequest } from "../types.ts";

/** A short, stable hash of any JSON-able value (FNV-1a). */
export function hash(value: unknown): string {
  const input = JSON.stringify(value) ?? "";
  let result = 0x811c9dc5;
  for (let index = 0; index < input.length; index++) {
    result ^= input.charCodeAt(index);
    result = Math.imul(result, 0x01000193);
  }
  return (result >>> 0).toString(36);
}

/** Keep the newest `limit` cache entries. */
export function prune<T extends { at: number }>(
  entries: Record<string, T>,
  limit: number,
): Record<string, T> {
  const sorted = Object.entries(entries).sort((a, b) => b[1].at - a[1].at);
  return Object.fromEntries(sorted.slice(0, limit));
}

/** Whole days between two YYYY-MM-DD dates, safe across DST. */
function daysBetween(from: string, to: string): number {
  return Math.round((localDate(to).getTime() - localDate(from).getTime()) / 864e5);
}

function categoryName(book: Book, request: PrayerRequest): string {
  return (
    book.categories.find((item) => item.id === request.category_id)?.name ?? ""
  );
}

/** The parts of a request every AI task needs. */
export function requestInput(book: Book, request: PrayerRequest) {
  return {
    title: request.title,
    details: request.details ?? "",
    category: categoryName(book, request),
  };
}

/** The newest notes written while praying for one request. */
export function requestNotes(book: Book, id: string, limit = 5): string[] {
  return book.logs
    .filter((log) => log.request_id === id && log.note)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
    .map((log) => log.note);
}

/** Cache key for a result about one request: changes when the request does. */
export function requestKey(
  task: string,
  book: Book,
  request: PrayerRequest,
  extra: unknown = undefined,
): string {
  return `${task}:${request.id}:${hash([requestInput(book, request), extra])}`;
}

export function scripturesInput(book: Book, request: PrayerRequest) {
  const exclude = (book.scriptures ?? [])
    .filter((item) => item.request_id === request.id && item.reference)
    .map((item) => item.reference);
  return { ...requestInput(book, request), exclude };
}

export function prayerInput(book: Book, request: PrayerRequest) {
  return {
    ...requestInput(book, request),
    notes: requestNotes(book, request.id),
  };
}

export function testimonyInput(
  book: Book,
  request: PrayerRequest,
  draft: string | null | undefined,
  today = day(),
) {
  const added = request.created_at?.slice(0, 10);
  const end = request.answered_at?.slice(0, 10) ?? today;
  return {
    ...requestInput(book, request),
    notes: requestNotes(book, request.id, 8),
    draft: draft ?? "",
    days: added ? Math.max(1, daysBetween(added, end) + 1) : 0,
    times: book.logs.filter((log) => log.request_id === request.id).length,
  };
}

/** Guiding-line inputs for Pray mode, one per request, at most 12. */
export function promptsInput(book: Book, requests: PrayerRequest[]) {
  return { requests: requests.slice(0, 12).map((r) => requestInput(book, r)) };
}

export function reflectionInput(book: Book, today: string, goal: number) {
  const summary = lastWeekSummary(book, today);
  const end = daysAfter(summary.start, 6);
  const logs = book.logs.filter(
    (log) => log.prayed_on >= summary.start && log.prayed_on <= end,
  );
  const counts = new Map<string, number>();
  for (const log of logs)
    counts.set(log.request_id, (counts.get(log.request_id) ?? 0) + 1);
  const title = (id: string) => book.requests.find((item) => item.id === id)?.title;
  const prayed = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([id, count]) => ({ title: title(id), count }))
    .filter((item) => item.title);
  const answered = book.requests
    .filter((item) => {
      const date = item.answered_at?.slice(0, 10);
      return item.status === "answered" && date >= summary.start && date <= end;
    })
    .map((item) => item.title);
  return {
    week: summary.start,
    input: {
      days: summary.days,
      goal,
      prayers: summary.prayers,
      minutes: summary.minutes,
      prayed,
      answered,
      notes: logs
        .filter((log) => log.note)
        .slice(-10)
        .map((log) => log.note),
    },
  };
}

/** Requests for themes: newest 200 that aren't archived, with their ids. */
export function themesInput(book: Book) {
  const rows = book.requests
    .filter((item) => item.status !== "archived")
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
    .slice(0, 200);
  return {
    ids: rows.map((item) => item.id),
    input: {
      requests: rows.map((item) => ({
        title: item.title,
        category: categoryName(book, item),
      })),
    },
  };
}

/** Map a theme's indexes back to requests and count how many were answered. */
/** A theme as the AI returns it: indexes into the `ids` that were sent. */
export type Theme = { name: string; summary: string; items: number[] };

export function readThemes(book: Book, ids: string[], themes: Theme[]) {
  return themes
    .map((theme) => {
      const requests = theme.items
        .map((index) => book.requests.find((item) => item.id === ids[index]))
        .filter(Boolean);
      return {
        name: theme.name,
        summary: theme.summary,
        requests,
        answered: requests.filter((item) => item.status === "answered").length,
      };
    })
    .filter((theme) => theme.requests.length)
    .sort((a, b) => b.requests.length - a.requests.length);
}

/** Search inputs for the requests currently in view, with their ids. */
export function searchInput(
  rows: Pick<PrayerRequest, "id" | "title" | "details">[],
  query: string,
) {
  const list = rows.slice(0, 300);
  return {
    ids: list.map((item) => item.id),
    input: {
      query: query.trim(),
      requests: list.map((item) => ({
        title: item.title,
        details: item.details ?? "",
      })),
    },
  };
}

/**
 * Add the requests found by the AI to the book, creating any new categories
 * once. Each item is { title, details, category }.
 */
export type ParsedRequest = {
  title: string;
  details?: string | null;
  category?: string | null;
};

export function addParsedRequests(
  book: Book,
  items: ParsedRequest[],
  uuid: () => string,
  now = new Date(),
): { book: Book; ids: string[] } {
  const created_at = now.toISOString();
  let next = book;
  const ids: string[] = [];
  for (const item of items) {
    const title = item.title.trim().slice(0, 120);
    if (!title) continue;
    const name = (item.category || "Personal").trim().slice(0, 60);
    let category: Category | undefined = findCategory(next, name);
    if (!category) {
      const preset = categoryPresets.find(
        (row) => row.name.toLowerCase() === name.toLowerCase(),
      );
      category = {
        id: uuid(),
        name,
        color: preset?.color ?? nextColor(next),
        description: preset?.description ?? null,
        created_at,
      };
      next = apply(next, 0, category);
    }
    const id = uuid();
    ids.push(id);
    next = apply(next, 1, {
      id,
      title,
      details: item.details?.trim().slice(0, 2000) || null,
      category_id: category.id,
      status: "active",
      created_at,
    });
  }
  return { book: next, ids };
}
