import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "../context";
import { apply } from "../book";
import { categoryColors, categoryPresets, findCategory } from "../categories";
import { Frame, useAction } from "../frame";
import { Button, Field, T, useUI } from "../ui";

const colorNames = [
  "Gold",
  "Blue",
  "Red",
  "Green",
  "Amber",
  "Purple",
  "Pink",
  "Teal",
  "Cyan",
];

export default function Category() {
  const { id: idParam } = useLocalSearchParams();
  const id = typeof idParam === "string" ? idParam : "";
  const { book, owner } = usePrayer();
  const item = book?.categories.find(
    (row) => row.id === id || row.id === book.categoryIds?.[id],
  );
  if (!book || (id && !item))
    return (
      <Frame back>
        <T>{book ? "Category unavailable." : "Opening category…"}</T>
      </Frame>
    );
  return <CategoryForm key={owner + (id || "")} item={item} />;
}

function CategoryForm({ item }) {
  const { c, s } = useUI();
  const { book, edit, sync } = usePrayer();
  const { act, error, busy } = useAction();
  const [original] = useState(item);
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [color, setColor] = useState(item?.color ?? null);

  async function save() {
    const title = name.trim();
    if (!title) throw Error("Give your category a name.");
    await edit((current) => {
      const id =
        current.categories.find((row) => row.id === original?.id)?.id ??
        current.categoryIds?.[original?.id];
      if (original && !current.categories.some((row) => row.id === id))
        throw Error("This category is unavailable.");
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
    sync();
    if (router.canGoBack()) router.back();
    else router.replace("/categories");
  }

  return (
    <Frame back>
      <T style={s.title}>{item ? "Edit category" : "New category"}</T>
      {!item && (
        <View style={{ gap: 8 }}>
          <T style={s.kicker}>PRESETS</T>
          <View style={s.wrap}>
            {categoryPresets
              .filter((preset) => !findCategory(book, preset.name))
              .map((preset) => (
                <Button
                  key={preset.name}
                  quiet
                  selected={preset.name === name}
                  onPress={() => {
                    setName(preset.name);
                    setDescription(preset.description);
                    setColor(preset.color);
                  }}
                >
                  {preset.name}
                </Button>
              ))}
          </View>
        </View>
      )}
      <Field label="Name" value={name} onChangeText={setName} maxLength={60} />
      <Field
        label="Description (optional)"
        multiline
        value={description}
        onChangeText={setDescription}
        maxLength={300}
      />
      <View style={{ gap: 8 }}>
        <T style={s.kicker}>CATEGORY COLOR</T>
        <View style={s.wrap}>
          {categoryColors.map((swatch, index) => (
            <Pressable
              key={swatch}
              accessibilityRole="button"
              accessibilityLabel={colorNames[index]}
              accessibilityState={{ selected: color === swatch }}
              onPress={() => setColor(swatch)}
              style={{
                width: 48,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 24,
                borderWidth: 2,
                borderColor: color === swatch ? c.text : "transparent",
              }}
            >
              <View
                style={{
                  width: 27,
                  height: 27,
                  borderRadius: 14,
                  backgroundColor: swatch,
                }}
              />
            </Pressable>
          ))}
          <Button quiet selected={!color} onPress={() => setColor(null)}>
            Default
          </Button>
        </View>
      </View>
      {error}
      <Button disabled={busy} onPress={() => act(save)}>
        {item ? "Save changes" : "Create category"}
      </Button>
    </Frame>
  );
}
