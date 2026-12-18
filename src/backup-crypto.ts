// Password protection for backup files. Pure functions (the caller supplies the
// random bytes) so they can be tested in Node.
//
// The password is stretched into a key with scrypt, then the backup is sealed
// with XChaCha20-Poly1305. The seal also detects a wrong password or a file
// that was changed, so a bad decrypt never produces garbage.
import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { scryptAsync } from "@noble/hashes/scrypt.js";
import { BackupError } from "./backup.ts";

export const ENCRYPTED_FORMAT = "stillhour-backup-encrypted";
export const ENCRYPTED_VERSION = 1;
export const MIN_PASSWORD_LENGTH = 8;

export type Cost = { N: number; r: number; p: number };

/** About 32 MB of memory; slow enough to hinder guessing, quick enough for a phone. */
export const defaultCost: Cost = { N: 2 ** 15, r: 8, p: 1 };

// Files tell us their own cost, so cap it: a hostile file must not be able to
// ask for gigabytes of memory.
const MAX_N = 2 ** 17;
const MAX_R = 8;
const MAX_P = 4;

export type Envelope = {
  format: typeof ENCRYPTED_FORMAT;
  version: number;
  kdf: { name: "scrypt"; N: number; r: number; p: number; salt: string };
  cipher: "xchacha20poly1305";
  nonce: string;
  data: string;
};

export type RandomBytes = (count: number) => Uint8Array;

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function toBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += alphabet[(n >> 18) & 63] + alphabet[(n >> 12) & 63];
    out += i + 1 < bytes.length ? alphabet[(n >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? alphabet[n & 63] : "=";
  }
  return out;
}

export function fromBase64(text: string): Uint8Array {
  if (typeof text !== "string" || text.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(text))
    throw new BackupError("This backup file is damaged.");
  const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  const bytes = new Uint8Array((text.length / 4) * 3 - padding);
  let at = 0;
  for (let i = 0; i < text.length; i += 4) {
    const n =
      (alphabet.indexOf(text[i]) << 18) |
      (alphabet.indexOf(text[i + 1]) << 12) |
      ((text[i + 2] === "=" ? 0 : alphabet.indexOf(text[i + 2])) << 6) |
      (text[i + 3] === "=" ? 0 : alphabet.indexOf(text[i + 3]));
    if (at < bytes.length) bytes[at++] = (n >> 16) & 255;
    if (at < bytes.length) bytes[at++] = (n >> 8) & 255;
    if (at < bytes.length) bytes[at++] = n & 255;
  }
  return bytes;
}

// Different keyboards can type the "same" password as different characters.
const passwordBytes = (password: string) =>
  new TextEncoder().encode(password.normalize("NFKC"));

// The header is sealed along with the data, so its settings can't be swapped.
const header = (kdf: Envelope["kdf"]) =>
  new TextEncoder().encode(
    [ENCRYPTED_FORMAT, ENCRYPTED_VERSION, "scrypt", kdf.N, kdf.r, kdf.p, kdf.salt].join("|"),
  );

const deriveKey = (password: string, kdf: Envelope["kdf"]) =>
  scryptAsync(passwordBytes(password), fromBase64(kdf.salt), {
    N: kdf.N,
    r: kdf.r,
    p: kdf.p,
    dkLen: 32,
    // Yield to the screen now and then so the app doesn't freeze while working.
    asyncTick: 20,
  });

/** True if the text is a password-protected backup. */
export function isEncryptedBackup(text: string): boolean {
  try {
    const raw = JSON.parse(text);
    return typeof raw === "object" && raw !== null && raw.format === ENCRYPTED_FORMAT;
  } catch {
    return false;
  }
}

/** Seal backup text with a password. Returns the text of the protected file. */
export async function encryptBackup(
  plain: string,
  password: string,
  random: RandomBytes,
  cost: Cost = defaultCost,
): Promise<string> {
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new BackupError(`Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`);
  const kdf = { name: "scrypt" as const, ...cost, salt: toBase64(random(16)) };
  const nonce = random(24);
  const key = await deriveKey(password, kdf);
  const data = xchacha20poly1305(key, nonce, header(kdf)).encrypt(
    new TextEncoder().encode(plain),
  );
  const envelope: Envelope = {
    format: ENCRYPTED_FORMAT,
    version: ENCRYPTED_VERSION,
    kdf,
    cipher: "xchacha20poly1305",
    nonce: toBase64(nonce),
    data: toBase64(data),
  };
  return JSON.stringify(envelope, null, 2);
}

/** Open a protected backup. Throws a `BackupError` for a wrong password or a damaged file. */
export async function decryptBackup(text: string, password: string): Promise<string> {
  let raw: any;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("That file isn't a backup from The Praying App.");
  }
  if (raw?.format !== ENCRYPTED_FORMAT)
    throw new BackupError("That file isn't a protected backup.");
  if (typeof raw.version !== "number" || raw.version > ENCRYPTED_VERSION)
    throw new BackupError(
      "This backup was made by a newer version of the app. Update the app and try again.",
    );
  const kdf = raw.kdf;
  if (
    raw.version < 1 ||
    raw.cipher !== "xchacha20poly1305" ||
    kdf?.name !== "scrypt" ||
    !Number.isInteger(kdf.N) ||
    !Number.isInteger(kdf.r) ||
    !Number.isInteger(kdf.p) ||
    kdf.N < 2 ||
    (kdf.N & (kdf.N - 1)) !== 0 ||
    kdf.N > MAX_N ||
    kdf.r < 1 ||
    kdf.r > MAX_R ||
    kdf.p < 1 ||
    kdf.p > MAX_P ||
    typeof kdf.salt !== "string"
  )
    throw new BackupError("This backup uses settings this app doesn't support.");
  const nonce = fromBase64(raw.nonce);
  const data = fromBase64(raw.data);
  if (nonce.length !== 24 || data.length < 16)
    throw new BackupError("This backup file is damaged.");
  const key = await deriveKey(password, kdf);
  try {
    return new TextDecoder().decode(
      xchacha20poly1305(key, nonce, header(kdf)).decrypt(data),
    );
  } catch {
    throw new BackupError("Wrong password, or the file has been changed.");
  }
}
