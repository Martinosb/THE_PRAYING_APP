import React, { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "../context";
import { usePrayerActions } from "../actions";
import { FormSheet } from "../form-sheet";
import { answeredVerse } from "../habits/verses";
import { haptic } from "../motion/haptics";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Field } from "../components/Field";
import { Icon } from "../components/Icon";
import { Button } from "../components/Button";
import { useAI } from "../ai/use-ai";
import { testimonyInput } from "../ai/payloads";
import { AIConsent, AIErrorNote, AILabel } from "../ai/components";

// The moment a prayer is answered. Capturing how it was answered turns a
// status change into a testimony to return to.
export default function Answered() {
  const { id } = useLocalSearchParams();
  const { book } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!request)
    return (
      <FormSheet title="Answered prayer">
        <Text color="muted">
          {book ? "This request is no longer available." : "Opening…"}
        </Text>
      </FormSheet>
    );
  return <AnsweredForm key={request.id} request={request} />;
}

function AnsweredForm({ request }) {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const actions = usePrayerActions();
  const existing = book.testimonies?.[request.id];
  const alreadyAnswered = request.status === "answered";
  const [note, setNote] = useState(existing?.note ?? "");
  const [busy, setBusy] = useState(false);
  const times = book.logs.filter((log) => log.request_id === request.id).length;
  const verse = answeredVerse(request.id);
  const ai = useAI();
  const [drafting, setDrafting] = useState(false);
  const [drafted, setDrafted] = useState(false);
  const [aiError, setAiError] = useState("");
  const [consent, setConsent] = useState(false);

  async function draft() {
    if (!ai.ready) {
      setConsent(true);
      return;
    }
    setDrafting(true);
    setAiError("");
    try {
      const { testimony } = await ai.run(
        "testimony",
        testimonyInput(book, request, note),
      );
      setNote(testimony);
      setDrafted(true);
      haptic.success();
    } catch (error) {
      setAiError(error.message || String(error));
    } finally {
      setDrafting(false);
    }
  }

  async function save() {
    setBusy(true);
    if (!alreadyAnswered) {
      const ok = await actions.setStatus(request, "answered", {
        announce: false,
      });
      if (!ok) {
        setBusy(false);
        return;
      }
    }
    if (note.trim() || existing) await actions.saveTestimony(request, note);
    if (router.canGoBack()) router.back();
    if (!alreadyAnswered) {
      haptic.celebrate();
      // Celebrate once the sheet has gone.
      setTimeout(
        () =>
          router.push({
            pathname: "/celebrate",
            params: { answered: request.id },
          }),
        380,
      );
    }
  }

  return (
    <FormSheet
      title={alreadyAnswered ? "Your testimony" : "Answered prayer"}
      onSave={save}
      saveLabel={alreadyAnswered ? "Save" : "Answered"}
      busy={busy}
    >
      <View
        style={{
          alignItems: "center",
          gap: space.md,
          padding: space.xl,
          borderRadius: radius.lg,
          backgroundColor: colors.goldSoft,
        }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.goldBright,
          }}
        >
          <Icon name="answered" size={28} color={colors.onGold} />
        </View>
        <Text variant="title" align="center">
          {request.title}
        </Text>
        {times > 0 && (
          <Text variant="captionStrong" color="muted" align="center">
            You prayed for this {plural(times, "time")}.
          </Text>
        )}
        <Text
          variant="scripture"
          align="center"
          color="muted"
          style={{ fontSize: 16, lineHeight: 23 }}
        >
          “{verse.text}” — {verse.reference}
        </Text>
      </View>
      <Field
        label="How was it answered?"
        multiline
        large
        autoFocus={alreadyAnswered}
        placeholder="Write it down while it’s fresh. You’ll be glad you did."
        value={note}
        onChangeText={setNote}
        maxLength={1500}
        showCount
      />
      {ai.status !== "unavailable" && (
        <View style={{ gap: space.sm }}>
          {drafted && <AILabel>Written with AI. Make it your own.</AILabel>}
          <Button
            variant="secondary"
            size="sm"
            icon="sparkle"
            loading={drafting}
            disabled={busy}
            onPress={draft}
            style={{ alignSelf: "flex-start" }}
            testID="answered-ai"
          >
            {note.trim() ? "Polish with AI" : "Help me write it"}
          </Button>
          <AIErrorNote message={aiError} onRetry={draft} />
          {consent && <AIConsent feature="Write your testimony with AI" />}
        </View>
      )}
    </FormSheet>
  );
}
