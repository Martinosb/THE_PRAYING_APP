// Run against a disposable local Supabase stack with the portal migrations.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import {
  apply,
  day,
  empty,
  importGuest,
  logSession,
  synchronize,
} from "../src/book.js";

const url = process.env.TEST_SUPABASE_URL || "http://127.0.0.1:54321";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
const key = process.env.TEST_SUPABASE_ANON_KEY;
assert.ok(key, "Set TEST_SUPABASE_ANON_KEY for the local test stack.");
const makeClient = () =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const client = makeClient();
const email = randomUUID() + "@example.com";
const password = randomUUID();
const signup = await client.auth.signUp({ email, password });
assert.ifError(signup.error);
await client.auth.signOut();
const login = await client.auth.signInWithPassword({ email, password });
assert.ifError(login.error);
const owner = login.data.user.id;
const stamp = new Date().toISOString();
// Simulate first use with no network, followed by guest import into the account.
let guest = apply(empty(), 0, {
  id: randomUUID(),
  name: "Family",
  created_at: stamp,
});
guest = apply(guest, 1, {
  id: randomUUID(),
  category_id: guest.categories[0].id,
  title: "Peace at home",
  status: "active",
  created_at: stamp,
});
guest = apply(guest, 2, {
  id: randomUUID(),
  request_id: guest.requests[0].id,
  prayed_on: day(),
  created_at: stamp,
});
let book = importGuest(empty(), guest, randomUUID);
assert.equal(importGuest(book, guest, randomUUID).pending.length, 3);
// The same category was independently created on the web before this phone reconnected.
const category = await client
  .from("portal_categories")
  .insert({ name: "Family", user_id: owner })
  .select()
  .single();
assert.ifError(category.error);
// Legacy pending writes remain readable after the operation-kind change.
book.pending = book.pending.map(({ index, row }) => ({ index, row }));
book = apply(book, 1, {
  id: book.requests[0].id,
  status: "answered",
  answered_at: stamp,
});
const offline = JSON.parse(JSON.stringify(book));
const received = await synchronize(offline, client, owner);
assert.equal(received.categories.length, 1);
assert.equal(received.requests[0].category_id, category.data.id);
assert.equal(received.logs.length, 1);
assert.equal(received.requests[0].status, "answered");
// Replay after an interrupted acknowledgement, then read on a second signed-in device.
const retried = await synchronize(offline, client, owner);
assert.equal(retried.logs.length, 1);
assert.equal(retried.requests.length, 1);
const phone2 = makeClient();
assert.ifError(
  (await phone2.auth.signInWithPassword({ email, password })).error,
);
assert.deepEqual(await synchronize(empty(), phone2, owner), retried);

// A category alias must survive a failed acknowledgement after its remote row is renamed.
let aliasBook = apply(received, 0, {
  id: randomUUID(),
  name: "Family",
  created_at: stamp,
});
const alias = aliasBook.categories.at(-1).id;
aliasBook = apply(aliasBook, 0, {
  id: alias,
  name: "Family & Friends",
  color: "#ef4444",
});
const saveAlias = async (from, to) => {
  aliasBook.categoryIds = { ...aliasBook.categoryIds, [from]: to };
};
await synchronize(aliasBook, client, owner, saveAlias);
const renamed = await synchronize(aliasBook, client, owner, saveAlias);
assert.equal(renamed.categories.length, 1);
assert.equal(renamed.categories[0].name, "Family & Friends");
assert.equal(renamed.categories[0].color, "#ef4444");

const newCategoryId = randomUUID();
let edited = apply(renamed, 0, {
  id: newCategoryId,
  name: "Health",
  description: "Healing and wholeness",
  color: "#22c55e",
  created_at: stamp,
});
const requestId = renamed.requests[0].id;
edited = apply(edited, 1, {
  id: requestId,
  title: "Peace and healing",
  details: "Pray for recovery",
  category_id: newCategoryId,
});
edited = logSession(
  edited,
  requestId,
  {
    prayed_on: day(),
    prayed_at: "07:40",
    duration_minutes: 12,
    note: "Prayed together",
  },
  randomUUID,
);
edited = apply(edited, 3, {
  id: randomUUID(),
  request_id: requestId,
  content: "The Lord is my shepherd.",
  reference: "Psalm 23:1",
  source: "manual",
  position: 0,
  created_at: stamp,
});
const published = await synchronize(edited, client, owner);
const replay = await synchronize(edited, client, owner);
assert.deepEqual(replay.logs, published.logs);
assert.deepEqual(replay.scriptures, published.scriptures);
assert.equal(replay.requests[0].title, published.requests[0].title);
assert.equal(replay.requests[0].category_id, published.requests[0].category_id);
const portalRead = await synchronize(empty(), phone2, owner);
assert.equal(portalRead.requests[0].title, "Peace and healing");
assert.equal(portalRead.requests[0].category_id, newCategoryId);
assert.equal(portalRead.requests[0].status, "answered");
assert.equal(portalRead.logs.length, 2);
assert.equal(
  portalRead.logs.find((log) => log.duration_minutes === 12)?.note,
  "Prayed together",
);
assert.equal(portalRead.scriptures[0].reference, "Psalm 23:1");

const portalEdit = await phone2
  .from("portal_prayer_requests")
  .update({ details: "Portal edit" })
  .eq("id", requestId);
assert.ifError(portalEdit.error);
assert.equal(
  (await synchronize(published, client, owner)).requests[0].details,
  "Portal edit",
);

// A request created offline can be moved after its category was deleted remotely.
const removedCategoryId = randomUUID();
let stranded = apply(published, 0, {
  id: removedCategoryId,
  name: "Temporary category",
  created_at: stamp,
});
stranded = await synchronize(stranded, client, owner);
const removed = await phone2
  .from("portal_categories")
  .delete()
  .eq("id", removedCategoryId);
assert.ifError(removed.error);
const strandedRequest = randomUUID();
stranded = apply(stranded, 1, {
  id: strandedRequest,
  title: "Offline request",
  category_id: removedCategoryId,
  status: "active",
  created_at: stamp,
});
await assert.rejects(
  synchronize(stranded, client, owner),
  /Move it to another category/,
);
const replacement = randomUUID();
stranded = apply(stranded, 0, {
  id: replacement,
  name: "Recovered",
  created_at: stamp,
});
stranded = apply(stranded, 1, {
  id: strandedRequest,
  category_id: replacement,
});
const recovered = await synchronize(stranded, client, owner);
assert.equal(
  recovered.requests.find((row) => row.id === strandedRequest)?.category_id,
  replacement,
);
const stranger = makeClient();
const other = await stranger.auth.signUp({
  email: randomUUID() + "@example.com",
  password: randomUUID(),
});
assert.ifError(other.error);
const hidden = await stranger
  .from("portal_prayer_requests")
  .select("*")
  .eq("user_id", owner);
assert.ifError(hidden.error);
assert.equal(hidden.data.length, 0);
console.log(
  "Passed guest import, legacy outbox, category reconciliation, retry, offline request edits, sessions, scriptures, two-way sync, and account isolation.",
);
