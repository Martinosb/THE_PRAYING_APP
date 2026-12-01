export const tables = [
  "portal_categories",
  "portal_prayer_requests",
  "portal_prayer_logs",
  "portal_scriptures",
];
export const empty = () => ({
  categories: [],
  requests: [],
  logs: [],
  scriptures: [],
  pending: [],
});
export const groups = ["categories", "requests", "logs", "scriptures"];
export function day(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function apply(book, index, row, kind = undefined) {
  const key = groups[index];
  const records = book[key] ?? [];
  const found = records.some((item) => item.id === row.id);
  return {
    ...book,
    [key]: found
      ? records.map((item) => (item.id === row.id ? { ...item, ...row } : item))
      : [...records, row],
    pending: [
      ...book.pending,
      { index, row, kind: kind ?? (found ? "update" : "create") },
    ],
  };
}
export function recordPrayer(book, id, now, uuid) {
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
export function logSession(book, id, fields, uuid, now = new Date()) {
  if (!book.requests.some((request) => request.id === id))
    throw Error("This request is unavailable.");
  return apply(book, 2, {
    ...fields,
    id: uuid(),
    request_id: id,
    created_at: now.toISOString(),
  });
}

export function remapOperation(operation, categoryIds) {
  const { index, kind } = operation;
  const row = { ...operation.row };
  if (index === 0 && categoryIds[row.id]) {
    if (kind !== "update") return null;
    row.id = categoryIds[row.id];
  }
  if (index === 1 && categoryIds[row.category_id])
    row.category_id = categoryIds[row.category_id];
  return { index, kind, row };
}

export async function synchronize(
  book,
  client,
  owner,
  saveCategoryId = undefined,
) {
  const categoryIds = { ...book.categoryIds };
  // Send categories first so a later move can repair a deleted category reference.
  const operations = groups.flatMap((_, index) =>
    book.pending.filter((operation) => operation.index === index),
  );
  for (const [position, operation] of operations.entries()) {
    const patch = remapOperation(operation, categoryIds);
    if (!patch) continue;
    const { index, row } = patch;
    // Older books store status changes as partial rows without an operation kind.
    const kind =
      patch.kind ?? (index === 1 && !row.title ? "update" : "create");
    const table = client.from(tables[index]);
    const write = (fields) =>
      kind === "update"
        ? table.update(fields).eq("user_id", owner).eq("id", row.id)
        : table.upsert(
            { ...fields, user_id: owner },
            { onConflict: "id", ignoreDuplicates: true },
          );
    let result = await write(row);
    if (index === 0 && kind === "create" && result.error?.code === "23505") {
      const match = await table
        .select("id,name")
        .eq("user_id", owner)
        .ilike("name", row.name.replace(/[\\%_]/g, "\\$&"));
      if (match.error) throw match.error;
      const found = match.data.find(
        (cat) => cat.name.toLowerCase() === row.name.toLowerCase(),
      );
      if (found) {
        await saveCategoryId?.(row.id, found.id);
        categoryIds[row.id] = found.id;
        continue;
      }
    }
    if (index === 0 && kind === "update" && result.error?.code === "23505") {
      const superseded = operations
        .slice(position + 1)
        .some(
          (later) =>
            later.index === 0 &&
            later.row.id === operation.row.id &&
            later.row.name,
        );
      if (!superseded)
        throw Error(
          `A category named “${row.name}” already exists. Choose another name to sync.`,
        );
      const fields = { ...row };
      delete fields.name;
      if (Object.keys(fields).length === 1) continue;
      result = await write(fields);
    }
    if (index === 1 && result.error?.code === "23503") {
      const move = operations
        .slice(position + 1)
        .findLast(
          (later) =>
            later.index === 1 &&
            later.row.id === row.id &&
            later.row.category_id,
        );
      if (move)
        result = await write({
          ...row,
          category_id: remapOperation(move, categoryIds).row.category_id,
        });
      if (result.error?.code === "23503")
        throw Error(
          "A request's category was removed on the portal. Move it to another category to sync.",
        );
    }
    // Updates for records removed on the portal do not recreate those records.
    if (result.error) throw result.error;
  }
  const next = empty();
  for (const [i, table] of tables.entries()) {
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await client
        .from(table)
        .select("*")
        .eq("user_id", owner)
        .order("id")
        .range(offset, offset + 499);
      if (error) throw error;
      next[groups[i]].push(...data);
      if (data.length < 500) break;
    }
  }
  return next;
}

// Copy the guest's book only after the signed-in person explicitly chooses it.
// The receipt belongs to this account and keeps repeated imports idempotent.
export function importGuest(book, guest, uuid) {
  const ids = { ...book.imported };
  let next = book;
  for (const [index, group] of groups.entries()) {
    for (const row of guest[group] ?? []) {
      if (
        ids[row.id] &&
        (index !== 0 || next.categories.some((c) => c.id === ids[row.id]))
      )
        continue;
      if (index === 0) {
        const existing = next.categories.find(
          (c) => c.name.toLowerCase() === row.name.toLowerCase(),
        );
        if (existing) {
          ids[row.id] = existing.id;
          continue;
        }
      }
      const copy = { ...row, id: uuid() };
      ids[row.id] = copy.id;
      if (index === 1) copy.category_id = ids[row.category_id];
      if (index === 2 || index === 3) copy.request_id = ids[row.request_id];
      next = apply(next, index, copy);
    }
  }
  return { ...next, imported: ids };
}
