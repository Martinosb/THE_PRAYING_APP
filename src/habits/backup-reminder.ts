import type { Book } from "../types.ts";

/** Days after the first prayer was written, before the first nudge. */
export const FIRST_NUDGE_DAYS = 14;
/** Days since the last backup, before the next nudge. */
export const REPEAT_NUDGE_DAYS = 30;
/** How long "Not now" keeps the card away. */
export const SNOOZE_DAYS = 14;

export type BackupState = {
  /** When a backup was last saved, as an ISO time. Empty if never. */
  lastBackupAt: string;
  /** The card stays hidden until this ISO time. Empty if not snoozed. */
  backupSnoozedUntil: string;
};

const DAY = 24 * 60 * 60 * 1000;
const time = (iso?: string | null) => {
  const value = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(value) ? null : value;
};

/** The latest time anything was written into the book, or null if unknown. */
function lastWrite(book: Book): number | null {
  const times = [
    ...book.requests.map((item) => time(item.created_at)),
    ...book.logs.map((item) => time(item.created_at)),
    ...book.scriptures.map((item) => time(item.created_at)),
    ...Object.values(book.testimonies ?? {}).map((item) => time(item.at)),
  ].filter((value): value is number => value !== null);
  return times.length ? Math.max(...times) : null;
}

/**
 * Whether to show the "back up your prayers" card. Prayers only live on this
 * phone, so a backup is worth asking for, but never when it would be noise:
 * an empty book, a recent backup, nothing new since the last one, or a card
 * the person has just put off.
 */
export function shouldRemindBackup(
  book: Book | null | undefined,
  state: BackupState,
  now = new Date(),
): boolean {
  if (!book || book.requests.length === 0) return false;
  const snoozed = time(state.backupSnoozedUntil);
  if (snoozed !== null && now.getTime() < snoozed) return false;

  const last = time(state.lastBackupAt);
  if (last !== null) {
    if (now.getTime() - last < REPEAT_NUDGE_DAYS * DAY) return false;
    // Nothing written since that backup means it is still complete.
    const wrote = lastWrite(book);
    return wrote !== null && wrote > last;
  }
  const first = Math.min(
    ...book.requests.map((item) => time(item.created_at) ?? Infinity),
  );
  if (!Number.isFinite(first)) return false;
  return now.getTime() - first >= FIRST_NUDGE_DAYS * DAY;
}

/** The ISO time a "Not now" should hide the card until. */
export function snoozeUntil(now = new Date()): string {
  return new Date(now.getTime() + SNOOZE_DAYS * DAY).toISOString();
}
