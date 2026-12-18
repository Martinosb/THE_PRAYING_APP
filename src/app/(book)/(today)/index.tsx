import React, { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { sectionLayout } from "../../../motion/layout";
import { router } from "expo-router";
import { usePrayer } from "../../../context";
import { usePrefs } from "../../../prefs";
import { usePrayerActions } from "../../../actions";
import { selectPrayerQueue } from "../../../prayer-queue";
import { useInsights, useToday } from "../../../habits/use-insights";
import { verseOfDay } from "../../../habits/verses";
import { categoryColor } from "../../../categories";
import { greeting, lastPrayedLabel, longDate, plural } from "../../../format";
import { PrayerConfetti } from "../../../prayer-confetti";
import { radius, space } from "../../../design/tokens";
import { useAppTheme } from "../../../theme";
import { Screen } from "../../../components/Screen";
import { Text } from "../../../components/Text";
import { Button } from "../../../components/Button";
import { HeaderButton } from "../../../components/HeaderButton";
import { SectionHeader } from "../../../components/SectionHeader";
import { ProgressRing } from "../../../components/ProgressRing";
import { RequestRow, RowGroup } from "../../../components/RequestRow";
import { StreakChip, VerseCard, WeekStrip } from "../../../components/Habit";
import { TodayCard } from "../../../components/TodayCard";
import { TodaySkeleton } from "../../../components/Skeleton";
import { ArchMark } from "../../../components/ArchMark";
import { PressableScale } from "../../../components/PressableScale";
import { useShareCard } from "../../../components/ShareCard";
import {
  WeekReflection,
  lastWeekSummary,
  shouldReflect,
} from "../../../components/WeekReflection";
import { useSavedReflection } from "../../../ai/JourneyInsights";
import { weekStart } from "../../../habits/streak";

function openPrayer(id) {
  router.push({ pathname: "/(book)/(today)/prayer", params: { id } });
}

export function queueReason(entry, today) {
  const recency = lastPrayedLabel(entry.lastPrayed, today);
  return entry.pinned ? `Pinned · ${recency}` : recency;
}

export default function Today() {
  const { colors } = useAppTheme();
  const { book, status, session } = usePrayer();
  const syncPending = !!session && status.startsWith("Sync pending");
  const { prefs, update } = usePrefs();
  const actions = usePrayerActions();
  const today = useToday();
  const reflection = useSavedReflection(book, today, prefs.weeklyGoal);
  const insights = useInsights(book, today, prefs.weeklyGoal);
  const [celebration, setCelebration] = useState(
    (null as { id: string, request: any, origin: any } | null),
  );
  const [burst, setBurst] = useState(0);
  const card = useShareCard();
  const [confettiOrigin, setConfettiOrigin] = useState(null);

  const queue = book && selectPrayerQueue(book, today);
  const entries = queue?.suggestions ?? [];
  const current = celebration
    ? { request: celebration.request, pinned: false, lastPrayed: today }
    : entries[0];
  const upcoming = (celebration ? entries : entries.slice(1))
    .filter((entry) => entry.request.id !== celebration?.id)
    .slice(0, 4);
  const prayedCount = insights?.prayedToday.size ?? 0;
  const activeCount = queue?.activeCount ?? 0;
  const dailyTotal = Math.max(activeCount, prayedCount);
  const position = Math.min(dailyTotal, prayedCount + 1);

  async function prayed(entry, origin) {
    const request = entry.request;
    setCelebration({ id: request.id, request, origin });
    setBurst((value) => value + 1);
    const recorded = await actions.markPrayed(request);
    if (!recorded) {
      setCelebration(null);
      return;
    }
    setTimeout(
      () =>
        setCelebration((value) => (value?.id === request.id ? null : value)),
      1150,
    );
  }

  async function swipedPrayed(entry, origin) {
    update((p) => ({ hints: { ...p.hints, cardSwipe: true } }));
    setBurst((value) => value + 1);
    setCelebration(null);
    setConfettiOrigin(origin);
    await actions.markPrayed(entry.request);
  }

  const origin = celebration?.origin ?? confettiOrigin;

  const scripture = (id) => {
    const rows = (book?.scriptures ?? []).filter(
      (item) => item.request_id === id,
    );
    rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return rows[0]
      ? { text: rows[0].content, reference: rows[0].reference }
      : null;
  };
  const categoryOf = (request) => {
    const found = book?.categories.find(
      (item) => item.id === request.category_id,
    );
    return found && { ...found, color: categoryColor(found.color) };
  };

  const name = prefs.name?.trim();
  return (
    <Screen
      title={name ? `${greeting()}, ${name}` : greeting()}
      overline={longDate()}
      titleAccessory={
        insights && (
          <StreakChip
            count={insights.streak.count}
            todayDone={insights.streak.todayDone}
            onPress={() => router.navigate("/(book)/(journey)/journey")}
          />
        )
      }
      subtitle={
        queue && dailyTotal > 0 ? (
          <DailyProgress
            prayed={prayedCount}
            total={dailyTotal}
            waiting={queue.queuedCount}
          />
        ) : undefined
      }
      headerRight={
        <>
          {syncPending && (
            <HeaderButton
              icon="cloudOff"
              label="Changes waiting to sync. Opens settings."
              color="subtle"
              onPress={() => router.navigate("/settings")}
            />
          )}
          <HeaderButton
            icon="add"
            label="New request"
            onPress={() => router.push("/new")}
            testID="today-new"
          />
        </>
      }
      overlay={
        <>
          {card.element}
          {burst > 0 && (
            <PrayerConfetti
              key={burst}
              origin={origin ?? undefined}
              medallion={!celebration}
            />
          )}
        </>
      }
    >
      {book && shouldReflect(book, today, prefs.reflectionSeenWeek) && (
        <WeekReflection
          summary={lastWeekSummary(book, today)}
          goal={prefs.weeklyGoal}
          insight={reflection}
          onClose={() => update({ reflectionSeenWeek: weekStart(today) })}
        />
      )}
      {!book ? (
        status ? (
          <Text color="muted">{status}</Text>
        ) : (
          <TodaySkeleton />
        )
      ) : current ? (
        <TodayCard
          key={current.request.id}
          request={current.request}
          category={categoryOf(current.request)}
          reason={celebration ? "Prayed today" : queueReason(current, today)}
          pinned={current.pinned}
          scripture={scripture(current.request.id)}
          position={celebration ? prayedCount : position}
          total={dailyTotal}
          behind={Math.min(2, upcoming.length)}
          next={
            upcoming[0]
              ? {
                  request: upcoming[0].request,
                  category: categoryOf(upcoming[0].request),
                  reason: queueReason(upcoming[0], today),
                  pinned: upcoming[0].pinned,
                  scripture: scripture(upcoming[0].request.id),
                  position: Math.min(dailyTotal, position + 1),
                }
              : null
          }
          celebrating={!!celebration}
          showHint={!prefs.hints.cardSwipe}
          onPray={() =>
            router.push({
              pathname: "/pray",
              params: { id: current.request.id },
            })
          }
          onPrayed={(at) => prayed(current, at)}
          onSwipePrayed={(at) => swipedPrayed(current, at)}
          onSkip={() => actions.skip(current.request, today)}
          onOpen={() => openPrayer(current.request.id)}
        />
      ) : queue.hasSkipped ? (
        <FinishedCard
          title="The rest are skipped for today"
          body="They’ll be back in your list tomorrow."
          action="Show skipped prayers"
          onAction={() => actions.showSkipped()}
        />
      ) : activeCount > 0 ? (
        <FinishedCard
          title="You’ve prayed through today’s list"
          body={`${plural(prayedCount, "prayer")} today. Rest in that.`}
          action="Pray again"
          icon="pray"
          onAction={() => router.push("/pray")}
          secondary="Add a request"
          onSecondary={() => router.push("/new")}
        />
      ) : (
        <WelcomeCard hasAnswered={book.requests.length > 0} />
      )}

      {upcoming.length > 0 && (
        <Animated.View layout={sectionLayout} style={{ gap: space.sm }}>
          <SectionHeader
            title="Up next"
            action="See all"
            onAction={() => router.navigate("/(book)/(requests)/requests")}
          />
          <RowGroup>
            {upcoming.map((entry, index) => {
              const category = categoryOf(entry.request);
              return (
                <RequestRow
                  key={entry.request.id}
                  index={index}
                  divider={index > 0}
                  request={entry.request}
                  color={category?.color}
                  meta={queueReason(entry, today)}
                  pinned={entry.pinned}
                  onPress={() => openPrayer(entry.request.id)}
                  onPrayed={() => actions.markPrayed(entry.request)}
                  onPin={() => actions.togglePin(entry.request, entry.pinned)}
                />
              );
            })}
          </RowGroup>
        </Animated.View>
      )}

      {insights && book.requests.length > 0 && (
        <Animated.View layout={sectionLayout} entering={FadeIn.duration(300)}>
          <PressableScale
            onPress={() => router.navigate("/(book)/(journey)/journey")}
            haptic="tap"
            scaleTo={0.985}
            accessibilityLabel={`This week, ${insights.week.count} of ${insights.week.goal} days prayed. Opens your journey.`}
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderCurve: "continuous",
              borderWidth: 1,
              borderColor: colors.divider,
              padding: space.xl,
              gap: space.lg,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ gap: 2, flex: 1 }}>
                <Text variant="headline">This week</Text>
                <Text variant="caption" color="muted">
                  {insights.week.met
                    ? `Goal reached · ${insights.week.count} of 7 days`
                    : `${insights.week.count} of ${insights.week.goal} days toward your goal`}
                </Text>
              </View>
              <ProgressRing
                value={insights.week.count / insights.week.goal}
                size={40}
                stroke={4}
              >
                <Text variant="captionStrong" style={{ fontSize: 12 }}>
                  {insights.week.count}
                </Text>
              </ProgressRing>
            </View>
            <WeekStrip days={insights.week.days} />
          </PressableScale>
        </Animated.View>
      )}

      {book && (
        <Animated.View
          entering={FadeInDown.duration(360).delay(120)}
          layout={sectionLayout}
        >
          <VerseCard verse={verseOfDay(today)} onShare={card.share} />
        </Animated.View>
      )}
    </Screen>
  );
}

