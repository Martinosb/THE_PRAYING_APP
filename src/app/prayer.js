import React from "react";
import { View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { usePrayer } from "../context";
import { apply, day, recordPrayer } from "../book";
import { Frame, useAction } from "../frame";
import { T, Button, useUI } from "../ui";
import { formatPrayerDate } from "../prayer-stats";
export default function Prayer() {
  const { c, s } = useUI();
  const { id } = useLocalSearchParams(),
    { book, edit, sync } = usePrayer(),
    { act, error, busy } = useAction();
  const r = book?.requests.find((item) => item.id === id);
  if (!r)
    return (
      <Frame back>
        <T>{book ? "Request unavailable." : "Opening prayer…"}</T>
      </Frame>
    );
  const logs = book.logs
    .filter((l) => l.request_id === id)
    .sort(
      (a, b) =>
        b.prayed_on.localeCompare(a.prayed_on) ||
        b.created_at.localeCompare(a.created_at),
    );
  const prayed = logs.some((l) => l.prayed_on === day());
  const pinned = book.prayerQueue?.pinned?.includes(id);
  const scriptures = (book.scriptures ?? [])
    .filter((item) => item.request_id === id)
    .sort(
      (a, b) =>
        a.position - b.position || a.created_at.localeCompare(b.created_at),
    );
  function mark() {
    return act(async () => {
      const now = new Date();
      await edit((old) => recordPrayer(old, id, now, randomUUID));
      sync();
    });
  }
  function togglePin() {
    return act(() =>
      edit((old) => {
        const preferences = old.prayerQueue;
        const pins = preferences?.pinned || [];
        return {
          ...old,
          prayerQueue: {
            ...preferences,
            pinned: pins.includes(id)
              ? pins.filter((pin) => pin !== id)
              : [...pins, id],
          },
        };
      }),
    );
  }
  function status(value) {
    return act(async () => {
      await edit((old) => {
        if (!old.requests.some((item) => item.id === id))
          throw Error("This request is unavailable.");
        return apply(old, 1, {
          id,
          status: value,
          answered_at: value === "answered" ? new Date().toISOString() : null,
        });
      });
      sync();
    });
  }
  return (
    <Frame back>
      <T style={s.kicker}>
        {book.categories
          .find((c) => c.id === r.category_id)
          ?.name.toUpperCase()}{" "}
        · {r.status.toUpperCase()}
      </T>
      <T style={s.title}>{r.title}</T>
      {!!r.details && <T>{r.details}</T>}
      <View style={s.wrap}>
        <Button
          quiet
          onPress={() => router.push({ pathname: "/new", params: { id } })}
        >
          Edit request
        </Button>
        <Button
          quiet
          onPress={() => router.push({ pathname: "/session", params: { id } })}
        >
          Log a session
        </Button>
      </View>
      {r.answered_at && (
        <T>Answered {new Date(r.answered_at).toLocaleDateString()}</T>
      )}
      {r.status === "active" &&
        (prayed ? (
          <View
            style={{
              alignSelf: "flex-start",
              borderRadius: 16,
              backgroundColor: c.selection,
              paddingHorizontal: 14,
              paddingVertical: 6,
            }}
          >
            <T style={{ color: c.text }}>✓ Prayed today</T>
          </View>
        ) : (
          <Button disabled={busy} onPress={mark}>
            Mark prayed today
          </Button>
        ))}
      <Button
        quiet
        disabled={busy}
        onPress={() => status(r.status === "active" ? "answered" : "active")}
      >
        {r.status === "active"
          ? "Mark as answered"
          : "Return to active prayers"}
      </Button>
      {r.status === "active" && (
        <Button quiet disabled={busy} onPress={togglePin}>
          {pinned ? "Unpin from Today" : "Pin to Today"}
        </Button>
      )}
      {r.status === "active" && (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          style={{ alignSelf: "flex-start", paddingVertical: 12 }}
          onPress={() => status("archived")}
        >
          <T>Archive request</T>
        </Pressable>
      )}
      {error}
      <View style={s.rule} />
      <T style={s.heading}>Scriptures and quotes</T>
      {scriptures.map((item) => (
        <View key={item.id} style={{ gap: 3 }}>
          <T>{item.content}</T>
          {!!item.reference && (
            <T style={{ fontWeight: "600" }}>{item.reference}</T>
          )}
        </View>
      ))}
      <Button
        quiet
        onPress={() => router.push({ pathname: "/scripture", params: { id } })}
      >
        Add scripture or quote
      </Button>
      <View style={s.rule} />
      <T style={s.heading}>Prayer history</T>
      {logs.length ? (
        logs.map((l) => (
          <View key={l.id} style={{ gap: 3 }}>
            <T>
              {formatPrayerDate(l.prayed_on)}
              {l.prayed_at ? " · " + l.prayed_at.slice(0, 5) : ""}
              {l.duration_minutes ? ` · ${l.duration_minutes} min` : ""}
            </T>
            {!!l.note && <T>{l.note}</T>}
          </View>
        ))
      ) : (
        <T>Your first prayer date will appear here.</T>
      )}
    </Frame>
  );
}
