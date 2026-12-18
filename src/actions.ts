import { useCallback, useMemo } from "react";
import { randomUUID } from "expo-crypto";
import {
  apply,
  day,
  deleteRequest,
  recordPrayer,
  unrecordPrayer,
} from "./book";
import { usePrayer } from "./context";
import { useToast } from "./components/Toast";
import { haptic } from "./motion/haptics";

/**
 * Every change to a request goes through here so each one feels the same:
 * a haptic, a short confirmation and, where it can be reversed, Undo.
 */
export function usePrayerActions() {
  const { edit, sync } = usePrayer();
  const toast = useToast();

  const run = useCallback(
    async (change) => {
      try {
        await edit(change);
        sync();
        return true;
      } catch (error) {
        toast.show({ message: error.message || String(error), tone: "error" });
        return false;
      }
    },
    [edit, sync, toast],
  );

  return useMemo(() => {
    /** Record today's prayer. Resolves true when a new prayer was logged. */
    async function markPrayed(request, { quiet = false } = {}) {
      const now = new Date();
      let recorded = false;
      const ok = await run((old) => {
        const next = recordPrayer(old, request.id, now, randomUUID);
        recorded = next !== old;
        return next;
      });
      if (!ok || !recorded) return false;
      haptic.success();
      if (!quiet)
        toast.show({
          message: `Prayed for “${request.title}”`,
          icon: "check",
          action: {
            label: "Undo",
            onPress: () => undoPrayed(request, day(now)),
          },
        });
      return true;
    }

    async function undoPrayed(request, date) {
      await run((old) => unrecordPrayer(old, request.id, date));
    }

    async function skip(request, today) {
      const ok = await run((old) => {
        const preferences = old.prayerQueue;
        const skipped =
          preferences?.skippedOn === today ? preferences.skipped || [] : [];
        return {
          ...old,
          prayerQueue: {
            ...preferences,
            skippedOn: today,
            skipped: [...new Set([...skipped, request.id])],
          },
        };
      });
      if (!ok) return;
      toast.show({
        message: "Skipped for today",
        icon: "skip",
        action: {
          label: "Undo",
          onPress: () =>
            run((old) => ({
              ...old,
              prayerQueue: {
                ...old.prayerQueue,
                skipped: (old.prayerQueue?.skipped || []).filter(
                  (id) => id !== request.id,
                ),
              },
            })),
        },
      });
    }

    async function showSkipped() {
      await run((old) => ({
        ...old,
        prayerQueue: { ...old.prayerQueue, skipped: [] },
      }));
    }

    async function togglePin(request, pinned) {
      const ok = await run((old) => {
        const pins = old.prayerQueue?.pinned || [];
        return {
          ...old,
          prayerQueue: {
            ...old.prayerQueue,
            pinned: pinned
              ? pins.filter((pin) => pin !== request.id)
              : [...new Set([...pins, request.id])],
          },
        };
      });
      if (ok)
        toast.show({
          message: pinned
            ? "Unpinned from Today"
            : "Pinned to the top of Today",
          icon: "pin",
        });
    }

    async function setStatus(request, status, { announce = true } = {}) {
      const previous = {
        status: request.status,
        answered_at: request.answered_at ?? null,
      };
      const ok = await run((old) => {
        if (!old.requests.some((item) => item.id === request.id))
          throw Error("This request is unavailable.");
        return apply(old, 1, {
          id: request.id,
          status,
          answered_at: status === "answered" ? new Date().toISOString() : null,
        });
      });
      if (!ok || !announce) return ok;
      const messages = {
        archived: "Archived",
        active: "Back in your active prayers",
        answered: "Marked as answered",
      };
      toast.show({
        message: messages[status],
        icon:
          status === "archived"
            ? "archive"
            : status === "answered"
              ? "answered"
              : "restore",
        action: {
          label: "Undo",
          onPress: () =>
            run((old) => apply(old, 1, { id: request.id, ...previous })),
        },
      });
      return ok;
    }

    async function remove(request) {
      const ok = await run((old) => deleteRequest(old, request.id));
      if (ok) toast.show({ message: "Request deleted", icon: "delete" });
      return ok;
    }

    async function saveTestimony(request, note) {
      return run((old) => ({
        ...old,
        testimonies: {
          ...old.testimonies,
          [request.id]: { note: note.trim(), at: new Date().toISOString() },
        },
      }));
    }

    return {
      markPrayed,
      undoPrayed,
      skip,
      showSkipped,
      togglePin,
      setStatus,
      remove,
      saveTestimony,
    };
  }, [run, toast]);
}