function DailyProgress({ prayed, total, waiting }) {
  return (
    <View
      accessible
      accessibilityLabel={`${prayed} of ${total} prayed today${waiting ? `, ${waiting} waiting` : ""}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        marginTop: space.xs,
      }}
    >
      <ProgressRing value={total ? prayed / total : 0} size={22} stroke={3} />
      <Text variant="callout" color="muted">
        {prayed} of {total} prayed today
        {waiting > 0 && prayed > 0 ? ` · ${waiting} waiting` : ""}
      </Text>
    </View>
  );
}

function FinishedCard({
  title,
  body,
  action,
  onAction,
  icon = undefined,
  secondary = undefined,
  onSecondary = undefined,
}) {
  const { colors } = useAppTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(420)}
      style={{
        backgroundColor: colors.featured,
        borderRadius: radius.xl,
        borderCurve: "continuous",
        padding: space.xxl,
        gap: space.md,
        alignItems: "center",
      }}
    >
      <ArchMark size={84} draw glow />
      <Text variant="title" color="onFeatured" align="center">
        {title}
      </Text>
      <Text variant="callout" color="featuredMuted" align="center">
        {body}
      </Text>
      <View
        style={{
          flexDirection: "row",
          gap: space.sm,
          marginTop: space.sm,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <Button variant="featured" icon={icon} onPress={onAction} size="md">
          {action}
        </Button>
        {!!secondary && (
          <Button
            variant="onFeatured"
            icon="add"
            onPress={onSecondary}
            size="md"
          >
            {secondary}
          </Button>
        )}
      </View>
    </Animated.View>
  );
}

function WelcomeCard({ hasAnswered }) {
  const { colors } = useAppTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(420)}
      style={{
        backgroundColor: colors.featured,
        borderRadius: radius.xl,
        borderCurve: "continuous",
        padding: space.xxl,
        gap: space.lg,
      }}
    >
      <ArchMark size={64} draw glow />
      <Text variant="title" color="onFeatured">
        What’s on your heart?
      </Text>
      <Text variant="callout" color="featuredMuted">
        {hasAnswered
          ? "Every active request is answered or archived. Add what you’re carrying now."
          : "Add a person, a need or a hope. Each day, your list brings one to the top so nothing is forgotten."}
      </Text>
      <Button
        variant="featured"
        icon="add"
        onPress={() => router.push("/new")}
        block
        testID="today-add-first"
      >
        {hasAnswered ? "Add a request" : "Add your first request"}
      </Button>
    </Animated.View>
  );
}
