import type { Book, OperationKind, PrayerLog, RowPatch } from "./types.ts";

export const empty = (): Book => ({
  categories: [],
  requests: [],
  logs: [],
  scriptures: [],
});
export const groups = ["categories", "requests", "logs", "scriptures"] as const;
export function day(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
/** Add, change or remove one row in the book. */
export function apply(
  book: Book,
  index: number,
  row: RowPatch,
  kind: OperationKind | undefined = undefined,
): Book {
  const key = groups[index];
  const records = book[key] ?? [];
  if (kind === "delete")
    return { ...book, [key]: records.filter((item) => item.id !== row.id) };
  const found = records.some((item) => item.id === row.id);
  return {
    ...book,
    [key]: found
      ? records.map((item) => (item.id === row.id ? { ...item, ...row } : item))
      : [...records, row],
  };
}

// Remove a request with everything that belongs to it.
export function deleteRequest(book: Book, id: string): Book {
  let next = book;
  for (const log of book.logs.filter((item) => item.request_id === id))
    next = apply(next, 2, log, "delete");
  for (const item of (book.scriptures ?? []).filter(
    (row) => row.request_id === id,
  ))
    next = apply(next, 3, item, "delete");
  next = apply(next, 1, { id }, "delete");
  const testimonies = { ...next.testimonies };
  delete testimonies[id];
  return {
    ...next,
    testimonies,
    prayerQueue: next.prayerQueue && {
      ...next.prayerQueue,
      pinned: (next.prayerQueue.pinned || []).filter((pin) => pin !== id),
      skipped: (next.prayerQueue.skipped || []).filter((skip) => skip !== id),
    },
  };
}

// Undo a one-tap prayer: remove today's quick log for this request.
export function unrecordPrayer(book: Book, id: string, date: string): Book {
  const log = book.logs.find(
    (item) =>
      item.request_id === id &&
      item.prayed_on === date &&
      !item.note &&
      !item.duration_minutes,
  );
  return log ? apply(book, 2, log, "delete") : book;
}
export function recordPrayer(
  book: Book,
  id: string,
  now: Date,
  uuid: () => string,
): Book {
  const date = day(now);
  if (
    !book.requests.some(
      (request) => request.id === id && request.status === "active",
    ) ||
    book.logs.some((log) => log.request_id === id && log.prayed_on === date)
  )
    return book;
  return apply(book, 2, {
    id: uuid(),
    request_id: id,
    prayed_on: date,
    created_at: now.toISOString(),
  });
}
export function logSession(
  book: Book,
  id: string,
  fields: Partial<PrayerLog>,
  uuid: () => string,
  now = new Date(),
): Book {
  if (!book.requests.some((request) => request.id === id))
    throw Error("This request is unavailable.");
  return apply(book, 2, {
    ...fields,
    id: uuid(),
    request_id: id,
    created_at: now.toISOString(),
  });
}
