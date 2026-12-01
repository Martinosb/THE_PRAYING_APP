import React, { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "../context";
import { usePrefs } from "../prefs";
import { maybeAskForReview } from "../review";
import { milestones, metricLabels } from "../habits/milestones";
import { answeredVerse, verseOfDay } from "../habits/verses";
import { daysBetween, plural } from "../format";
import { day } from "../book";
import { haptic } from "../motion/haptics";
import { PrayerConfetti } from "../prayer-confetti";
import { elevation, maxContentWidth, radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { ArchMark } from "../components/ArchMark";
import { useShareCard } from "../components/ShareCard";

function dismiss() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

// A full-screen moment for answered prayers and milestones.
export default function Celebrate() {
  const { colors, scheme } = useAppTheme();
  const { answered, milestone } = useLocalSearchParams();
  const { book } = usePrayer();
  const { prefs, update } = usePrefs();
  const card = useShareCard();

  // A second answered prayer, or two weeks of steady prayer, is the kind of
  // moment worth asking about. Never from a button, at most once a version.
  function close() {
    dismiss();
    const answeredCount =
      book?.requests.filter((item) => item.status === "answered").length ?? 0;
    if (
      (answered && answeredCount >= 2) ||
      milestone === "streak-14" ||
      milestone === "streak-30"
    )
      setTimeout(() => maybeAskForReview(prefs, update), 700);
  }

  useEffect(() => {
    haptic.celebrate();
  }, []);

  // An answered prayer that also reaches an "answered" milestone is one
  // moment, not two: show the milestone here and mark it as seen. Decided
  // once, when the moment opens, so the badge stays put.
  const [folded] = useState(() => {
    if (typeof answered !== "string") return null;
    const answeredCount =
      book?.requests.filter((item) => item.status === "answered").length ?? 0;
    return (
      milestones.find(
        (item) =>
          item.metric === "answered" &&
          item.target === answeredCount &&
          !prefs.seenMilestones.includes(item.id),
      ) ?? null
    );
  });
  useEffect(() => {
    if (folded)
      update((current) => ({
        seenMilestones: [...new Set([...current.seenMilestones, folded.id])],
      }));
  }, [folded, update]);

  const request =
    typeof answered === "string"
      ? book?.requests.find((item) => item.id === answered)
      : null;
  const mark =
    typeof milestone === "string"
      ? milestones.find((item) => item.id === milestone)
      : null;
  if (!request && !mark) return null;

  let eyebrow, title, body, verse, share;
  if (request) {
    const times = book.logs.filter(
      (log) => log.request_id === request.id,
    ).length;
    const added = request.created_at?.slice(0, 10);
    const span = added ? daysBetween(added, day()) + 1 : 0;
    eyebrow = "Prayer answered";
    title = request.title;
    body = times
      ? `You prayed ${plural(times, "time")}${span > 1 ? ` over ${plural(span, "day")}` : ""}. Remember this one.`
      : "Remember this one.";
    verse = answeredVerse(request.id);
    share = `God answered my prayer: “${request.title}”. ${body}`;
  } else {
    eyebrow = "Milestone";
    title = mark.title;
    body = mark.body;
    verse = verseOfDay(day());
    share = `${mark.title} in prayer. ${mark.body}`;
  }

  const backdrop =
    Platform.OS === "ios" ? (
      <BlurView
        intensity={40}
        tint={scheme === "dark" ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />
    ) : null;

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: space.xl }}>
      <Animated.View
        entering={FadeIn.duration(240)}
        style={StyleSheet.absoluteFill}
      >
        {backdrop}
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
        />
      </Animated.View>
      {card.element}
      <PrayerConfetti variant="answered" medallion={false} />
      <Animated.View
        entering={ZoomIn.springify().duration(520).dampingRatio(0.72)}
        accessibilityViewIsModal
        style={[
          {
            width: "100%",
            maxWidth: maxContentWidth - 120,
            alignSelf: "center",
            borderRadius: radius.xl,
            borderCurve: "continuous",
            backgroundColor: colors.featured,
            paddingHorizontal: space.xxl,
            paddingTop: space.xxxl,
            paddingBottom: space.xxl,
            alignItems: "center",
            gap: space.md,
          },
          elevation(3, colors, scheme),
        ]}
      >
        {mark ? (
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(241,204,136,0.14)",
              borderWidth: 1.5,
              borderColor: colors.featuredAccent,
            }}
          >
            <Icon
              name={/** @type {any} */ (mark.icon)}
              size={36}
              color={colors.featuredAccent}
              filled
            />
          </View>
        ) : (
          <ArchMark size={88} draw glow />
        )}
        <Text
          variant="overline"
          color="featuredAccent"
          style={{ marginTop: space.sm }}
        >
          {eyebrow}
        </Text>
        <Text
          variant="display"
          color="onFeatured"
          align="center"
          accessibilityRole="header"
        >
          {title}
        </Text>
        <Animated.View
          entering={FadeInDown.delay(260).duration(360)}
          style={{ alignItems: "center", gap: space.lg }}
        >
          <Text variant="bodyLarge" color="featuredMuted" align="center">
            {body}
          </Text>
          <View
            style={{
              height: 1,
              alignSelf: "stretch",
              backgroundColor: colors.featuredOutline,
            }}
          />
          <Text
            variant="scripture"
            color="onFeatured"
            align="center"
            style={{ fontSize: 17, lineHeight: 25 }}
          >
            “{verse.text}”
          </Text>
          <Text variant="captionStrong" color="featuredAccent">
            {verse.reference}
          </Text>
        </Animated.View>
        <Animated.View
          entering={FadeInDown.delay(420).duration(360)}
          style={{
            flexDirection: "row",
            gap: space.sm,
            marginTop: space.md,
            alignSelf: "stretch",
          }}
        >
          <Button
            variant="onFeatured"
            icon="share"
            onPress={() =>
              card.share({
                overline: eyebrow,
                title,
                body: `“${verse.text}”`,
                footnote: verse.reference,
                text: share,
              })
            }
            style={{ flex: 1 }}
          >
            Share
          </Button>
          <Button
            variant="featured"
            onPress={close}
            style={{ flex: 1 }}
            testID="celebrate-done"
          >
            Amen
          </Button>
        </Animated.View>
        {mark && <NextMilestone current={mark} />}
        {folded && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              marginTop: space.xs,
            }}
          >
            <Icon name="trophy" size={16} color={colors.featuredAccent} />
            <Text variant="captionStrong" color="featuredAccent">
              Milestone: {folded.title}
            </Text>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

function NextMilestone({ current }) {
  const index = milestones.findIndex((item) => item.id === current.id);
  const next = milestones
    .slice(index + 1)
    .find((item) => item.metric === current.metric);
  if (!next) return null;
  return (
    <Text
      variant="caption"
      color="featuredMuted"
      align="center"
      style={{ marginTop: space.xs }}
    >
      {next.title.match(/^\d/)
        ? `Next: ${next.title}`
        : `Next: ${next.title} · ${next.target} ${metricLabels[next.metric]}`}
    </Text>
  );
}
