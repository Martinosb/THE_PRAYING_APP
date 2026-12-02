import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import { usePrayer } from "../../../context";
import { usePrefs } from "../../../prefs";
import { useInsights, useToday } from "../../../habits/use-insights";
import { milestones, metricLabel } from "../../../habits/milestones";
import { prayerProgress } from "../../../prayer-stats";
import { categoryColor } from "../../../categories";
import { lastPrayedLabel, plural, shortDate } from "../../../format";
import { radius, space } from "../../../design/tokens";
import { useAppTheme } from "../../../theme";
import { Screen } from "../../../components/Screen";
import { Text } from "../../../components/Text";
import { Icon } from "../../../components/Icon";
import { CountUp } from "../../../components/CountUp";
import { SectionHeader } from "../../../components/SectionHeader";
import { ProgressRing } from "../../../components/ProgressRing";
import { WeekStrip } from "../../../components/Habit";
import { Heatmap } from "../../../components/Heatmap";
import { RequestRow, RowGroup } from "../../../components/RequestRow";
import { Menu } from "../../../components/Menu";
import { PressableScale } from "../../../components/PressableScale";
import { EmptyState } from "../../../components/EmptyState";
import { TodaySkeleton } from "../../../components/Skeleton";
import { PrayerThemes, WeekInsight } from "../../../ai/JourneyInsights";

export default function Journey() {
  const { book } = usePrayer();
  const { prefs, update } = usePrefs();
  const today = useToday();
  const insights = useInsights(book, today, prefs.weeklyGoal);
  const [goalMenu, setGoalMenu] = useState(false);
  const month = useMemo(
    () => book && prayerProgress(book, 30, today),
    [book, today],
  );
  const counts = useMemo(() => {
    const map = new Map();
    for (const log of book?.logs ?? [])
      map.set(log.prayed_on, (map.get(log.prayed_on) ?? 0) + 1);
    return map;
  }, [book]);

  if (!book || !insights)
    return (
      <Screen title="Journey">
        <TodaySkeleton />
      </Screen>
    );

  const fresh = !book.logs.length;
  return (
    <Screen
      title="Journey"
      subtitle="Your rhythm of prayer, and what God has done."
    >
      <StreakHero insights={insights} onGoal={() => setGoalMenu(true)} />

      {fresh ? (
        <EmptyState
          title="Your journey starts with one prayer"
          body="Each prayer you log fills in your calendar, builds your rhythm and moves you toward milestones."
          action="Pray now"
          actionIcon="pray"
          onAction={() => router.push("/pray")}
        />
      ) : (
        <>
          <Animated.View
            entering={FadeInDown.duration(360).delay(80)}
            style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}
          >
            <StatTile
              icon="pray"
              value={insights.stats.prayers}
              label="prayers"
            />
            <StatTile
              icon="flame"
              value={insights.longest}
              label="longest streak"
            />
            <StatTile
              icon="answered"
              value={insights.stats.answered}
              label="answered"
              tone="gold"
            />
            <StatTile
              icon="timer"
              value={insights.stats.minutes}
              label="minutes"
            />
          </Animated.View>

          <Section
            title="Prayer calendar"
            subtitle={`${plural(month.daysActive, "day")} in the last 30`}
          >
            <Card>
              <Heatmap counts={counts} today={today} />
            </Card>
          </Section>

          <WeekInsight book={book} today={today} goal={prefs.weeklyGoal} />

          <Milestones insights={insights} />

          <Testimonies book={book} today={today} />

          {month.categories.length > 0 && (
            <Section title="Where your prayers go" subtitle="Last 30 days">
              <Card>
                <CategoryBar
                  categories={month.categories}
                  total={month.sessions}
                />
              </Card>
            </Section>
          )}

          <PrayerThemes book={book} />

          {month.overdue.length > 0 && (
            <Section title="Pray again" subtitle="Waiting the longest">
              <RowGroup>
                {month.overdue.slice(0, 4).map((item, index) => {
                  const category = book.categories.find(
                    (row) => row.id === item.category_id,
                  );
                  return (
                    <RequestRow
                      key={item.id}
                      index={index}
                      divider={index > 0}
                      request={item}
                      color={
                        category ? categoryColor(category.color) : undefined
                      }
                      meta={lastPrayedLabel(item.last, today)}
                      onPress={() =>
                        router.push({
                          pathname: "/(book)/(journey)/prayer",
                          params: { id: item.id },
                        })
                      }
                    />
                  );
                })}
              </RowGroup>
            </Section>
          )}
        </>
      )}

      <Menu
        visible={goalMenu}
        onClose={() => setGoalMenu(false)}
        title="Days a week"
        top={180}
        items={[3, 4, 5, 6, 7].map((value) => ({
          label: value === 7 ? "Every day" : `${value} days a week`,
          checked: prefs.weeklyGoal === value,
          onPress: () => update({ weeklyGoal: value }),
        }))}
      />
    </Screen>
  );
}

