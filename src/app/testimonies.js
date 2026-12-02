import React from "react";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router } from "expo-router";
import { usePrayer } from "../context";
import { useToday } from "../habits/use-insights";
import { daysBetween, plural, shortDate } from "../format";
import { categoryColor } from "../categories";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Screen } from "../components/Screen";
import { Text } from "../components/Text";
import { Icon } from "../components/Icon";
import { IconButton } from "../components/IconButton";
import { PressableScale } from "../components/PressableScale";
import { EmptyState } from "../components/EmptyState";
import { useShareCard } from "../components/ShareCard";

// Every answered prayer, newest first: a record of faithfulness to return to.
export default function Testimonies() {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const today = useToday();
  const card = useShareCard();
  const answered = (book?.requests ?? [])
    .filter((item) => item.status === "answered")
    .sort((a, b) => (b.answered_at ?? "").localeCompare(a.answered_at ?? ""));

  return (
    <Screen
      back
      overlay={card.element}
      title="Answered prayers"
      subtitle={
        answered.length
          ? `${plural(answered.length, "prayer")} God has answered`
          : undefined
      }
    >
      {answered.length ? (
        answered.map((item, index) => {
          const note = book.testimonies?.[item.id]?.note;
          const times = book.logs.filter(
            (log) => log.request_id === item.id,
          ).length;
          const answeredOn = item.answered_at?.slice(0, 10);
          const span =
            answeredOn && item.created_at
              ? daysBetween(item.created_at.slice(0, 10), answeredOn) + 1
              : null;
          const category = book.categories.find(
            (row) => row.id === item.category_id,
          );
          const summary = [
            times ? `Prayed ${plural(times, "time")}` : null,
            span ? `over ${plural(span, "day")}` : null,
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <Animated.View
              key={item.id}
              entering={FadeInDown.duration(320).delay(Math.min(index, 6) * 50)}
              style={{
                borderRadius: radius.lg,
                borderCurve: "continuous",
                backgroundColor: colors.goldSoft,
                overflow: "hidden",
              }}
            >
              <PressableScale
                haptic="tap"
                scaleTo={0.985}
                onPress={() =>
                  router.push({
                    pathname: "/(book)/(journey)/prayer",
                    params: { id: item.id },
                  })
                }
                style={{
                  padding: space.xl,
                  paddingBottom: space.sm,
                  gap: space.md,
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
                  <Text variant="overline" color="gold" style={{ flex: 1 }}>
                    {answeredOn ? shortDate(answeredOn, today) : "Answered"}
                  </Text>
                  {category && (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 4,
                          backgroundColor: categoryColor(category.color),
                        }}
                      />
                      <Text variant="caption" color="muted">
                        {category.name}
                      </Text>
                    </View>
                  )}
                </View>
                <Text variant="title">{item.title}</Text>
                {note ? (
                  <Text variant="scripture" color="muted">
                    {note}
                  </Text>
                ) : (
                  <Text variant="callout" color="subtle">
                    Tap to write how it was answered.
                  </Text>
                )}
              </PressableScale>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingLeft: space.xl,
                  paddingRight: space.md,
                  paddingBottom: space.md,
                }}
              >
                <Text variant="captionStrong" color="muted">
                  {summary}
                </Text>
                <IconButton
                  icon="share"
                  label="Share this testimony"
                  size={36}
                  color="gold"
                  onPress={() =>
                    card.share({
                      overline: answeredOn
                        ? `Answered ${shortDate(answeredOn, today)}`
                        : "Answered prayer",
                      title: item.title,
                      body: note || undefined,
                      footnote: summary || undefined,
                      text: `God answered my prayer: “${item.title}”.${note ? `\n\n${note}` : ""}${summary ? `\n\n${summary}.` : ""}`,
                    })
                  }
                />
              </View>
            </Animated.View>
          );
        })
      ) : (
        <EmptyState
          icon="answered"
          title="Your answered prayers will gather here"
          body="When God answers, open the request and mark it answered. Write down how, so you can remember."
        />
      )}
    </Screen>
  );
}
