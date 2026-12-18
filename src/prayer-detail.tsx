import React, { useMemo, useState } from "react";
import { ScrollView, Share, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "./context";
import { usePrayerActions } from "./actions";
import { day } from "./book";
import { categoryColor } from "./categories";
import { confirmAction } from "./confirm";
import {
  clockLabel,
  daysBetween,
  plural,
  relativeDay,
  shortDate,
} from "./format";
import { localDate } from "./prayer-stats";
import { useToday } from "./habits/use-insights";
import { PrayerConfetti } from "./prayer-confetti";
import { radius, space } from "./design/tokens";
import { useAppTheme } from "./theme";
import { Screen } from "./components/Screen";
import { Text } from "./components/Text";
import { Button } from "./components/Button";
import { Icon } from "./components/Icon";
import { IconButton } from "./components/IconButton";
import { HeaderButton } from "./components/HeaderButton";
import { SectionHeader } from "./components/SectionHeader";
import { StatusBadge } from "./components/RequestRow";
import { Menu, type MenuItem } from "./components/Menu";
import { EmptyState } from "./components/EmptyState";
import { useShareCard } from "./components/ShareCard";
import { useAI } from "./ai/use-ai";

export default function PrayerDetail() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams();
  const { book } = usePrayer();
  const actions = usePrayerActions();
  const today = useToday();
  const [menu, setMenu] = useState(false);
  const [burst, setBurst] = useState(0);
  const card = useShareCard();
  const ai = useAI();
  const request = book?.requests.find((item) => item.id === id);

  const logs = useMemo(
    () =>
      (book?.logs ?? [])
        .filter((log) => log.request_id === id)
        .sort(
          (a, b) =>
            b.prayed_on.localeCompare(a.prayed_on) ||
            b.created_at.localeCompare(a.created_at),
        ),
    [book, id],
  );
  const scriptures = useMemo(
    () =>
      (book?.scriptures ?? [])
        .filter((item) => item.request_id === id)
        .sort(
          (a, b) =>
            a.position - b.position || a.created_at.localeCompare(b.created_at),
        ),
    [book, id],
  );

  if (!request)
    return (
      <Screen back title="">
        {book ? (
          <EmptyState
            icon="book"
            title="This request is no longer here"
            body="It may have been deleted on another device."
          />
        ) : null}
      </Screen>
    );

  const active = request.status === "active";
  const prayedToday = logs.some((log) => log.prayed_on === today);
  // Only a one-tap prayer can be undone; notes and timed prayers stay.
  const quickToday = logs.some(
    (log) => log.prayed_on === today && !log.note && !log.duration_minutes,
  );
  const pinned = !!book.prayerQueue?.pinned?.includes(request.id);
  const category = book.categories.find(
    (item) => item.id === request.category_id,
  );
  const color = category ? categoryColor(category.color) : colors.outline;
  const minutes = logs.reduce(
    (sum, log) => sum + (log.duration_minutes > 0 ? log.duration_minutes : 0),
    0,
  );
  const added = request.created_at?.slice(0, 10);
  const carried = added
    ? Math.max(
        1,
        daysBetween(added, request.answered_at?.slice(0, 10) ?? today) + 1,
      )
    : null;
  const testimony = book.testimonies?.[request.id];

  async function markPrayed() {
    const recorded = await actions.markPrayed(request);
    if (recorded) setBurst((value) => value + 1);
  }

  async function remove() {
    const ok = await confirmAction({
      title: "Delete this request?",
      message: `“${request.title}” and its ${plural(logs.length, "logged prayer")} will be removed from every device. This can’t be undone.`,
      confirm: "Delete",
      destructive: true,
    });
    if (!ok) return;
    if (router.canGoBack()) router.back();
    await actions.remove(request);
  }

  const menuItems: MenuItem[] = [
    {
      label: "Edit request",
      icon: "edit",
      onPress: () =>
        router.push({ pathname: "/new", params: { id: request.id } }),
    },
    ...(active
      ? ([
          {
            label: "Help me pray",
            icon: "sparkle",
            onPress: () =>
              router.push({
                pathname: "/help-pray",
                params: { id: request.id },
              }),
          },
          {
            label: pinned ? "Unpin from Today" : "Pin to Today",
            icon: "pin",
            onPress: () => actions.togglePin(request, pinned),
          },
          {
            label: "Mark as answered",
            icon: "answered",
            onPress: () =>
              router.push({
                pathname: "/answered",
                params: { id: request.id },
              }),
          },
          {
            label: "Archive",
            icon: "archive",
            onPress: () => actions.setStatus(request, "archived"),
          },
        ] satisfies MenuItem[])
      : ([
          {
            label: "Return to active prayers",
            icon: "restore",
            onPress: () => actions.setStatus(request, "active"),
          },
        ] satisfies MenuItem[])),
    {
      label: "Delete request",
      icon: "delete",
      destructive: true,
      onPress: remove,
    },
  ];

  return (
    <Screen
      back
      title={request.title}
      largeTitle={false}
      titleHandoff={90}
      headerRight={
        <HeaderButton
          icon="more"
          label="Request actions"
          onPress={() => setMenu(true)}
          accessibilityState={{ expanded: menu }}
          testID="detail-more"
        />
      }
      footer={
        active ? (
          <View
            style={{
              flexDirection: "row",
              gap: space.sm,
              paddingHorizontal: 20,
              paddingTop: space.md,
              paddingBottom: space.md,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
              backgroundColor: colors.canvas,
            }}
          >
            <Button
              icon="pray"
              onPress={() =>
                router.push({ pathname: "/pray", params: { id: request.id } })
              }
              style={{ flex: 1 }}
            >
              Pray now
            </Button>
            {prayedToday ? (
              <Button
                variant="secondary"
                icon="check"
                label={
                  quickToday ? "Prayed today. Tap to undo." : "Prayed today"
                }
                disabled={!quickToday}
                onPress={() => actions.undoPrayed(request, today)}
                testID="detail-prayed-today"
              >
                Prayed
              </Button>
            ) : (
              <Button
                variant="secondary"
                icon="check"
                haptic={null}
                onPress={markPrayed}
                testID="detail-mark-prayed"
              >
                Mark prayed
              </Button>
            )}
          </View>
        ) : undefined
      }
      overlay={
        <>
          {card.element}
          {burst > 0 && <PrayerConfetti key={burst} />}
        </>
      }
    >
      <Animated.View entering={FadeIn.duration(260)} style={{ gap: space.md }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.sm,
            flexWrap: "wrap",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: space.md,
              paddingVertical: 5,
              borderRadius: radius.pill,
              backgroundColor: colors.selection,
            }}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: color,
              }}
            />
            <Text variant="captionStrong" color="muted">
              {category?.name ?? "Uncategorized"}
            </Text>
          </View>
          {!active && <StatusBadge status={request.status} />}
          {active && pinned && (
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Icon name="pin" size={13} color="gold" filled />
              <Text variant="captionStrong" color="gold">
                Pinned
              </Text>
            </View>
          )}
        </View>
        <Text variant="display" selectable accessibilityRole="header">
          {request.title}
        </Text>
        {!!request.details && (
          <Text variant="bodyLarge" color="muted" selectable>
            {request.details}
          </Text>
        )}
        <View
          style={{ flexDirection: "row", gap: space.sm, marginTop: space.xs }}
        >
          <Stat
            value={logs.length}
            label={logs.length === 1 ? "time prayed" : "times prayed"}
          />
          <Stat
            value={minutes || "—"}
            label={minutes === 1 ? "minute in prayer" : "minutes in prayer"}
          />
          <Stat
            value={carried ?? "—"}
            label={
              request.status === "answered"
                ? "days until answered"
                : "days carried"
            }
          />
        </View>
        {active && ai.status !== "unavailable" && (
          <Button
            variant="tertiary"
            size="sm"
            icon="sparkle"
            style={{ alignSelf: "flex-start" }}
            onPress={() =>
              router.push({
                pathname: "/help-pray",
                params: { id: request.id },
              })
            }
            testID="detail-help-pray"
          >
            Help me pray
          </Button>
        )}
      </Animated.View>

      {request.status === "answered" && (
        <TestimonyCard
          request={request}
          testimony={testimony}
          logs={logs.length}
          carried={carried}
          today={today}
          onEdit={() =>
            router.push({ pathname: "/answered", params: { id: request.id } })
          }
          onShare={card.share}
        />
      )}

      {active && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.md,
            padding: space.lg,
            borderRadius: radius.lg,
            borderCurve: "continuous",
            backgroundColor: colors.goldSoft,
          }}
        >
          <Icon name="answered" size={22} color="gold" />
          <Text variant="callout" style={{ flex: 1 }}>
            Has God answered this prayer?
          </Text>
          <Button
            variant="tertiary"
            size="sm"
            onPress={() =>
              router.push({ pathname: "/answered", params: { id: request.id } })
            }
            testID="detail-answered"
          >
            Mark answered
          </Button>
        </View>
      )}

      <View style={{ gap: space.md }}>
        <SectionHeader
          title="Scripture & quotes"
          action="Add"
          actionIcon="add"
          actionLabel="Add scripture or quote"
          onAction={() =>
            router.push({ pathname: "/scripture", params: { id: request.id } })
          }
        />
        {scriptures.length ? (
          <ScripturePager items={scriptures} />
        ) : (
          <Text variant="callout" color="muted">
            Hold on to a promise while you pray. Add a verse or a quote that
            speaks to this request.
          </Text>
        )}
      </View>

      <View style={{ gap: space.md }}>
        <SectionHeader
          title="Prayer history"
          action="Add note"
          actionIcon="note"
          actionLabel="Log a prayer with a note"
          onAction={() =>
            router.push({ pathname: "/session", params: { id: request.id } })
          }
        />
        {logs.length ? (
          <Timeline logs={logs} today={today} />
        ) : (
          <Text variant="callout" color="muted">
            Nothing logged yet. When you pray, it’s remembered here.
          </Text>
        )}
      </View>

      <Menu visible={menu} onClose={() => setMenu(false)} items={menuItems} />
    </Screen>
  );
}

