import React, { useState } from "react";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { day, logSession } from "../book";
import { usePrayer } from "../context";
import { Frame, useAction } from "../frame";
import { localDate } from "../prayer-stats";
import { Button, Field, T, useUI } from "../ui";

export default function Session() {
  const { id } = useLocalSearchParams();
  const { book, owner } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!request)
    return (
      <Frame back>
        <T>{book ? "Request unavailable." : "Opening request…"}</T>
      </Frame>
    );
  return <SessionForm key={owner + request.id} request={request} />;
}

function SessionForm({ request }) {
  const { s } = useUI();
  const { edit, sync } = usePrayer();
  const { act, error, busy } = useAction();
  const [date, setDate] = useState(() => day());
  const [time, setTime] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");

  async function save() {
    const prayed_on = date.trim();
    const prayed_at = time.trim();
    const duration = minutes.trim();
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(prayed_on) ||
      day(localDate(prayed_on)) !== prayed_on ||
      prayed_on > day()
    )
      throw Error("Enter today's date or an earlier date as YYYY-MM-DD.");
    if (prayed_at && !/^([01]\d|2[0-3]):[0-5]\d$/.test(prayed_at))
      throw Error("Enter a 24-hour time, such as 07:30.");
    if (
      duration &&
      (!/^\d+$/.test(duration) ||
        Number(duration) < 1 ||
        Number(duration) > 600)
    )
      throw Error("Enter a duration between 1 and 600 minutes.");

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
    sync();
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/prayer", params: { id: request.id } });
  }

  return (
    <Frame back>
      <T style={s.title}>Log a session</T>
      <T>{request.title}</T>
      <Field
        label="Date (YYYY-MM-DD)"
        value={date}
        onChangeText={setDate}
        maxLength={10}
        autoCorrect={false}
      />
      <Field
        label="Time (24-hour, optional)"
        placeholder="07:30"
        value={time}
        onChangeText={setTime}
        maxLength={5}
      />
      <Field
        label="Minutes (optional)"
        keyboardType="number-pad"
        value={minutes}
        onChangeText={setMinutes}
        maxLength={3}
      />
      <Field
        label="Note (optional)"
        multiline
        value={note}
        onChangeText={setNote}
        maxLength={500}
      />
      {error}
      <Button disabled={busy} onPress={() => act(save)}>
        Save session
      </Button>
    </Frame>
  );
}
