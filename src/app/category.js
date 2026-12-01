import React, { useState } from "react";
import { View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useLocalSearchParams } from "expo-router";
import { usePrayer } from "../context";
import { apply } from "../book";
import {
  categoryColor,
  categoryPalette,
  categoryPresets,
  findCategory,
  sameColor,
} from "../categories";
import { confirmAction } from "../confirm";
import { FormLabel, FormSheet, closeSheet } from "../form-sheet";
import { haptic } from "../motion/haptics";
import { space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Field } from "../components/Field";
import { Chip } from "../components/Chip";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { PressableScale } from "../components/PressableScale";
import { useToast } from "../components/Toast";

export default function Category() {
  const { id: idParam } = useLocalSearchParams();
  const id = typeof idParam === "string" ? idParam : "";
  const { book, owner } = usePrayer();
  const item = book?.categories.find(
    (row) => row.id === id || row.id === book.categoryIds?.[id],
  );
  if (!book || (id && !item))
    return (
      <FormSheet title="Category">
        <Text color="muted">
          {book ? "This category is no longer available." : "Opening…"}
        </Text>
      </FormSheet>
    );
  return <CategoryForm key={owner + (id || "")} item={item} />;
}

function CategoryForm({ item }) {
  const { colors } = useAppTheme();
  const { book, edit, sync } = usePrayer();
  const toast = useToast();
  const [original] = useState(item);
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [color, setColor] = useState(
    item?.color ??
      categoryPalette[book.categories.length % categoryPalette.length].hex,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const count = original
    ? book.requests.filter((row) => row.category_id === original.id).length
    : 0;

  async function save() {
    const title = name.trim();
    if (!title) {
      setError("Give your category a name.");
      haptic.error();
      return;
    }
    setBusy(true);
    try {
      await edit((current) => {
        const id =
          current.categories.find((row) => row.id === original?.id)?.id ??
          current.categoryIds?.[original?.id];
        if (original && !current.categories.some((row) => row.id === id))
          throw Error("This category is no longer available.");
        const duplicate = findCategory(current, title);
        if (duplicate && duplicate.id !== id)
          throw Error("You already have a category with that name.");
        const fields = {
          name: title,
          description: description.trim() || null,
          color,
        };
        if (original) {
          const changes = Object.fromEntries(
            Object.entries(fields).filter(
              ([key, value]) => value !== (original[key] ?? null),
            ),
          );
          return Object.keys(changes).length
            ? apply(current, 0, { id, ...changes })
            : current;
        }
        return apply(current, 0, {
          id: randomUUID(),
          ...fields,
          created_at: new Date().toISOString(),
        });
      });
      haptic.success();
      sync();
      closeSheet();
      toast.show({
        message: original ? "Category saved" : `“${title}” created`,
        icon: "check",
      });
    } catch (e) {
      setError(e.message || String(e));
      haptic.error();
      setBusy(false);
    }
  }

  async function remove() {
    if (count) {
      toast.show({
        message: `Move or delete its ${count === 1 ? "request" : `${count} requests`} first.`,
        tone: "error",
      });
      return;
    }
    const ok = await confirmAction({
      title: `Delete “${original.name}”?`,
      message:
        "This category has no requests. It will be removed from every device.",
      confirm: "Delete",
      destructive: true,
    });
    if (!ok) return;
    await edit((current) => apply(current, 0, { id: original.id }, "delete"));
    sync();
    closeSheet();
    toast.show({ message: "Category deleted", icon: "delete" });
  }

  const presets = categoryPresets.filter(
    (preset) => !findCategory(book, preset.name),
  );

  return (
    <FormSheet
      title={original ? "Edit category" : "New category"}
      onSave={save}
      saveDisabled={!name.trim()}
      busy={busy}
    >
      <View style={{ alignItems: "center", paddingVertical: space.sm }}>
        <Chip size="lg" selected dot={categoryColor(color)}>
          {name.trim() || "Category"}
        </Chip>
      </View>
      {!original && presets.length > 0 && (
        <View style={{ gap: space.sm }}>
          <FormLabel>Start from a suggestion</FormLabel>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}
          >
            {presets.map((preset) => (
              <Chip
                key={preset.name}
                dot={preset.color}
                selected={preset.name === name}
                onPress={() => {
                  setName(preset.name);
                  setDescription(preset.description);
                  setColor(preset.color);
                }}
              >
                {preset.name}
              </Chip>
            ))}
          </View>
        </View>
      )}
      <Field
        label="Name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          if (error) setError("");
        }}
        maxLength={60}
        error={error}
      />
      <Field
        label="Description"
        placeholder="Optional"
        multiline
        value={description}
        onChangeText={setDescription}
        maxLength={300}
      />
      <View style={{ gap: space.sm }}>
        <FormLabel>Colour</FormLabel>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}
        >
          {categoryPalette.map((swatch) => {
            const selected = sameColor(color, swatch.hex);
            return (
              <PressableScale
                key={swatch.hex}
                accessibilityRole="radio"
                accessibilityLabel={swatch.name}
                accessibilityState={{ checked: selected }}
                haptic="select"
                scaleTo={0.9}
                onPress={() => setColor(swatch.hex)}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: selected ? colors.text : "transparent",
                }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: swatch.hex,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {selected && (
                    <Icon
                      name="check"
                      size={18}
                      color="#FFFFFF"
                      weight="bold"
                    />
                  )}
                </View>
              </PressableScale>
            );
          })}
        </View>
      </View>
      {original && (
        <View style={{ gap: space.sm, paddingTop: space.md }}>
          <Button
            variant="destructive"
            icon="delete"
            size="md"
            onPress={remove}
          >
            Delete category
          </Button>
          {count > 0 && (
            <Text variant="caption" color="subtle">
              {count === 1 ? "One request is" : `${count} requests are`} in this
              category. Move them first to delete it.
            </Text>
          )}
        </View>
      )}
    </FormSheet>
  );
}
