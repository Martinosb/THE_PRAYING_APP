import React, { useMemo } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { SectionHeader } from "../components/SectionHeader";
import { useAI, useAIResult } from "./use-ai";
import { readCache } from "./cache";
import { hash, readThemes, reflectionInput, themesInput } from "./payloads";
import { AIConsent, AIErrorNote, AILabel } from "./components";

function reflectionKey(week, input) {
  return `reflection:${week}:${hash(input)}`;
}

/** Last week's AI reflection, if one was already written. Shown on Today. */
export function useSavedReflection(book, today, goal) {
  const ai = useAI();
  const prepared = useMemo(
    () => (book ? reflectionInput(book, today, goal) : null),
    [book, today, goal],
  );
  if (!ai.ready || !prepared) return null;
  return (
    readCache(ai.owner, reflectionKey(prepared.week, prepared.input))
      ?.reflection ?? null
  );
}

function Card({ children }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        gap: space.md,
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

/** A few sentences on last week, written on request. */
export function WeekInsight({ book, today, goal }) {
  const { week, input } = useMemo(
    () => reflectionInput(book, today, goal),
    [book, today, goal],
  );
  const { ai, value, loading, error, load } = useAIResult(
    "reflection",
    () => input,
    reflectionKey(week, input),
  );
  if (!input.prayers) return null;
  return (
    <View style={{ gap: space.md }}>
      <SectionHeader
        title="Last week, reflected"
        subtitle={`${input.days} of 7 days · ${plural(input.prayers, "prayer")}`}
      />
      {!ai.ready ? (
        <AIConsent feature="Reflect on your week of prayer" />
      ) : (
        <Card>
          {value?.reflection ? (
            <Animated.View entering={FadeIn.duration(300)} style={{ gap: space.sm }}>
              <AILabel>Your week</AILabel>
              <Text variant="scripture" style={{ fontSize: 17, lineHeight: 25 }}>
                {value.reflection}
              </Text>
            </Animated.View>
          ) : loading ? (
            <View style={{ gap: space.sm }}>
              <Skeleton height={16} />
              <Skeleton height={16} width="85%" />
              <Skeleton height={16} width="60%" />
            </View>
          ) : (
            <>
              <Text variant="callout" color="muted">
                See what you kept coming back to last week, and carry it into
                this one.
              </Text>
              <Button
                variant="secondary"
                size="sm"
                icon="sparkle"
                style={{ alignSelf: "flex-start" }}
                onPress={() => load()}
                testID="journey-reflect"
              >
                Reflect on my week
              </Button>
            </>
          )}
          <AIErrorNote message={error} onRetry={() => load({ fresh: true })} />
        </Card>
      )}
    </View>
  );
}

/** The themes running through every request, with how many were answered. */
export function PrayerThemes({ book }) {
  const { colors } = useAppTheme();
  const { ids, input } = useMemo(() => themesInput(book), [book]);
  const { ai, value, loading, error, load } = useAIResult(
    "themes",
    () => input,
    `themes:${hash(input)}`,
  );
  const themes = useMemo(
    () => (value?.themes ? readThemes(book, ids, value.themes) : null),
    [book, ids, value],
  );
  if (input.requests.length < 3) return null;
  return (
    <View style={{ gap: space.md }}>
      <SectionHeader
        title="Themes in your prayers"
        subtitle="What your requests have in common"
        action={themes ? "Refresh" : undefined}
        actionIcon={themes ? "sync" : undefined}
        actionLabel="Find themes again"
        onAction={themes ? () => load({ fresh: true }) : undefined}
      />
      {!ai.ready ? (
        <AIConsent feature="Find the themes in your prayers" />
      ) : (
        <Card>
          {themes && !loading ? (
            themes.map((theme, index) => (
              <Animated.View
                key={theme.name}
                entering={FadeIn.duration(260).delay(index * 60)}
                style={{
                  gap: 4,
                  paddingTop: index ? space.md : 0,
                  borderTopWidth: index ? 1 : 0,
                  borderTopColor: colors.divider,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "baseline",
                    gap: space.sm,
                  }}
                >
                  <Text variant="bodyStrong" style={{ flex: 1 }}>
                    {theme.name}
                  </Text>
                  <Text variant="captionStrong" color="muted">
                    {plural(theme.requests.length, "request")}
                    {theme.answered ? ` · ${theme.answered} answered` : ""}
                  </Text>
                </View>
                {!!theme.summary && (
                  <Text variant="callout" color="muted">
                    {theme.summary}
                  </Text>
                )}
                <Text variant="caption" color="subtle" numberOfLines={2}>
                  {theme.requests
                    .slice(0, 4)
                    .map((item) => item.title)
                    .join(" · ")}
                </Text>
              </Animated.View>
            ))
          ) : loading ? (
            [0, 1, 2].map((key) => (
              <View key={key} style={{ gap: 6 }}>
                <Skeleton height={16} width="40%" />
                <Skeleton height={14} />
              </View>
            ))
          ) : (
            <>
              <Text variant="callout" color="muted">
                Group your requests into the themes you pray about most, and
                see how God has answered in each.
              </Text>
              <Button
                variant="secondary"
                size="sm"
                icon="sparkle"
                style={{ alignSelf: "flex-start" }}
                onPress={() => load()}
                testID="journey-themes"
              >
                Find themes
              </Button>
            </>
          )}
          {themes && !loading && <AILabel>Grouped by AI</AILabel>}
          <AIErrorNote message={error} onRetry={() => load({ fresh: true })} />
        </Card>
      )}
    </View>
  );
}
