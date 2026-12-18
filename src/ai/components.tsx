import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Icon } from "../components/Icon";
import { Button } from "../components/Button";
import { useAI } from "./use-ai";

export const AI_DISCLOSURE =
  "When you use an AI feature, only the text it needs, such as a request’s title, details or notes, is sent to the app’s server and on to Groq to write a reply. Your prayers aren’t stored there. Nothing is sent until you turn this on.";

export type AIConsentProps = {
  /** What the feature does, e.g. "Suggest verses for this request". */
  feature: string;
};

/**
 * Shown in place of an AI feature until it can run: explains what is sent
 * and offers the one step that is missing.
 */
export function AIConsent({ feature }: AIConsentProps) {
  const { colors } = useAppTheme();
  const ai = useAI();
  if (ai.ready) return null;
  return (
    <View
      style={{
        gap: space.md,
        padding: space.lg,
        borderRadius: radius.md,
        borderCurve: "continuous",
        backgroundColor: colors.canvas,
        borderWidth: 1,
        borderColor: colors.divider,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
      >
        <Icon name="sparkle" size={16} color="gold" />
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          {feature}
        </Text>
      </View>
      {ai.status === "unavailable" ? (
        <Text variant="callout" color="muted">
          The AI companion needs an account, and this build doesn’t include
          one.
        </Text>
      ) : ai.status === "signed-out" ? (
        <>
          <Text variant="callout" color="muted">
            The AI companion works with an account. Sign in under Settings,
            then turn it on.
          </Text>
          <Button
            variant="secondary"
            size="sm"
            style={{ alignSelf: "flex-start" }}
            onPress={() => router.push("/settings")}
          >
            Open Settings
          </Button>
        </>
      ) : (
        <>
          <Text variant="caption" color="muted">
            {AI_DISCLOSURE}
          </Text>
          <Button
            variant="secondary"
            size="sm"
            icon="sparkle"
            style={{ alignSelf: "flex-start" }}
            onPress={() => ai.setEnabled(true)}
            testID="ai-enable"
          >
            Turn on AI companion
          </Button>
        </>
      )}
    </View>
  );
}

/** A quiet label that marks text the AI wrote. */
export function AILabel({ children = "Suggested by AI", onFeatured = false }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name="sparkle" size={13} color={onFeatured ? "featuredAccent" : "gold"} />
      <Text variant="captionStrong" color={onFeatured ? "featuredAccent" : "gold"}>
        {children}
      </Text>
    </View>
  );
}

/** An AI error with a way to try again. */
export function AIErrorNote({ message, onRetry = undefined }) {
  if (!message) return null;
  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
      accessibilityLiveRegion="polite"
    >
      <Text variant="caption" color="error" style={{ flex: 1 }}>
        {message}
      </Text>
      {onRetry && (
        <Button variant="tertiary" size="sm" onPress={onRetry}>
          Try again
        </Button>
      )}
    </View>
  );
}
