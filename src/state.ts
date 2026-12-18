import type { Book } from "./types";
import { useState, useEffect, useCallback } from "react";
import storage from "./storage";
import { empty } from "./book";

// Saved under this key since before accounts were removed, so the prayers
// people already have on their phone keep loading.
const key = "book.v1.guest";

// One change at a time, so two quick edits never overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function run<T>(work: () => Promise<T>): Promise<T> {
  const job = queue.then(work);
  queue = job.then(
    () => {},
    () => {},
  );
  return job;
}

async function read(): Promise<Book> {
  const saved = JSON.parse(await storage.getItem(key));
  if (!saved) return empty();
  // Drop leftovers from when prayers were synced to a server.
  const { pending, categoryIds, imported, ...book } = saved;
  return book;
}

/** The prayer book on this device. `book` is null until it has loaded. */
export function useBook() {
  const [book, setBook] = useState<Book | null>(null);

  const edit = useCallback(
    (fn: (book: Book) => Book) =>
      run(async () => {
        const next = fn(await read());
        await storage.setItem(key, JSON.stringify(next));
        setBook(next);
      }),
    [],
  );

  useEffect(() => {
    let alive = true;
    run(read)
      .then((loaded) => {
        if (alive) setBook(loaded);
      })
      .catch(() => {
        if (alive) setBook(empty());
      });
    return () => {
      alive = false;
    };
  }, []);

  return { book, edit };
}
