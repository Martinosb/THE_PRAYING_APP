export function selectPrayerQueue(book, today) {
  const lastPrayed = new Map();
  const prayedToday = new Set();
  for (const log of book.logs) {
    if (log.prayed_on === today) prayedToday.add(log.request_id);
    if (
      log.prayed_on < today &&
      log.prayed_on > (lastPrayed.get(log.request_id) || "")
    ) {
      lastPrayed.set(log.request_id, log.prayed_on);
    }
  }

  const preferences = book.prayerQueue;
  const pinned = new Set(preferences?.pinned);
  const skipped = new Set(
    preferences?.skippedOn === today ? preferences.skipped : [],
  );
  const active = book.requests.filter((request) => request.status === "active");
  const remaining = active.filter((request) => !prayedToday.has(request.id));
  const eligible = remaining.filter((request) => !skipped.has(request.id));
  const suggestions = eligible
    .map((request) => ({
      request,
      pinned: pinned.has(request.id),
      lastPrayed: lastPrayed.get(request.id) || "",
    }))
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        a.lastPrayed.localeCompare(b.lastPrayed) ||
        Date.parse(a.request.created_at) - Date.parse(b.request.created_at) ||
        a.request.id.localeCompare(b.request.id),
    )
    .slice(0, 3);
  return {
    suggestions,
    activeCount: active.length,
    prayedCount: prayedToday.size,
    queuedCount: eligible.length,
    hasSkipped: remaining.length > eligible.length,
  };
}

export function prayerQueueReason({ pinned, lastPrayed }) {
  const history = lastPrayed
    ? "Last prayed " +
      new Date(lastPrayed + "T12:00:00").toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })
    : "No prayers logged yet";
  return pinned ? "Pinned · " + history : history;
}
