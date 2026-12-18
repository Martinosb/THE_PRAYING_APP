// Backup files: everything a person wrote, in one versioned JSON file.
// Pure functions only (no file or UI code) so they can be tested in Node.
import type {
  Book,
  Category,
  PrayerLog,
  PrayerRequest,
  Scripture,
  Testimony,
} from "./types.ts";

export const BACKUP_FORMAT = "stillhour-backup";
export const BACKUP_VERSION = 1;

/** What to put in a backup. Each part can be left out. */
export type BackupScope = {
  /** Requests, their categories and their scripture cards. */
  requests: boolean;
  /** Every time a request was prayed for, with notes. */
  history: boolean;
  /** The "how God answered" notes. */
  testimonies: boolean;
};

export const fullScope: BackupScope = {
  requests: true,
  history: true,
  testimonies: true,
};

export type Backup = {
  format: typeof BACKUP_FORMAT;
  version: number;
  exported_at: string;
  data: {
    categories: Category[];
    requests: PrayerRequest[];
    logs: PrayerLog[];
    scriptures: Scripture[];
    testimonies: Record<string, Testimony>;
  };
};

export type RestoreMode = "merge" | "replace";

export type RestoreSummary = {
  requests: number;
  logs: number;
  testimonies: number;
  /** Rows left out: already present, or pointing at a request that isn't there. */
  skipped: number;
};

/** A problem with a backup file, worded so it can be shown to the person. */
export class BackupError extends Error {}

/** `stillhour-backup-2026-12-18.json`, or `…-protected.json` for a password-protected one. */
export function backupFileName(date = new Date(), protectedFile = false): string {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  return `${BACKUP_FORMAT}-${day}${protectedFile ? "-protected" : ""}.json`;
}

export function createBackup(
  book: Book,
  scope: BackupScope = fullScope,
  now = new Date(),
): Backup {
  const requestIds = new Set(book.requests.map((item) => item.id));
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exported_at: now.toISOString(),
    data: {
      categories: scope.requests ? book.categories : [],
      requests: scope.requests ? book.requests : [],
      scriptures: scope.requests ? book.scriptures : [],
      logs: scope.history
        ? book.logs.filter((log) => requestIds.has(log.request_id))
        : [],
      testimonies: scope.testimonies
        ? Object.fromEntries(
            Object.entries(book.testimonies ?? {}).filter(([id]) =>
              requestIds.has(id),
            ),
          )
        : {},
    },
  };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}

const statuses = ["active", "answered", "archived"];
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown) => typeof value === "string";

function list(data: Record<string, unknown>, key: string): Record<string, unknown>[] {
  const value = data[key];
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every(isObject))
    throw new BackupError(`The file's "${key}" section isn't readable.`);
  for (const row of value)
    if (!isText(row.id) || !row.id)
      throw new BackupError(`An entry in "${key}" has no id.`);
  return value;
}

