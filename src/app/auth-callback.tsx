import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { completePortalSignIn } from "../account";
import { space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Screen } from "../components/Screen";
import { Text } from "../components/Text";
import { Button } from "../components/Button";

export default function AuthCallback() {
  const { colors } = useAppTheme();
  const { code, error, error_description } = useLocalSearchParams();
  const [exchangeError, setExchangeError] = useState("");
  const message = error
    ? typeof error_description === "string"
      ? error_description
      : "Google sign-in was declined."
    : exchangeError;
  useEffect(() => {
    if (error) return;
    let mounted = true;
    completePortalSignIn(typeof code === "string" ? code : null).then(
      () => {
        if (mounted) router.replace("/settings");
      },
      (failure) => {
        if (mounted) setExchangeError(failure.message);
      },
    );
    return () => {
      mounted = false;
    };
  }, [code, error]);
  return (
    <Screen title="Signing in">
      <View style={{ gap: space.lg, alignItems: "flex-start" }}>
        {!message && <ActivityIndicator color={colors.accent} />}
        <Text
          color={message ? "error" : "muted"}
          accessibilityRole={message ? "alert" : undefined}
        >
          {message || "Finishing sign-in…"}
        </Text>
        {!!message && (
          <Button onPress={() => router.replace("/settings")}>
            Back to settings
          </Button>
        )}
      </View>
    </Screen>
  );
}
