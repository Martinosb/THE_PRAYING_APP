import React, { useState } from "react";
import { View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useLocalSearchParams } from "expo-router";
import { apply, groups } from "../book";
import { usePrayer } from "../context";
import { FormLabel, FormSheet, closeSheet } from "../form-sheet";
import { verses } from "../habits/verses";
import { haptic } from "../motion/haptics";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Field } from "../components/Field";
import { PressableScale } from "../components/PressableScale";
import { useToast } from "../components/Toast";
import { Skeleton } from "../components/Skeleton";
import { useAIResult } from "../ai/use-ai";
import { requestKey, scripturesInput } from "../ai/payloads";
import { AIConsent, AIErrorNote, AILabel } from "../ai/components";

export default function Scripture() {
  const { id } = useLocalSearchParams();
  const { book, owner } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!request)
    return (
      <FormSheet title="Add scripture" compact>
        <Text color="muted">
          {book ? "This request is no longer available." : "Opening…"}
        </Text>
      </FormSheet>
    );
  return <ScriptureForm key={owner + request.id} request={request} />;
}

function ScriptureForm({ request }) {
  const { colors } = useAppTheme();
  const { edit, sync } = usePrayer();
  const toast = useToast();
  const [content, setContent] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Three promises to start from, different for each request.
  const seed = [...request.id].reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0,
  );
  const ideas = [0, 13, 27].map(
    (offset) => verses[(seed + offset) % verses.length],
  );

  async function save() {
    const text = content.trim();
    if (!text) {
      setError("Write the verse or quote you want to keep.");
      haptic.error();
      return;
    }
    setBusy(true);
    try {
      await edit((current) => {
        if (!current.requests.some((item) => item.id === request.id))
          throw Error("This request is no longer available.");
        return apply(current, groups.indexOf("scriptures"), {
          id: randomUUID(),
          request_id: request.id,
          content: text,
          reference: reference.trim() || null,
          source: "manual",
          position: 0,
          created_at: new Date().toISOString(),
        });
      });
      haptic.success();
      sync();
      closeSheet();
      toast.show({ message: "Scripture added", icon: "quote" });
    } catch (e) {
      setError(e.message || String(e));
      setBusy(false);
    }
  }

  return (
    <FormSheet
      title="Add scripture"
      onSave={save}
      saveDisabled={!content.trim()}
      busy={busy}
    >
      <Field
        large
        multiline
        autoFocus
        placeholder="A verse or a quote to hold on to"
        accessibilityLabel="Scripture or quote"
        value={content}
        onChangeText={(value) => {
          setContent(value);
          if (error) setError("");
        }}
        maxLength={1000}
        error={error}
      />
      <Field
        label="Reference"
        placeholder="e.g. Psalm 23:1"
        value={reference}
        onChangeText={setReference}
        maxLength={100}
      />
      {!content && (
        <SuggestedVerses
          request={request}
          onPick={(verse) => {
            setContent(verse.text);
            setReference(verse.reference);
          }}
        />
      )}
      {!content && (
        <View style={{ gap: space.sm }}>
          <FormLabel>Or start with one of these</FormLabel>
          {ideas.map((verse) => (
            <PressableScale
              key={verse.reference}
              haptic="select"
              scaleTo={0.98}
              accessibilityLabel={`Use ${verse.reference}`}
              onPress={() => {
                setContent(verse.text);
                setReference(verse.reference);
              }}
              style={({ pressed }) => ({
                padding: space.lg,
                gap: 4,
                borderRadius: radius.md,
                backgroundColor: pressed ? colors.pressed : colors.canvas,
                borderLeftWidth: 2,
                borderLeftColor: colors.goldBright,
              })}
            >
              <Text
                variant="scripture"
                style={{ fontSize: 16, lineHeight: 23 }}
                numberOfLines={3}
              >
                {verse.text}
              </Text>
              <Text variant="caption" color="muted">
                {verse.reference}
              </Text>
            </PressableScale>
          ))}
        </View>
      )}
    </FormSheet>
  );
}

/** Verses the AI chose for this request from the app's KJV catalog. */
function SuggestedVerses({ request, onPick }) {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const input = scripturesInput(book, request);
  const { ai, value, loading, error, load } = useAIResult(
    "scriptures",
    () => input,
    requestKey("scriptures", book, request, input.exclude),
    { auto: true },
  );
  if (!ai.ready) return <AIConsent feature="Find verses for this request" />;
  return (
    <View style={{ gap: space.sm }}>
      <AILabel>Suggested for this request</AILabel>
      {loading && !value
        ? [0, 1, 2].map((key) => (
            <Skeleton key={key} height={78} round={radius.md} />
          ))
        : (value?.verses ?? []).map((verse) => (
            <PressableScale
              key={verse.reference}
              haptic="select"
              scaleTo={0.98}
              accessibilityLabel={`Use ${verse.reference}`}
              onPress={() => onPick(verse)}
              style={({ pressed }) => ({
                padding: space.lg,
                gap: 4,
                borderRadius: radius.md,
                backgroundColor: pressed ? colors.pressed : colors.goldSoft,
                borderLeftWidth: 2,
                borderLeftColor: colors.goldBright,
              })}
            >
              <Text
                variant="scripture"
                style={{ fontSize: 16, lineHeight: 23 }}
                numberOfLines={4}
              >
                {verse.text}
              </Text>
              <Text variant="captionStrong" color="muted">
                {verse.reference}
              </Text>
              {!!verse.why && (
                <Text variant="caption" color="muted">
                  {verse.why}
                </Text>
              )}
            </PressableScale>
          ))}
      <AIErrorNote message={error} onRetry={() => load({ fresh: true })} />
    </View>
  );
}