function Stat({ value, label }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: space.md,
        borderRadius: radius.md,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.divider,
        gap: 2,
      }}
    >
      <Text variant="headline" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text variant="caption" color="muted" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function TestimonyCard({
  request,
  testimony,
  logs,
  carried,
  today,
  onEdit,
  onShare,
}) {
  const { colors } = useAppTheme();
  const answeredOn = request.answered_at?.slice(0, 10) ?? day();
  const summary = `Prayed ${plural(logs, "time")}${carried ? ` over ${plural(carried, "day")}` : ""}`;
  return (
    <View
      style={{
        padding: space.xl,
        gap: space.md,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: colors.goldSoft,
        borderWidth: 1,
        borderColor: colors.goldBright,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
      >
        <Icon name="answered" size={18} color="gold" />
        <Text variant="overline" color="gold" style={{ flex: 1 }}>
          Answered {shortDate(answeredOn, today)}
        </Text>
        <IconButton
          icon="share"
          label="Share this testimony"
          size={36}
          color="gold"
          onPress={() =>
            onShare({
              overline: `Answered ${shortDate(answeredOn, today)}`,
              title: request.title,
              body: testimony?.note || undefined,
              footnote: summary,
              text: `God answered my prayer: “${request.title}”.${testimony?.note ? `\n\n${testimony.note}` : ""}\n\n${summary}.`,
            })
          }
        />
      </View>
      {testimony?.note ? (
        <Text variant="scripture" selectable>
          {testimony.note}
        </Text>
      ) : (
        <Text variant="callout" color="muted">
          How was it answered? Write it down so you can remember God’s
          faithfulness.
        </Text>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text variant="captionStrong" color="muted">
          {summary}
        </Text>
        <Button variant="tertiary" size="sm" onPress={onEdit}>
          {testimony?.note ? "Edit" : "Add testimony"}
        </Button>
      </View>
    </View>
  );
}

function ScripturePager({ items }) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(560, width - 40) - (items.length > 1 ? 36 : 0);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={cardWidth + space.md}
      decelerationRate="fast"
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: space.md }}
    >
      {items.map((item) => (
        <View
          key={item.id}
          style={{
            width: cardWidth,
            padding: space.xl,
            gap: space.sm,
            borderRadius: radius.lg,
            borderCurve: "continuous",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.divider,
            borderLeftWidth: 3,
            borderLeftColor: colors.goldBright,
          }}
        >
          <Text variant="scripture" selectable>
            {item.content}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text variant="captionStrong" color="muted">
              {item.reference || " "}
            </Text>
            <IconButton
              icon="share"
              label="Share"
              size={34}
              color="muted"
              onPress={() =>
                Share.share({
                  message: item.reference
                    ? `“${item.content}” — ${item.reference}`
                    : item.content,
                }).catch(() => {})
              }
            />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

function Timeline({ logs, today }) {
  const { colors } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? logs : logs.slice(0, 6);
  const months = [];
  for (const log of shown) {
    const key = log.prayed_on.slice(0, 7);
    let month = months.at(-1);
    if (!month || month.key !== key) {
      month = {
        key,
        label: localDate(`${key}-01`).toLocaleDateString(undefined, {
          month: "long",
          year: "numeric",
        }),
        logs: [],
      };
      months.push(month);
    }
    month.logs.push(log);
  }
  return (
    <View style={{ gap: space.lg }}>
      {months.map((month) => (
        <View key={month.key} style={{ gap: space.sm }}>
          <Text variant="overline" color="subtle">
            {month.label}
          </Text>
          <View>
            {month.logs.map((log, index) => {
              const rich = !!log.note || log.duration_minutes > 0;
              const last = index === month.logs.length - 1;
              const details = [
                log.prayed_at && clockLabel(log.prayed_at.slice(0, 5)),
                log.duration_minutes > 0 && `${log.duration_minutes} min`,
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <View
                  key={log.id}
                  style={{ flexDirection: "row", gap: space.md }}
                >
                  <View style={{ width: 16, alignItems: "center" }}>
                    <View
                      style={{
                        width: rich ? 12 : 8,
                        height: rich ? 12 : 8,
                        borderRadius: 6,
                        marginTop: rich ? 5 : 7,
                        backgroundColor: rich
                          ? colors.goldBright
                          : colors.strongOutline,
                      }}
                    />
                    {!last && (
                      <View
                        style={{
                          flex: 1,
                          width: 1.5,
                          backgroundColor: colors.divider,
                          marginTop: 4,
                        }}
                      />
                    )}
                  </View>
                  <View
                    style={{
                      flex: 1,
                      paddingBottom: last ? 0 : space.lg,
                      gap: 4,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "baseline",
                        gap: space.sm,
                        flexWrap: "wrap",
                      }}
                    >
                      <Text variant="bodyStrong">
                        {relativeDay(log.prayed_on, today)}
                      </Text>
                      {!!details && (
                        <Text variant="caption" color="subtle">
                          {details}
                        </Text>
                      )}
                    </View>
                    {!!log.note && (
                      <View
                        style={{
                          padding: space.md,
                          borderRadius: radius.md,
                          backgroundColor: colors.surface,
                          borderWidth: 1,
                          borderColor: colors.divider,
                        }}
                      >
                        <Text variant="callout" selectable>
                          {log.note}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
      {logs.length > 6 && (
        <Button
          variant="tertiary"
          size="sm"
          iconRight={expanded ? undefined : "chevronDown"}
          onPress={() => setExpanded((value) => !value)}
        >
          {expanded ? "Show less" : `Show all ${logs.length}`}
        </Button>
      )}
    </View>
  );
}
