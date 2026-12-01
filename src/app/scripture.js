import React, { useState } from "react";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { apply, groups } from "../book";
import { usePrayer } from "../context";
import { Frame, useAction } from "../frame";
import { Button, Field, T, useUI } from "../ui";

export default function Scripture() {
  const { id } = useLocalSearchParams();
  const { book, owner } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!request)
    return (
      <Frame back>
        <T>{book ? "Request unavailable." : "Opening request…"}</T>
      </Frame>
    );
  return <ScriptureForm key={owner + request.id} request={request} />;
}

function ScriptureForm({ request }) {
  const { s } = useUI();
  const { edit, sync } = usePrayer();
  const { act, error, busy } = useAction();
  const [content, setContent] = useState("");
  const [reference, setReference] = useState("");

  async function save() {
    const text = content.trim();
    if (!text) throw Error("Enter a scripture or quote.");
    await edit((current) => {
      if (!current.requests.some((item) => item.id === request.id))
        throw Error("This request is unavailable.");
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
    sync();
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/prayer", params: { id: request.id } });
  }

  return (
    <Frame back>
      <T style={s.title}>Add scripture or quote</T>
      <Field
        label="Scripture or quote"
        multiline
        value={content}
        onChangeText={setContent}
        maxLength={1000}
      />
      <Field
        label="Reference (optional)"
        placeholder="e.g. Psalm 23:1"
        value={reference}
        onChangeText={setReference}
        maxLength={100}
      />
      {error}
      <Button disabled={busy} onPress={() => act(save)}>
        Save scripture or quote
      </Button>
    </Frame>
  );
}
