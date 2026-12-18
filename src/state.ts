import type { Book } from "./types";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useLayoutEffect,
} from "react";
import { AppState } from "react-native";
import { client } from "./account";
import storage from "./storage";
import { empty, synchronize, apply, groups, remapOperation } from "./book";
let queue: Promise<unknown> = Promise.resolve();
function run<T>(work: () => Promise<T>): Promise<T> {
  const job = queue.then(work);
  queue = job.then(
    () => {},
    () => {},
  );
  return job;
}
export function useBook(owner: string) {
  const key = "book.v1." + owner;
  const [view, setView] = useState<{ key: string; book: Book } | null>(null),
    [status, setStatus] = useState("");
  const syncing = useRef(new Set<string>()),
    current = useRef(key);
  useLayoutEffect(() => {
    current.current = key;
  }, [key]);
  const read = useCallback(
    async (): Promise<Book> => JSON.parse(await storage.getItem(key)) || empty(),
    [key],
  );
  const write = useCallback(
    async (book: Book) => {
      await storage.setItem(key, JSON.stringify(book));
      if (current.current === key) setView({ key, book });
    },
    [key],
  );
  const edit = useCallback(
    (fn: (book: Book) => Book) => run(async () => write(fn(await read()))),
    [read, write],
  );
  const sync = useCallback(async () => {
    if (!client || owner === "guest" || syncing.current.has(key)) return;
    syncing.current.add(key);
    setStatus("Syncing…");
    try {
      let more: boolean;
      do {
        const snapshot = await run(read);
        const remote = await synchronize(snapshot, client, owner, (from, to) =>
          run(async () => {
            const local = await read();
            await write({
              ...local,
              categoryIds: { ...local.categoryIds, [from]: to },
            });
          }),
        );
        more = await run(async () => {
          if (current.current !== key) return false;
          const local = await read();
          const tail = local.pending.slice(snapshot.pending.length);
          const categoryIds = local.categoryIds || {};
          const imported = Object.fromEntries(
            Object.entries(local.imported || {}).map(([source, id]) => [
              source,
              categoryIds[id] || id,
            ]),
          );
          let next: Book = {
            ...remote,
            imported,
            categoryIds,
            prayerQueue: local.prayerQueue,
            testimonies: local.testimonies,
          };
          for (const operation of tail) {
            const patch = remapOperation(operation, categoryIds);
            if (!patch) continue;
            if (
              patch.kind === "update" &&
              !next[groups[patch.index]].some((row) => row.id === patch.row.id)
            )
              continue;
            next = apply(next, patch.index, patch.row, patch.kind);
          }
          await write(next);
          return tail.length > 0;
        });
      } while (more);
      if (current.current === key) setStatus("Up to date");
    } catch (e) {
      if (current.current === key) setStatus("Sync pending · " + (e as Error).message);
    } finally {
      syncing.current.delete(key);
    }
  }, [owner, key, read, write]);
  useEffect(() => {
    let alive = true;
    run(async () => {
      const book = await read();
      if (alive) setView({ key, book });
    })
      .then(() => {
        if (alive) sync();
      })
      .catch((e) => setStatus(e.message));
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") sync();
    });
    const timer = setInterval(() => {
      if (AppState.currentState !== "background") sync();
    }, 60000);
    return () => {
      alive = false;
      sub.remove();
      clearInterval(timer);
    };
  }, [key, read, sync]);
  return { book: view?.key === key ? view.book : null, edit, sync, status };
}
