import React, { useState } from "react";
import { View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useLocalSearchParams } from "expo-router";
import { day, logSession } from "../book";
import { usePrayer } from "../context";
import { FormLabel, FormSheet, closeSheet } from "../form-sheet";
import { localDate } from "../prayer-stats";
import { SessionDateTime } from "../session-date-time";
import { haptic } from "../motion/haptics";
import { space } from "../design/tokens";
import { Text } from "../components/Text";
import { Field } from "../components/Field";
import { Chip } from "../components/Chip";
import { useToast } from "../components/Toast";

const presets = [5, 10, 15, 20, 30];

export default function Session() {
  const { id } = useLocalSearchParams();
  const { book, owner } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!request)
    return (
      <FormSheet title="Add a prayer note">
        <Text color="muted">
          {book ? "This request is no longer available." : "Opening…"}
        </Text>
      </FormSheet>
    );
  return <SessionForm key={owner + request.id} request={request} />;
}

function SessionForm({ request }) {
  const { edit, sync } = usePrayer();
  const toast = useToast();
  const [date, setDate] = useState(() => day());
  const [time, setTime] = useState("");
  const [minutes, setMinutes] = useState(/** @type {number | null} */ (null));
  const [customMinutes, setCustomMinutes] = useState("");
  const [custom, setCustom] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    const prayed_on = date.trim();
    const prayed_at = time.trim();
    const duration = custom
      ? customMinutes.trim()
      : minutes
        ? String(minutes)
        : "";
    let problem = "";
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(prayed_on) ||
      day(localDate(prayed_on)) !== prayed_on ||
      prayed_on > day()
    )
      problem = "Choose today or an earlier date.";
    else if (prayed_at && !/^([01]\d|2[0-3]):[0-5]\d$/.test(prayed_at))
      problem = "Enter a 24-hour time, such as 07:30.";
    else if (
      duration &&
      (!/^\d+$/.test(duration) ||
        Number(duration) < 1 ||
        Number(duration) > 600)
    )
      problem = "Minutes should be between 1 and 600.";
    if (problem) {
      setError(problem);
      haptic.error();
      return;
    }
    setBusy(true);
    try {
      await edit((current) =>
        logSession(
          current,
          request.id,
          {
            prayed_on,
            prayed_at: prayed_at || null,
            duration_minutes: duration ? Number(duration) : null,
            note: note.trim() || null,
          },
          randomUUID,
        ),
      );
      haptic.success();
      sync();
      closeSheet();
      toast.show({ message: "Prayer saved to your history", icon: "check" });
    } catch (e) {
      setError(e.message || String(e));
      setBusy(false);
    }
  }

  return (
    <FormSheet title="Add a prayer note" onSave={save} busy={busy}>
      <Text variant="headline" numberOfLines={2}>
        {request.title}
      </Text>
      <Field
        label="What did you pray, or sense?"
        multiline
        large
        placeholder="A word, a thanks, something you noticed…"
        value={note}
        onChangeText={setNote}
        maxLength={500}
        showCount
      />
      <View style={{ gap: space.sm }}>
        <FormLabel>How long</FormLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
          {presets.map((value) => (
            <Chip
              key={value}
              size="lg"
              selected={!custom && minutes === value}
              onPress={() => {
                setCustom(false);
                setMinutes(minutes === value ? null : value);
              }}
            >
              {`${value} min`}
            </Chip>
          ))}
          <Chip
            size="lg"
            selected={custom}
            onPress={() => setCustom((value) => !value)}
          >
            Other
          </Chip>
        </View>
        {custom && (
          <Field
            autoFocus
            placeholder="Minutes"
            accessibilityLabel="Minutes"
            keyboardType="number-pad"
            value={customMinutes}
            onChangeText={setCustomMinutes}
            maxLength={3}
          />
        )}
      </View>
      <SessionDateTime
        date={date}
        time={time}
        onDateChange={setDate}
        onTimeChange={setTime}
      />
      {!!error && (
        <Text variant="callout" color="error" accessibilityRole="alert">
          {error}
        </Text>
      )}
    </FormSheet>
  );
}
