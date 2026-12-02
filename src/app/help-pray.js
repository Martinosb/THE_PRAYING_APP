import React from "react";
import { Share, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "../context";
import { FormSheet } from "../form-sheet";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { useAIResult } from "../ai/use-ai";
import { prayerInput, requestKey } from "../ai/payloads";
import { AIConsent, AIErrorNote, AILabel } from "../ai/components";

/** A short prayer drafted for one request, to pray as-is or in your own words. */
export default function HelpPray() {
  const { id } = useLocalSearchParams();
  const { book } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!request)
    return (
      <FormSheet title="Help me pray">
        <Text color="muted">
          {book ? "This request is no longer available." : "Opening…"}
        </Text>
      </FormSheet>
    );
  return <Draft key={request.id} request={request} />;
}

function Draft({ request }) {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const { ai, value, loading, error, load } = useAIResult(
    "prayer",
    () => prayerInput(book, request),
    requestKey("prayer", book, request),
    { auto: true },
  );
  const prayer = value?.prayer;

  return (
    <FormSheet title="Help me pray">
      <View style={{ gap: space.xs }}>
        <Text variant="overline" color="muted">
          Praying for
        </Text>
        <Text variant="title">{request.title}</Text>
      </View>
      {!ai.ready ? (
        <AIConsent feature="Draft a prayer for this request" />
      ) : loading && !prayer ? (
        <View style={{ gap: space.sm }}>
          {[1, 0.94, 0.88, 1, 0.7].map((width, index) => (
            <Skeleton key={index} width={`${width * 100}%`} height={18} />
          ))}
        </View>
      ) : prayer ? (
        <Animated.View
          key={prayer}
          entering={FadeIn.duration(300)}
          style={{
            gap: space.md,
            padding: space.xl,
            borderRadius: radius.lg,
            borderCurve: "continuous",
            backgroundColor: colors.canvas,
            borderLeftWidth: 3,
            borderLeftColor: colors.goldBright,
            opacity: loading ? 0.5 : 1,
          }}
        >
          <AILabel>A prayer to start from</AILabel>
          <Text variant="scripture" selectable>
            {prayer}
          </Text>
        </Animated.View>
      ) : null}
      <AIErrorNote message={error} onRetry={() => load({ fresh: true })} />
      {ai.ready && prayer && (
        <View style={{ gap: space.sm }}>
          <Text variant="caption" color="muted">
            Pray it as it is, or let it lead you into your own words.
          </Text>
          <Button
            icon="pray"
            block
            onPress={() =>
              router.replace({ pathname: "/pray", params: { id: request.id } })
            }
          >
            Pray now
          </Button>
          <View style={{ flexDirection: "row", gap: space.sm }}>
            <Button
              variant="secondary"
              icon="sync"
              loading={loading}
              onPress={() => load({ fresh: true })}
              style={{ flex: 1 }}
            >
              Another
            </Button>
            <Button
              variant="secondary"
              icon="share"
              onPress={() =>
                Share.share({ message: prayer }).catch(() => {})
              }
              style={{ flex: 1 }}
            >
              Share
            </Button>
          </View>
        </View>
      )}
    </FormSheet>
  );
}
