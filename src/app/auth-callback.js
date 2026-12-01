import React, { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { completePortalSignIn } from "../account";
import { Frame } from "../frame";
import { Button, T, useUI } from "../ui";

export default function AuthCallback() {
  const { c, s } = useUI();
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
    <Frame>
      <T style={s.title}>Prayer account</T>
      <T
        accessibilityRole={message ? "alert" : undefined}
        style={message ? { color: c.error } : undefined}
      >
        {message || "Finishing sign-in…"}
      </T>
      {!!message && (
        <Button onPress={() => router.replace("/settings")}>
          Back to settings
        </Button>
      )}
    </Frame>
  );
}
