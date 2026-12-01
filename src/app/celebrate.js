import React, { useEffect } from "react";
import { Platform, Share, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "../context";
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

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

// A full-screen moment for answered prayers and milestones.
export default function Celebrate() {
  const { colors, scheme } = useAppTheme();
  const { answered, milestone } = useLocalSearchParams();
  const { book } = usePrayer();

  useEffect(() => {
    haptic.celebrate();
  }, []);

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
            onPress={() => Share.share({ message: share }).catch(() => {})}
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
      Next: {next.title} · {next.target} {metricLabels[next.metric]}
    </Text>
  );
}
