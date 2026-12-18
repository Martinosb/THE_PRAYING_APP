import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import {
  decryptBackup,
  encryptBackup,
  fromBase64,
  isEncryptedBackup,
  toBase64,
} from "../src/backup-crypto.ts";
import { BackupError, createBackup, parseBackup, serializeBackup } from "../src/backup.ts";
import { empty } from "../src/book.ts";

// Real cost is tuned for a phone; tests use a cheap setting so they stay fast.
const cheap = { N: 2 ** 10, r: 8, p: 1 };
const random = (n) => new Uint8Array(randomBytes(n));
const password = "correct horse battery";

test("base64 round-trips every length", () => {
  for (let length = 0; length < 40; length++) {
    const bytes = random(length);
    assert.deepEqual(fromBase64(toBase64(bytes)), bytes);
  }
  assert.equal(toBase64(new TextEncoder().encode("Man")), "TWFu");
  assert.throws(() => fromBase64("not base64!"), BackupError);
});

test("a protected backup opens with the right password", async () => {
  const book = {
    ...empty(),
    requests: [{ id: "r1", title: "Mum’s health — please 🙏", status: "active" }],
  };
  const plain = serializeBackup(createBackup(book));
  const sealed = await encryptBackup(plain, password, random, cheap);
  assert.ok(isEncryptedBackup(sealed));
  assert.ok(!sealed.includes("Mum"), "prayer text must not appear in the file");
  const opened = await decryptBackup(sealed, password);
  assert.equal(opened, plain);
  assert.equal(parseBackup(opened).data.requests[0].title, book.requests[0].title);
});

test("the wrong password is refused", async () => {
  const sealed = await encryptBackup("secret", password, random, cheap);
  await assert.rejects(decryptBackup(sealed, "not the password"), /Wrong password/);
  await assert.rejects(decryptBackup(sealed, ""), BackupError);
});

test("a changed file is refused", async () => {
  const sealed = JSON.parse(await encryptBackup("secret prayers", password, random, cheap));
  const bytes = fromBase64(sealed.data);
  bytes[0] ^= 1;
  await assert.rejects(
    decryptBackup(JSON.stringify({ ...sealed, data: toBase64(bytes) }), password),
    /Wrong password, or the file has been changed/,
  );
});

test("the header is sealed too, so settings can't be swapped", async () => {
  const sealed = JSON.parse(await encryptBackup("secret", password, random, cheap));
  const swapped = { ...sealed, kdf: { ...sealed.kdf, p: 2 } };
  await assert.rejects(decryptBackup(JSON.stringify(swapped), password), BackupError);
});

test("every file is different, even for the same text and password", async () => {
  const a = JSON.parse(await encryptBackup("same", password, random, cheap));
  const b = JSON.parse(await encryptBackup("same", password, random, cheap));
  assert.notEqual(a.nonce, b.nonce);
  assert.notEqual(a.kdf.salt, b.kdf.salt);
  assert.notEqual(a.data, b.data);
});

test("short passwords are refused when protecting", async () => {
  await assert.rejects(encryptBackup("x", "short", random, cheap), /at least 8/);
});

test("the same password typed with different Unicode forms still works", async () => {
  const sealed = await encryptBackup("x", "café secret", random, cheap);
  assert.equal(await decryptBackup(sealed, "café secret"), "x");
});

test("a hostile file can't demand huge memory or odd settings", async () => {
  const sealed = JSON.parse(await encryptBackup("x", password, random, cheap));
  for (const kdf of [
    { ...sealed.kdf, N: 2 ** 30 },
    { ...sealed.kdf, N: 1000 },
    { ...sealed.kdf, r: 64 },
    { ...sealed.kdf, p: 99 },
    { ...sealed.kdf, name: "pbkdf2" },
  ])
    await assert.rejects(
      decryptBackup(JSON.stringify({ ...sealed, kdf }), password),
      /settings this app doesn't support/,
    );
});

test("bad and newer files give clear messages", async () => {
  await assert.rejects(decryptBackup("nope", password), BackupError);
  await assert.rejects(decryptBackup("{}", password), /isn't a protected backup/);
  await assert.rejects(
    decryptBackup(JSON.stringify({ format: "stillhour-backup-encrypted", version: 9 }), password),
    /newer version/,
  );
  assert.equal(isEncryptedBackup(serializeBackup(createBackup(empty()))), false);
  assert.equal(isEncryptedBackup("garbage"), false);
});
