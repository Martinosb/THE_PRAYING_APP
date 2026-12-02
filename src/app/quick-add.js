import React, { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { randomUUID } from "expo-crypto";
import { usePrayer } from "../context";
import { categoryColor, findCategory, nextColor } from "../categories";
import { FormLabel, FormSheet, closeSheet } from "../form-sheet";
import { haptic } from "../motion/haptics";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Field } from "../components/Field";
import { Button } from "../components/Button";
import { Chip } from "../components/Chip";
import { IconButton } from "../components/IconButton";
import { Menu } from "../components/Menu";
import { useToast } from "../components/Toast";
import { useAI } from "../ai/use-ai";
import { addParsedRequests } from "../ai/payloads";
import { AIConsent, AIErrorNote, AILabel } from "../ai/components";
import { VoiceButton } from "../ai/VoiceButton";

/**
 * Speak or paste everything on your heart; the AI splits it into separate
 * requests to review before anything is saved.
 */
export default function QuickAdd() {
  const { colors } = useAppTheme();
  const { book, edit, sync } = usePrayer();
  const ai = useAI();
  const toast = useToast();
  const [words, setWords] = useState("");
  const [items, setItems] = useState(
    /** @type {{ key: string, title: string, details: string, category: string }[] | null} */ (
      null
    ),
  );
  const [finding, setFinding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(/** @type {string | null} */ (null));

  async function find() {
    setFinding(true);
    setError("");
    try {
      const result = await ai.run("parse", {
        text: words,
        categories: book.categories.map((item) => item.name),
      });
      setItems(
        result.requests.map((item) => ({
          key: randomUUID(),
          title: item.title,
          details: item.details,
          category: item.category,
        })),
      );
      haptic.success();
    } catch (e) {
      setError(e.message || String(e));
      haptic.error();
    } finally {
      setFinding(false);
    }
  }

  function change(key, patch) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  const ready = (items ?? []).filter((item) => item.title.trim());

  async function save() {
    setSaving(true);
    try {
      await edit((current) => addParsedRequests(current, ready, randomUUID).book);
      haptic.success();
      sync();
      closeSheet();
      toast.show({
        message: `Added ${plural(ready.length, "request")}`,
        icon: "check",
      });
    } catch (e) {
      setError(e.message || String(e));
      setSaving(false);
    }
  }

  function colorOf(name) {
    const existing = findCategory(book, name);
    return existing ? categoryColor(existing.color) : nextColor(book);
  }

  if (!book)
    return (
      <FormSheet title="Add several">
        <Text color="muted">Opening…</Text>
      </FormSheet>
    );

  const options = [
    ...new Set([
      ...book.categories.map((item) => item.name),
      ...(items ?? []).map((item) => item.category),
      "Personal",
    ]),
  ];

  return (
    <FormSheet
      title="Add several"
      onSave={items ? save : undefined}
      saveLabel={ready.length ? `Add ${ready.length}` : "Add"}
      saveDisabled={!ready.length}
      busy={saving}
    >
      {!ai.ready ? (
        <AIConsent feature="Speak or paste several requests at once" />
      ) : !items ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          style={{ gap: space.lg }}
        >
          <Text variant="callout" color="muted">
            Tell it like you would a friend: “Pray for Ama’s exams on Friday,
            Kofi’s job search, and my mum’s knee.” You’ll check each request
            before it’s added.
          </Text>
          <Field
            large
            multiline
            autoFocus
            placeholder="Who and what is on your heart?"
            accessibilityLabel="Your prayer requests"
            value={words}
            onChangeText={(value) => {
              setWords(value);
              if (error) setError("");
            }}
            maxLength={4000}
            showCount
            testID="quick-add-text"
          />
          <VoiceButton
            disabled={finding}
            onText={(heard) => {
              setWords((current) =>
                current.trim() ? `${current.trim()} ${heard}` : heard,
              );
              setError("");
            }}
            onError={setError}
          />
          <Button
            icon="sparkle"
            loading={finding}
            disabled={!words.trim()}
            onPress={find}
            testID="quick-add-find"
          >
            Find requests
          </Button>
          <AIErrorNote message={error} />
        </Animated.View>
      ) : (
        <Animated.View
          entering={FadeIn.duration(200)}
          style={{ gap: space.lg }}
        >
          <AILabel>
            {`Found ${plural(items.length, "request")}. Edit or remove any before adding.`}
          </AILabel>
          {items.map((item) => (
            <Animated.View
              key={item.key}
              exiting={FadeOut.duration(150)}
              style={{
                gap: space.sm,
                padding: space.md,
                borderRadius: radius.md,
                borderCurve: "continuous",
                backgroundColor: colors.canvas,
                borderWidth: 1,
                borderColor: colors.divider,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: space.sm,
                }}
              >
                <Field
                  style={{ flex: 1 }}
                  value={item.title}
                  onChangeText={(title) => change(item.key, { title })}
                  accessibilityLabel="Request title"
                  maxLength={120}
                />
                <IconButton
                  icon="close"
                  label={`Remove “${item.title}”`}
                  size={40}
                  color="subtle"
                  onPress={() =>
                    setItems((current) =>
                      current.filter((row) => row.key !== item.key),
                    )
                  }
                />
              </View>
              {!!item.details && (
                <Text variant="caption" color="muted">
                  {item.details}
                </Text>
              )}
              <View style={{ flexDirection: "row" }}>
                <Chip
                  dot={colorOf(item.category)}
                  label={`Category, ${item.category}. Change`}
                  onPress={() => setPicking(item.key)}
                >
                  {item.category}
                </Chip>
              </View>
            </Animated.View>
          ))}
          <View style={{ flexDirection: "row", gap: space.sm }}>
            <Button
              variant="tertiary"
              size="sm"
              icon="undo"
              onPress={() => {
                setItems(null);
                setError("");
              }}
            >
              Start over
            </Button>
          </View>
          {!ready.length && (
            <FormLabel>Nothing left to add. Start over to try again.</FormLabel>
          )}
          <AIErrorNote message={error} />
        </Animated.View>
      )}
      <Menu
        visible={!!picking}
        onClose={() => setPicking(null)}
        title="Category"
        items={options.map((name) => ({
          label: name,
          checked: items?.find((item) => item.key === picking)?.category === name,
          onPress: () => change(picking, { category: name }),
        }))}
      />
    </FormSheet>
  );
}
