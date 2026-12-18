import React, { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { usePrayer } from "../context";
import { apply } from "../book";
import {
  categoryColor,
  categoryPresets,
  findCategory,
  nextColor,
} from "../categories";
import { FormLabel, FormSheet, closeSheet } from "../form-sheet";
import { haptic } from "../motion/haptics";
import { space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Field } from "../components/Field";
import { Chip } from "../components/Chip";
import { useToast } from "../components/Toast";
import { Toggle } from "../components/Toggle";
import { Icon } from "../components/Icon";
import { PressableScale } from "../components/PressableScale";
import { useAI } from "../ai/use-ai";
import type { Category, PrayerRequest } from "../types";

export default function RequestFormScreen() {
  const { id, category } = useLocalSearchParams();
  const { book, owner } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!book || (id && !request))
    return (
      <FormSheet title={id ? "Edit request" : "New request"}>
        <Text color="muted">
          {book ? "This request is no longer available." : "Opening…"}
        </Text>
      </FormSheet>
    );
  const categoryId = request?.category_id ?? category;
  const initialCategory = book.categories.find(
    (item) => item.id === categoryId,
  );
  return (
    <RequestForm
      key={owner + (id || "")}
      request={request}
      initialCategory={initialCategory}
    />
  );
}

function RequestForm({ request, initialCategory }) {
  const { colors } = useAppTheme();
  const { book, edit, sync } = usePrayer();
  const toast = useToast();
  const [original] = useState(request);
  const [categoryAtOpen] = useState(initialCategory);
  const [title, setTitle] = useState(request?.title ?? "");
  const [details, setDetails] = useState(request?.details ?? "");
  const [choice, setChoice] = useState(
    (
      initialCategory
        ? { id: initialCategory.id, name: initialCategory.name }
        : null as { id?: string, name: string, color?: string } | null
    ),
  );
  const [custom, setCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [pinned, setPinned] = useState(
    !!request && !!book.prayerQueue?.pinned?.includes(request.id),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ai = useAI();

  // Existing categories, or a few gentle suggestions for a brand-new book.
  const options = book.categories.length
    ? book.categories.map((item) => ({
        id: item.id,
        name: item.name,
        color: categoryColor(item.color),
      }))
    : categoryPresets.slice(0, 4).map((item) => ({
        name: item.name,
        color: item.color,
        description: item.description,
      }));

  async function save() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Give your request a title.");
      haptic.error();
      return;
    }
    setBusy(true);
    setError("");
    const id = original?.id ?? randomUUID();
    const created_at = new Date().toISOString();
    const trimmedDetails = details.trim() || null;
    try {
      await edit((old) => {
        if (original && !old.requests.some((row) => row.id === id))
          throw Error("This request is no longer available.");
        const fields: Partial<PrayerRequest> = {};
        if (!original || trimmedTitle !== original.title)
          fields.title = trimmedTitle;
        if (!original || trimmedDetails !== (original.details || null))
          fields.details = trimmedDetails;

        let next = old;
        // New requests always belong somewhere; "Personal" is the quiet default.
        const wanted: { id?: string; name: string; color?: string | null } | null = custom
          ? { name: customName.trim() }
          : (choice ?? (original ? null : { name: "Personal" }));
        if (
          wanted &&
          (!original ||
            wanted.id !== categoryAtOpen?.id ||
            wanted.name !== categoryAtOpen?.name)
        ) {
          let category: Category | undefined =
            (wanted.id &&
              old.categories.find(
                (item) =>
                  item.id === wanted.id ||
                  item.id === old.categoryIds?.[wanted.id],
              )) ||
            findCategory(old, wanted.name);
          if (!category) {
            if (wanted.name.length > 60)
              throw Error("Category names can be up to 60 characters.");
            const preset = categoryPresets.find(
              (item) => item.name.toLowerCase() === wanted.name.toLowerCase(),
            );
            category = {
              id: randomUUID(),
              name: wanted.name,
              color: wanted.color ?? preset?.color ?? nextColor(old),
              description: preset?.description ?? null,
              created_at,
            };
            next = apply(next, 0, category);
          }
          fields.category_id = category.id;
        }
        next = original
          ? Object.keys(fields).length
            ? apply(next, 1, { id, ...fields })
            : next
          : apply(next, 1, { id, ...fields, status: "active", created_at });
        const pins = next.prayerQueue?.pinned || [];
        const isPinned = pins.includes(id);
        if (pinned !== isPinned)
          next = {
            ...next,
            prayerQueue: {
              ...next.prayerQueue,
              pinned: pinned ? [...pins, id] : pins.filter((pin) => pin !== id),
            },
          };
        return next;
      });
      haptic.success();
      sync();
      closeSheet();
      if (!original)
        toast.show({
          message: "Added to your prayers",
          icon: "check",
          action: {
            label: "View",
            onPress: () =>
              router.push({
                pathname: "/(book)/(requests)/prayer",
                params: { id },
              }),
          },
        });
      else toast.show({ message: "Changes saved", icon: "check" });
    } catch (e) {
      setError(e.message || String(e));
      haptic.error();
      setBusy(false);
    }
  }

  return (
    <FormSheet
      title={original ? "Edit request" : "New request"}
      onSave={save}
      saveDisabled={!title.trim() || (custom && !customName.trim())}
      busy={busy}
    >
      {!original && ai.status !== "unavailable" && (
        <PressableScale
          haptic="select"
          scaleTo={0.98}
          accessibilityRole="button"
          accessibilityLabel="Add several requests at once by speaking or pasting"
          onPress={() => router.replace("/quick-add")}
          testID="new-quick-add"
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: space.md,
            padding: space.md,
            borderRadius: 14,
            backgroundColor: pressed ? colors.pressed : colors.goldSoft,
          })}
        >
          <Icon name="mic" size={20} color="gold" />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Add several at once</Text>
            <Text variant="caption" color="muted">
              Speak or paste, and AI splits it into requests
            </Text>
          </View>
          <Icon name="chevronRight" size={16} color="subtle" />
        </PressableScale>
      )}
      <Field
        large
        autoFocus={!original}
        placeholder="What are you praying for?"
        accessibilityLabel="Prayer request"
        value={title}
        onChangeText={(value) => {
          setTitle(value);
          if (error) setError("");
        }}
        maxLength={Math.max(120, original?.title.length ?? 0)}
        showCount
        returnKeyType="next"
        error={error}
        testID="request-title"
      />
      <Field
        label="Details"
        multiline
        placeholder="Who, what, and what you’re hoping for (optional)"
        value={details}
        onChangeText={setDetails}
        maxLength={Math.max(2000, original?.details?.length ?? 0)}
        showCount
      />
      <View style={{ gap: space.sm }}>
        <FormLabel>Category</FormLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
          {options.map((item) => {
            const selected =
              !custom &&
              !!choice &&
              choice.name.toLowerCase() === item.name.toLowerCase();
            return (
              <Chip
                key={item.id ?? item.name}
                size="lg"
                dot={item.color}
                selected={selected}
                onPress={() => {
                  setCustom(false);
                  setChoice(selected ? null : item);
                }}
              >
                {item.name}
              </Chip>
            );
          })}
          <Chip
            size="lg"
            icon="add"
            selected={custom}
            onPress={() => setCustom((value) => !value)}
            label="New category"
          >
            New
          </Chip>
        </View>
        {custom && (
          <Animated.View entering={FadeIn.duration(180)}>
            <Field
              autoFocus
              placeholder="Name your category"
              accessibilityLabel="New category name"
              value={customName}
              onChangeText={setCustomName}
              maxLength={60}
            />
          </Animated.View>
        )}
        {!choice && !custom && !original && (
          <Text variant="caption" color="subtle">
            Leave it blank to keep it under Personal.
          </Text>
        )}
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          paddingVertical: space.sm,
          borderTopWidth: 1,
          borderTopColor: colors.divider,
          paddingTop: space.lg,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">Keep at the top of Today</Text>
          <Text variant="caption" color="muted">
            Pinned requests come first in your daily list.
          </Text>
        </View>
        <Toggle label="Pin to Today" value={pinned} onChange={setPinned} />
      </View>
    </FormSheet>
  );
}