function StreakHero({ insights, onGoal }) {
  const { colors } = useAppTheme();
  const { streak, week, longest } = insights;
  const message = streak.todayDone
    ? streak.count > 1
      ? "You’ve prayed today. Well done, faithful one."
      : "You’ve prayed today. A new rhythm begins."
    : streak.count
      ? "Pray today to keep your rhythm going."
      : "Pray today to begin a new rhythm.";
  return (
    <View
      style={{
        backgroundColor: colors.featured,
        borderRadius: radius.xl,
        borderCurve: "continuous",
        padding: space.xxl,
        gap: space.xl,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: space.lg }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: streak.todayDone
              ? "rgba(241,204,136,0.18)"
              : "rgba(255,255,255,0.06)",
          }}
        >
          <Icon
            name="flame"
            size={34}
            filled={streak.todayDone}
            color={
              streak.todayDone ? colors.featuredAccent : colors.featuredMuted
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <View
            accessible
            accessibilityLabel={plural(streak.count, "day") + " in a row"}
            style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}
          >
            <CountUp variant="hero" color="onFeatured" value={streak.count} />
            <Text variant="title" color="featuredMuted">
              {streak.count === 1 ? "day" : "days"}
            </Text>
          </View>
          <Text variant="caption" color="featuredMuted">
            {longest > streak.count
              ? `Longest: ${plural(longest, "day")}`
              : streak.count
                ? "Your longest yet"
                : "in a row"}
          </Text>
        </View>
      </View>
      <Text variant="callout" color="onFeatured">
        {message}
        {streak.graced.length > 0 && (
          <Text variant="callout" color="featuredAccent">
            {` A grace day covered ${streak.graced.length === 1 ? "a missed day" : "missed days"}.`}
          </Text>
        )}
      </Text>
      <WeekStrip days={week.days} onDark large />
      <PressableScale
        onPress={onGoal}
        haptic="tap"
        accessibilityLabel={`Weekly goal, ${week.goal} days. ${week.count} done. Change goal.`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          padding: space.md,
          borderRadius: radius.md,
          backgroundColor: "rgba(255,255,255,0.06)",
        }}
      >
        <ProgressRing
          value={week.count / week.goal}
          size={40}
          stroke={4}
          color={colors.featuredAccent}
          track="rgba(255,255,255,0.14)"
        >
          <Text
            variant="captionStrong"
            color="onFeatured"
            style={{ fontSize: 12 }}
          >
            {week.count}
          </Text>
        </ProgressRing>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong" color="onFeatured">
            {week.met
              ? "Weekly goal reached"
              : `${week.goal - week.count} more ${week.goal - week.count === 1 ? "day" : "days"} this week`}
          </Text>
          <Text variant="caption" color="featuredMuted">
            Goal: {week.goal === 7 ? "every day" : `${week.goal} days a week`}
          </Text>
        </View>
        <Icon name="edit" size={18} color={colors.featuredMuted} />
      </PressableScale>
    </View>
  );
}

