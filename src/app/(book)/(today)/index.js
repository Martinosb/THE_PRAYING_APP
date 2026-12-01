import React, { useEffect, useState } from "react";
import { AppState, View, Pressable } from "react-native";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { Frame, useAction } from "../../../frame";
import { usePrayer } from "../../../context";
import { T, serif, Button, useUI } from "../../../ui";
import { day, recordPrayer } from "../../../book";
import { prayerQueueReason, selectPrayerQueue } from "../../../prayer-queue";

function openPrayer(id) {
  router.push({ pathname: "/(book)/(today)/prayer", params: { id } });
}

export default function Today() {
  const [celebration, setCelebration] = useState(0);
  const { c, s } = useUI();
  const { book, edit, sync, status } = usePrayer();
  const { act, busy, error } = useAction();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    function refreshDate() {
      const date = new Date();
      setNow((previous) => (day(previous) === day(date) ? previous : date));
    }
    const timer = setInterval(refreshDate, 30000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshDate();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  const today = day(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setDate(now.getDate() - 6 + i);
    return date;
  });
  const queue = book && selectPrayerQueue(book, today);
  const [current, ...upcoming] = queue?.suggestions || [];
  const focus = current?.request;
  const category = book?.categories.find(
    (item) => item.id === focus?.category_id,
  );
  const dates = new Set(book?.logs.map((l) => l.prayed_on));

  const daysPrayed = days.filter((date) => dates.has(day(date))).length;

  function markPrayed() {
    return act(async () => {
      const prayedAt = new Date();
      let recorded = false;
      await edit((old) => {
        const next = recordPrayer(old, focus.id, prayedAt, randomUUID);
        recorded = next !== old;
        return next;
      });
      if (recorded) setCelebration((previous) => previous + 1);
      sync();
    });
  }

  function skipToday() {
    return act(() =>
      edit((old) => {
        const preferences = old.prayerQueue;
        const skipped =
          preferences?.skippedOn === today ? preferences.skipped || [] : [];
        return {
          ...old,
          prayerQueue: {
            ...preferences,
            skippedOn: today,
            skipped: [...new Set([...skipped, focus.id])],
          },
        };
      }),
    );
  }

  function showSkipped() {
    return act(() =>
      edit((old) => ({
        ...old,
        prayerQueue: { ...old.prayerQueue, skipped: [] },
      })),
    );
  }

  return (
    <Frame
      tab="Today"
      celebration={celebration}
      bottomAction={
        book ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New request"
            onPress={() => router.push("/new")}
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c.accent,
              opacity: pressed ? 0.84 : 1,
            })}
          >
            <T
              allowFontScaling={false}
              style={{ color: c.onAccent, fontSize: 29, lineHeight: 34 }}
            >
              +
            </T>
          </Pressable>
        ) : null
      }
    >
      <View style={{ gap: 4 }}>
        <T style={s.kicker}>
          {now
            .toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })
            .toUpperCase()}
        </T>
        <T accessibilityRole="header" style={s.title}>
          Today’s prayers
        </T>
        {queue && (queue.queuedCount > 0 || queue.hasSkipped) && (
          <T accessibilityLiveRegion="polite">
            {queue.prayedCount > 0
              ? `You’ve prayed for ${queue.prayedCount} ${queue.prayedCount === 1 ? "request" : "requests"} today · ${queue.queuedCount} in your queue`
              : `${queue.queuedCount} ${queue.queuedCount === 1 ? "request" : "requests"} in your queue`}
          </T>
        )}
      </View>
      {!book && <T>{status || "Opening your prayer book…"}</T>}
      {book && (
        <View style={s.card}>
          {focus && (
            <T style={[s.kicker, { color: c.featuredAccent }]}>
              {(category?.name || "Prayer").toUpperCase()}
            </T>
          )}
          <T
            style={{
              fontFamily: serif,
              fontSize: 33,
              lineHeight: 40,
              color: c.onFeatured,
            }}
          >
            {focus?.title ||
              (queue.hasSkipped
                ? "All remaining prayers skipped"
                : queue.activeCount > 0
                  ? `You prayed for ${queue.activeCount === 1 ? "your active request" : `all ${queue.activeCount} active requests`} today.`
                  : "What’s on your heart?")}
          </T>
          {focus ? (
            <>
              <T style={{ color: c.featuredAccent }}>
                {prayerQueueReason(current)}
              </T>
              {!!focus.details && (
                <T numberOfLines={3} style={{ color: c.featuredMuted }}>
                  {focus.details}
                </T>
              )}
              <Button disabled={busy} onPress={markPrayed} featured>
                Mark as prayed
              </Button>
              <View style={s.wrap}>
                <Button quiet onPress={() => openPrayer(focus.id)}>
                  Open prayer
                </Button>
                <Button quiet disabled={busy} onPress={skipToday}>
                  Skip for today
                </Button>
              </View>
            </>
          ) : queue.hasSkipped ? (
            <Button disabled={busy} onPress={showSkipped} featured>
              Show skipped prayers
            </Button>
          ) : (
            <Button onPress={() => router.push("/new")} featured>
              {book.requests.length
                ? "Add a request"
                : "Add your first request"}
            </Button>
          )}
        </View>
      )}
      {error}
      {upcoming.length > 0 && (
        <View style={{ gap: 8 }}>
          <T accessibilityRole="header" style={s.heading}>
            Up next
          </T>
          {upcoming.map((entry) => (
            <Pressable
              key={entry.request.id}
              accessibilityRole="button"
              onPress={() => openPrayer(entry.request.id)}
              style={({ pressed }) => ({
                backgroundColor: pressed ? c.selection : c.surface,
                borderColor: c.divider,
                borderWidth: 1,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 10,
              })}
            >
              <T numberOfLines={2} style={{ color: c.text, fontWeight: "600" }}>
                {entry.request.title}
              </T>
              <T style={{ fontSize: 14 }}>{prayerQueueReason(entry)}</T>
            </Pressable>
          ))}
        </View>
      )}
      {book && (book.requests.length > 0 || dates.size > 0) && (
        <View style={{ gap: 12 }}>
          <T accessibilityRole="header" style={s.heading}>Your rhythm</T>
          <T>
            {daysPrayed
              ? `You prayed on ${daysPrayed} of the last 7 days.`
              : "Your last 7 days"}
          </T>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {days.map((date) => {
              const key = day(date),
                yes = dates.has(key);
              return (
                <View
                  key={key}
                  accessible
                  accessibilityLabel={
                    date.toDateString() +
                    (yes ? ", prayed" : ", no prayer logged")
                  }
                  style={{ alignItems: "center", gap: 6, flex: 1 }}
                >
                  <T style={{ fontSize: 13 }}>
                    {date.toLocaleDateString(undefined, { weekday: "narrow" })}
                  </T>
                  <View
                    style={{
                      width: 28,
                      minHeight: 28,
                      borderRadius: 14,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: yes ? c.accent : "transparent",
                      borderColor: key === today ? c.accent : "transparent",
                      borderWidth: 1,
                    }}
                  >
                    <T
                      style={{ color: yes ? c.onAccent : c.muted, fontSize: 13 }}
                    >
                      {yes ? "✓" : date.getDate()}
                    </T>
                  </View>
                </View>
              );
            })}
          </View>
          <Button quiet onPress={() => router.push("/progress")}>
            View progress
          </Button>
        </View>
      )}
    </Frame>
  );
}
