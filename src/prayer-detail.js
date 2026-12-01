import React, { useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { usePrayer } from "./context";
import { apply, day, recordPrayer } from "./book";
import { Frame, useAction } from "./frame";
import { T, Button, serif, useUI } from "./ui";
import { formatPrayerDate } from "./prayer-stats";
export default function PrayerDetail({ tab }) {
  const [celebration, setCelebration] = useState(0);
  const [showActions, setShowActions] = useState(false);
  const { c, s } = useUI();
  const { id } = useLocalSearchParams(),
    { book, edit, sync } = usePrayer(),
    { act, error, busy } = useAction();
  const r = book?.requests.find((item) => item.id === id);
  if (!r)
    return (
      <Frame tab={tab} back>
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
  const today = day();
  const prayed = logs.some((log) => log.prayed_on === today);
  const active = r.status === "active";
  const category = book.categories.find((item) => item.id === r.category_id);
  const requestStatus =
    r.status === "answered"
      ? r.answered_at
        ? "Answered " + formatPrayerDate(day(new Date(r.answered_at)))
        : "Answered"
      : r.status === "archived"
        ? "Archived"
        : null;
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
      let recorded = false;
      await edit((old) => {
        const next = recordPrayer(old, id, now, randomUUID);
        recorded = next !== old;
        return next;
      });
      if (recorded) setCelebration((previous) => previous + 1);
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
  const actions = [
    {
      label: "Edit request",
      onPress: () => router.push({ pathname: "/new", params: { id } }),
    },
    ...(active
      ? [
          {
            label: pinned ? "Unpin from Today" : "Pin to Today",
            onPress: togglePin,
          },
          { label: "Mark as answered", onPress: () => status("answered") },
          { label: "Archive request", onPress: () => status("archived") },
        ]
      : [{ label: "Return to active prayers", onPress: () => status("active") }]),
  ];

  return (
    <Frame
      tab={tab}
      back
      celebration={celebration}
      headerAction={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Request actions"
          accessibilityState={{ disabled: busy, expanded: showActions }}
          disabled={busy}
          onPress={() => setShowActions(true)}
          style={({ pressed }) => [
            styles.more,
            {
              backgroundColor: pressed ? c.selection : c.surface,
              borderColor: c.divider,
            },
          ]}
        >
          <T allowFontScaling={false} style={{ color: c.text, fontSize: 24 }}>
            ⋯
          </T>
        </Pressable>
      }
    >
      <View style={styles.introduction}>
        <View style={s.wrap}>
          <T style={s.kicker}>
            {category?.name?.toUpperCase() || "UNCATEGORIZED"}
          </T>
          {active && pinned && <T style={s.kicker}>· PINNED</T>}
        </View>
        <T
          selectable
          accessibilityRole="header"
          style={[s.title, styles.requestTitle]}
        >
          {r.title}
        </T>
        {!!r.details && (
          <T selectable style={styles.details}>{r.details}</T>
        )}
        {!!requestStatus && (
          <View style={[styles.status, { backgroundColor: c.selection }]}>
            <T style={{ color: c.text, fontWeight: "600" }}>{requestStatus}</T>
          </View>
        )}
      </View>

      {active &&
        (prayed ? (
          <View style={[styles.confirmation, { backgroundColor: c.selection }]}>
            <T
              accessibilityLiveRegion="polite"
              style={{ color: c.text, fontWeight: "600" }}
            >
              ✓ Prayed today
            </T>
          </View>
        ) : (
          <Button disabled={busy} onPress={mark}>
            Mark prayed today
          </Button>
        ))}
      {error}

      <DetailSection
        title="Scriptures and quotes"
        action="+ Add"
        actionLabel="Add scripture or quote"
        onPress={() => router.push({ pathname: "/scripture", params: { id } })}
      >
        {scriptures.length ? (
          scriptures.map((item) => (
            <View
              key={item.id}
              style={[
                styles.quote,
                { backgroundColor: c.surface, borderLeftColor: c.featuredAccent },
              ]}
            >
              <T selectable style={[styles.quoteText, { color: c.text }]}>
                {item.content}
              </T>
              {!!item.reference && (
                <T selectable style={styles.reference}>{item.reference}</T>
              )}
            </View>
          ))
        ) : (
          <T>No scriptures or quotes yet.</T>
        )}
      </DetailSection>

      <DetailSection
        title="Prayer history"
        action="+ Log session"
        actionLabel="Log a session"
        onPress={() => router.push({ pathname: "/session", params: { id } })}
      >
        {logs.length ? (
          <View>
            {logs.map((log, index) => {
              const metadata = [
                log.prayed_at && log.prayed_at.slice(0, 5),
                log.duration_minutes && `${log.duration_minutes} min`,
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <View
                  key={log.id}
                  style={[
                    styles.historyRow,
                    index > 0 && { borderTopWidth: 1, borderTopColor: c.divider },
                  ]}
                >
                  <View style={[s.wrap, styles.historyHeading]}>
                    <T style={{ color: c.text, fontWeight: "600" }}>
                      {log.prayed_on === today
                        ? "Today"
                        : formatPrayerDate(log.prayed_on)}
                    </T>
                    {!!metadata && <T style={styles.reference}>{metadata}</T>}
                  </View>
                  {!!log.note && <T selectable>{log.note}</T>}
                </View>
              );
            })}
          </View>
        ) : (
          <T>No prayers logged yet.</T>
        )}
      </DetailSection>

      {showActions && (
        <RequestActions actions={actions} onClose={() => setShowActions(false)} />
      )}
    </Frame>
  );
}

function DetailSection({ title, action, actionLabel, onPress, children }) {
  const { c, s } = useUI();
  return (
    <View style={[styles.section, { borderTopColor: c.divider }]}>
      <View style={styles.sectionHeader}>
        <T accessibilityRole="header" style={[s.heading, styles.sectionTitle]}>
          {title}
        </T>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onPress}
          style={({ pressed }) => [
            styles.sectionAction,
            { backgroundColor: pressed ? c.selection : "transparent" },
          ]}
        >
          <T style={{ color: c.accent, fontWeight: "600" }}>{action}</T>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

function RequestActions({ actions, onClose }) {
  const { c } = useUI();
  const [visible, setVisible] = useState(true);
  const pendingAction = useRef(null);

  function finishClose() {
    const action = pendingAction.current;
    pendingAction.current = null;
    onClose();
    action?.();
  }

  function close(action = undefined) {
    pendingAction.current = action;
    if (Platform.OS === "ios") setVisible(false);
    else finishClose();
  }

  return (
    <Modal
      transparent
      visible={visible}
      onRequestClose={() => close()}
      onDismiss={Platform.OS === "ios" ? finishClose : undefined}
      onAccessibilityEscape={() => close()}
      animationType={Platform.OS === "ios" ? "fade" : "none"}
    >
      <SafeAreaView style={styles.menuOverlay}>
        <Pressable
          accessible={false}
          onPress={() => close()}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="box-none" style={styles.menuPosition}>
          <View
            accessibilityViewIsModal
            style={[
              styles.menu,
              { backgroundColor: c.surface, borderColor: c.divider },
            ]}
          >
            <ScrollView bounces={false}>
              {actions.map(({ label, onPress }, index) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  onPress={() => close(onPress)}
                  style={({ pressed }) => [
                    styles.menuRow,
                    index > 0 && { borderTopWidth: 1, borderTopColor: c.divider },
                    { backgroundColor: pressed ? c.selection : c.surface },
                  ]}
                >
                  <T style={{ color: c.text, fontWeight: "500" }}>{label}</T>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  more: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  introduction: { gap: 10, paddingBottom: 4 },
  requestTitle: { fontSize: 38, lineHeight: 45 },
  details: { fontSize: 17, lineHeight: 26 },
  status: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  confirmation: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  section: { gap: 8, borderTopWidth: 1, paddingTop: 10 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 8,
  },
  sectionTitle: { maxWidth: "100%", fontSize: 25, lineHeight: 32 },
  sectionAction: {
    maxWidth: "100%",
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  quote: {
    borderLeftWidth: 2,
    borderRadius: 10,
    borderCurve: "continuous",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
  },
  quoteText: { fontFamily: serif, fontSize: 19, lineHeight: 28 },
  reference: { fontSize: 14, lineHeight: 21 },
  historyRow: { paddingVertical: 10, gap: 4 },
  historyHeading: { alignItems: "baseline" },
  menuOverlay: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.18)" },
  menuPosition: {
    flex: 1,
    alignSelf: "center",
    alignItems: "flex-end",
    width: "100%",
    maxWidth: 650,
    paddingHorizontal: 22,
    paddingTop: 76,
  },
  menu: {
    width: 250,
    maxWidth: "100%",
    maxHeight: "70%",
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: 1,
    overflow: "hidden",
    boxShadow: "0 8px 28px rgba(0, 0, 0, 0.12)",
  },
  menuRow: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