function StatTile({ icon, value, label, tone = undefined }) {
  const { colors } = useAppTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label}`}
      style={{
        flexGrow: 1,
        flexBasis: "45%",
        padding: space.lg,
        gap: space.xs,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: tone === "gold" ? colors.goldSoft : colors.surface,
        borderWidth: 1,
        borderColor: tone === "gold" ? colors.goldBright : colors.divider,
      }}
    >
      <Icon name={icon} size={20} color={tone === "gold" ? "gold" : "muted"} />
      <CountUp variant="numeral" value={value} />
      <Text variant="caption" color="muted">
        {label}
      </Text>
    </View>
  );
}

function Section({
  title,
  subtitle = undefined,
  action = undefined,
  onAction = undefined,
  children,
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(360).delay(120)}
      style={{ gap: space.sm }}
    >
      <SectionHeader
        title={title}
        subtitle={subtitle}
        action={action}
        onAction={onAction}
      />
      {children}
    </Animated.View>
  );
}

function Card({ children }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        padding: space.lg,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.divider,
      }}
    >
      {children}
    </View>
  );
}

function Milestones({ insights }) {
  const { colors } = useAppTheme();
  const earned = new Set(insights.milestones.earned.map((item) => item.id));
  const next = insights.milestones.next;
  return (
    <Section
      title="Milestones"
      subtitle={`${earned.size} of ${milestones.length} reached`}
    >
      {next && (
        <Card>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
            }}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.selection,
              }}
            >
              <Icon
                name={/** @type {any} */ (next.icon)}
                size={22}
                color="muted"
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  gap: space.sm,
                }}
              >
                <Text variant="bodyStrong">Next: {next.title}</Text>
                <Text variant="captionStrong" color="muted">
                  {next.current}/{next.target}
                </Text>
              </View>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: colors.chartTrack,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: `${Math.round(next.progress * 100)}%`,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: colors.goldBright,
                  }}
                />
              </View>
              <Text variant="caption" color="subtle">
                {next.target - next.current} more{" "}
                {metricLabel(next.metric, next.target - next.current)}
              </Text>
            </View>
          </View>
        </Card>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: space.sm }}
      >
        {milestones.map((item) => {
          const got = earned.has(item.id);
          return (
            <PressableScale
              key={item.id}
              haptic={got ? "tap" : null}
              disabled={!got}
              onPress={() =>
                router.push({
                  pathname: "/celebrate",
                  params: { milestone: item.id },
                })
              }
              accessibilityLabel={`${item.title}, ${got ? "reached" : "not yet reached"}`}
              style={{
                width: 96,
                padding: space.md,
                gap: space.sm,
                alignItems: "center",
                borderRadius: radius.lg,
                backgroundColor: got ? colors.goldSoft : colors.surface,
                borderWidth: 1,
                borderColor: got ? colors.goldBright : colors.divider,
                opacity: got ? 1 : 0.6,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: got ? colors.goldBright : colors.sunken,
                }}
              >
                <Icon
                  name={got ? /** @type {any} */ (item.icon) : "lock"}
                  size={20}
                  color={got ? colors.onGold : "subtle"}
                  filled={got}
                />
              </View>
              <Text
                variant="captionStrong"
                align="center"
                numberOfLines={2}
                style={{ fontSize: 12 }}
              >
                {item.title}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </Section>
  );
}

function Testimonies({ book, today }) {
  const { colors } = useAppTheme();
  const answered = book.requests
    .filter((item) => item.status === "answered")
    .sort((a, b) => (b.answered_at ?? "").localeCompare(a.answered_at ?? ""));
  return (
    <Section
      title="Answered prayers"
      subtitle={
        answered.length
          ? plural(answered.length, "testimony", "testimonies")
          : undefined
      }
      action={answered.length ? "See all" : undefined}
      onAction={() => router.push("/testimonies")}
    >
      {answered.length ? (
        answered.slice(0, 2).map((item) => {
          const note = book.testimonies?.[item.id]?.note;
          return (
            <PressableScale
              key={item.id}
              haptic="tap"
              scaleTo={0.985}
              onPress={() =>
                router.push({
                  pathname: "/(book)/(journey)/prayer",
                  params: { id: item.id },
                })
              }
              style={{
                padding: space.lg,
                gap: space.sm,
                borderRadius: radius.lg,
                borderCurve: "continuous",
                backgroundColor: colors.goldSoft,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.sm,
                }}
              >
                <Icon name="answered" size={16} color="gold" />
                <Text variant="overline" color="gold">
                  {item.answered_at
                    ? `Answered ${shortDate(item.answered_at.slice(0, 10), today)}`
                    : "Answered"}
                </Text>
              </View>
              <Text variant="headline">{item.title}</Text>
              {!!note && (
                <Text
                  variant="scripture"
                  color="muted"
                  numberOfLines={3}
                  style={{ fontSize: 16, lineHeight: 23 }}
                >
                  {note}
                </Text>
              )}
            </PressableScale>
          );
        })
      ) : (
        <Card>
          <View
            style={{
              flexDirection: "row",
              gap: space.md,
              alignItems: "center",
            }}
          >
            <Icon name="answered" size={22} color="gold" />
            <Text variant="callout" color="muted" style={{ flex: 1 }}>
              When God answers a prayer, mark it answered. It will be kept here
              to remember.
            </Text>
          </View>
        </Card>
      )}
    </Section>
  );
}

function CategoryBar({ categories, total }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: space.md }}>
      <View
        style={{
          flexDirection: "row",
          height: 12,
          borderRadius: 6,
          overflow: "hidden",
          gap: 2,
        }}
      >
        {categories.map((item) => (
          <View
            key={item.id}
            style={{
              flex: item.count,
              backgroundColor: item.id
                ? categoryColor(item.color)
                : colors.outline,
            }}
          />
        ))}
      </View>
      <View style={{ gap: space.sm }}>
        {categories.map((item) => (
          <View
            key={item.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
            }}
          >
            <View
              style={{
                width: 9,
                height: 9,
                borderRadius: 5,
                backgroundColor: item.id
                  ? categoryColor(item.color)
                  : colors.outline,
              }}
            />
            <Text variant="callout" style={{ flex: 1 }}>
              {item.name}
            </Text>
            <Text variant="captionStrong" color="muted">
              {Math.round((item.count / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
