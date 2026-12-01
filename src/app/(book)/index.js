import React, { useEffect, useState } from "react";
import { AppState, View, Image, Pressable } from "react-native";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { Frame, useAction } from "../../frame";
import { usePrayer } from "../../context";
import { T, serif, Button, useUI } from "../../ui";
import icon from "../../../assets/icon.png";
import { day, recordPrayer } from "../../book";
import { prayerQueueReason, selectPrayerQueue } from "../../prayer-queue";

function openPrayer(id) {
  router.push({ pathname: "/prayer", params: { id } });
}

export default function Today() {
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

  function markPrayed() {
    return act(async () => {
      const prayedAt = new Date();
      await edit((old) => recordPrayer(old, focus.id, prayedAt, randomUUID));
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
    <Frame tab="Today">
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <T style={[s.heading, { fontSize: 23 }]}>The Praying App</T>
        <T style={s.kicker}>PRAYER BOOK</T>
      </View>
      <View style={s.rule} />
      <View>
        <T style={s.kicker}>
          {now
            .toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })
            .toUpperCase()}
        </T>
        <T style={s.title}>Today’s prayers</T>
      </View>
      {!book && <T>{status || "Opening your prayer book…"}</T>}
      {book && (
        <View style={s.card}>
          <View style={[s.row, { justifyContent: "space-between" }]}>
            <T style={[s.kicker, { color: c.featuredAccent, flexShrink: 1 }]}>
              {focus
                ? (category?.name || "Prayer").toUpperCase()
                : "PRAYER QUEUE"}
            </T>
            <Image
              source={icon}
              style={{ width: 54, height: 54, borderRadius: 12 }}
            />
          </View>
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
                : queue.hasActive
                  ? "You’ve prayed for every active request today"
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
                Prayed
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
                padding: 14,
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
      <View style={{ gap: 12 }}>
        <T style={s.heading}>Your rhythm</T>
        <T>
          {dates.size
            ? "Days you prayed this past week"
            : "Days you pray will appear here."}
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
                    height: 28,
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
    </Frame>
  );
}
