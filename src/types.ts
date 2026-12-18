// The prayer book's data model. Rows mirror the `portal_*` tables in Supabase,
// so field names stay snake_case; everything else is the app's own state.

export type RequestStatus = "active" | "answered" | "archived";

export type Category = {
  id: string;
  name: string;
  color?: string | null;
  description?: string | null;
  created_at?: string;
};

export type PrayerRequest = {
  id: string;
  title: string;
  details?: string | null;
  status: RequestStatus;
  category_id?: string | null;
  created_at?: string;
  answered_at?: string | null;
};

/** One time a request was prayed for, optionally with a note and duration. */
export type PrayerLog = {
  id: string;
  request_id: string;
  /** Local calendar day, `YYYY-MM-DD`. */
  prayed_on: string;
  prayed_at?: string | null;
  duration_minutes?: number | null;
  note?: string | null;
  created_at?: string;
};

export type Scripture = {
  id: string;
  request_id: string;
  /** The verse text. */
  content: string;
  reference?: string | null;
  source?: string;
  position?: number;
  created_at?: string;
};

export type Row = Category | PrayerRequest | PrayerLog | Scripture;

/** A row as sent on create/update; deletes carry only the id. */
export type RowPatch = Partial<Category & PrayerRequest & PrayerLog & Scripture> & {
  id: string;
};

/** Index into `groups`: 0 categories, 1 requests, 2 logs, 3 scriptures. */
export type GroupIndex = 0 | 1 | 2 | 3;
export type OperationKind = "create" | "update" | "delete";

export type PendingOperation = {
  index: number;
  row: RowPatch;
  kind: OperationKind;
};

export type Testimony = { note: string; at: string };

export type PrayerQueuePreferences = {
  pinned?: string[];
  /** Requests skipped on `skippedOn`; the list resets each day. */
  skipped?: string[];
  skippedOn?: string;
};

/** Everything stored on the device for one person (or the guest). */
export type Book = {
  categories: Category[];
  requests: PrayerRequest[];
  logs: PrayerLog[];
  scriptures: Scripture[];
  /** Changes waiting to be sent to the server, oldest first. */
  pending: PendingOperation[];
  testimonies?: Record<string, Testimony>;
  prayerQueue?: PrayerQueuePreferences;
  /** Local category id -> id the server assigned. */
  categoryIds?: Record<string, string>;
  /** Guest row id -> id of the copy imported into this account. */
  imported?: Record<string, string>;
};