/** Read and check a backup file. Throws a `BackupError` if it can't be used. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("That file isn't a backup from The Praying App.");
  }
  if (!isObject(raw) || raw.format !== BACKUP_FORMAT)
    throw new BackupError("That file isn't a backup from The Praying App.");
  if (typeof raw.version !== "number" || raw.version < 1)
    throw new BackupError("This backup has no version number.");
  if (raw.version > BACKUP_VERSION)
    throw new BackupError(
      "This backup was made by a newer version of the app. Update the app and try again.",
    );
  if (!isObject(raw.data)) throw new BackupError("This backup is empty.");

  const data = raw.data;
  const categories = list(data, "categories");
  const requests = list(data, "requests");
  const logs = list(data, "logs");
  const scriptures = list(data, "scriptures");
  if (categories.some((row) => !isText(row.name)))
    throw new BackupError("A category in this backup has no name.");
  if (
    requests.some((row) => !isText(row.title) || !statuses.includes(row.status as string))
  )
    throw new BackupError("A prayer request in this backup is incomplete.");
  if (
    logs.some(
      (row) =>
        !isText(row.request_id) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.prayed_on as string),
    )
  )
    throw new BackupError("A prayer history entry in this backup is incomplete.");
  if (scriptures.some((row) => !isText(row.request_id) || !isText(row.content)))
    throw new BackupError("A scripture card in this backup is incomplete.");

  const testimonies: Record<string, Testimony> = {};
  if (data.testimonies !== undefined) {
    if (!isObject(data.testimonies))
      throw new BackupError("The testimonies in this backup aren't readable.");
    for (const [id, value] of Object.entries(data.testimonies)) {
      if (!isObject(value) || !isText(value.note) || !isText(value.at))
        throw new BackupError("A testimony in this backup is incomplete.");
      testimonies[id] = { note: value.note as string, at: value.at as string };
    }
  }

  return {
    format: BACKUP_FORMAT,
    version: raw.version,
    exported_at: isText(raw.exported_at) ? (raw.exported_at as string) : "",
    data: {
      categories: categories as unknown as Category[],
      requests: requests as unknown as PrayerRequest[],
      logs: logs as unknown as PrayerLog[],
      scriptures: scriptures as unknown as Scripture[],
      testimonies,
    },
  };
}

/**
 * Put a backup into a book.
 *
 * `replace` swaps the prayer book for the backup. `merge` adds what's missing
 * and never changes what's already there: a row with an id that exists stays
 * as it is, and a category with the same name as one you have joins it.
 */
export function restoreBackup(
  book: Book,
  backup: Backup,
  mode: RestoreMode,
): { book: Book; summary: RestoreSummary } {
  const base: Book =
    mode === "replace"
      ? {
          categories: [],
          requests: [],
          logs: [],
          scriptures: [],
          testimonies: {},
          // Pins and skips point at requests that are about to disappear.
          prayerQueue: undefined,
        }
      : book;
  const summary: RestoreSummary = { requests: 0, logs: 0, testimonies: 0, skipped: 0 };
  const { data } = backup;

  // Categories: same id, or same name, means "already here".
  const categories = [...base.categories];
  const categoryId = new Map<string, string>();
  for (const category of data.categories) {
    const existing =
      categories.find((item) => item.id === category.id) ??
      categories.find(
        (item) => item.name.toLowerCase() === category.name.toLowerCase(),
      );
    if (existing) categoryId.set(category.id, existing.id);
    else {
      categories.push(category);
      categoryId.set(category.id, category.id);
    }
  }

  const requests = [...base.requests];
  const requestIds = new Set(requests.map((item) => item.id));
  for (const request of data.requests) {
    if (requestIds.has(request.id)) {
      summary.skipped += 1;
      continue;
    }
    const mapped = request.category_id
      ? (categoryId.get(request.category_id) ??
        (categories.some((item) => item.id === request.category_id)
          ? request.category_id
          : null))
      : null;
    requests.push({ ...request, category_id: mapped });
    requestIds.add(request.id);
    summary.requests += 1;
  }

  const logs = [...base.logs];
  const logIds = new Set(logs.map((item) => item.id));
  for (const log of data.logs) {
    if (logIds.has(log.id) || !requestIds.has(log.request_id)) {
      summary.skipped += 1;
      continue;
    }
    logs.push(log);
    logIds.add(log.id);
    summary.logs += 1;
  }

  const scriptures = [...base.scriptures];
  const scriptureIds = new Set(scriptures.map((item) => item.id));
  for (const scripture of data.scriptures) {
    if (scriptureIds.has(scripture.id) || !requestIds.has(scripture.request_id)) {
      summary.skipped += 1;
      continue;
    }
    scriptures.push(scripture);
    scriptureIds.add(scripture.id);
  }

  const testimonies = { ...base.testimonies };
  for (const [id, testimony] of Object.entries(data.testimonies)) {
    if (testimonies[id] || !requestIds.has(id)) {
      summary.skipped += 1;
      continue;
    }
    testimonies[id] = testimony;
    summary.testimonies += 1;
  }

  return {
    book: { ...base, categories, requests, logs, scriptures, testimonies },
    summary,
  };
}
