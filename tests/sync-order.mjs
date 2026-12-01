import assert from "node:assert/strict";
import {
  apply,
  deleteRequest,
  empty,
  recordPrayer,
  synchronize,
  unrecordPrayer,
} from "../src/book.js";

// A stand-in for the Supabase client that records each write in order.
function fakeClient() {
  const calls = [];
  const chain = (table, action, row) => {
    const query = {
      eq: () => query,
      ilike: () => Promise.resolve({ data: [], error: null }),
      order: () => query,
      range: () => Promise.resolve({ data: [], error: null }),
      then: (resolve) => {
        if (action !== "select") calls.push({ table, action, id: row?.id });
        return Promise.resolve({ data: [], error: null }).then(resolve);
      },
    };
    return query;
  };
  return {
    calls,
    from: (table) => ({
      upsert: (row) => chain(table, "upsert", row),
      update: (row) => chain(table, "update", row),
      delete: () => {
        const query = chain(table, "delete", null);
        const eqs = [];
        query.eq = (column, value) => {
          eqs.push([column, value]);
          if (column === "id")
            calls.push({ table, action: "delete", id: value });
          return query;
        };
        query.then = (resolve) =>
          Promise.resolve({ data: [], error: null }).then(resolve);
        return query;
      },
      select: () => chain(table, "select", null),
    }),
  };
}

let book = empty();
book = apply(book, 0, { id: "c", name: "Family", created_at: "x" });
book = apply(book, 1, {
  id: "r",
  category_id: "c",
  title: "Peace",
  status: "active",
  created_at: "x",
});
book = recordPrayer(book, "r", new Date(2026, 2, 10, 9), () => "log");
book = apply(book, 3, {
  id: "s",
  request_id: "r",
  content: "Peace",
  position: 0,
  created_at: "x",
});
book = deleteRequest(book, "r");

const client = fakeClient();
await synchronize(book, client, "owner");
assert.deepEqual(
  client.calls.map((call) => `${call.action}:${call.table}:${call.id}`),
  [
    "upsert:portal_categories:c",
    "upsert:portal_prayer_requests:r",
    "upsert:portal_prayer_logs:log",
    "upsert:portal_scriptures:s",
    "delete:portal_scriptures:s",
    "delete:portal_prayer_logs:log",
    "delete:portal_prayer_requests:r",
  ],
);

// An undone quick prayer is created and then removed in the same sync.
{
  let next = apply(empty(), 1, {
    id: "q",
    title: "Q",
    status: "active",
    created_at: "x",
  });
  next = recordPrayer(next, "q", new Date(2026, 2, 10, 9), () => "quick");
  next = unrecordPrayer(next, "q", "2026-03-10");
  const recorder = fakeClient();
  await synchronize(next, recorder, "owner");
  assert.deepEqual(
    recorder.calls.map((call) => `${call.action}:${call.id}`),
    ["upsert:q", "upsert:quick", "delete:quick"],
  );
}

console.log("sync order: all checks passed");
