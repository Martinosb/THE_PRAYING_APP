import React, { useState } from "react";
import { View } from "react-native";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { usePrayer } from "../context";
import { apply } from "../book";
import { findCategory } from "../categories";
import { FormSheet } from "../form-sheet";
import { useAction } from "../frame";
import { T, Field, Button, useUI } from "../ui";

export default function RequestFormScreen() {
  const { id, category } = useLocalSearchParams();
  const { book, owner } = usePrayer();
  const request = book?.requests.find((item) => item.id === id);
  if (!book || (id && !request))
    return (
      <FormSheet title={id ? "Edit request" : "New request"}>
        <T>{book ? "Request unavailable." : "Opening request…"}</T>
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
  const { c, s } = useUI();
  const { book, edit, sync } = usePrayer();
  const [original] = useState(request);
  const [categoryAtOpen] = useState(initialCategory);
  const [title, setTitle] = useState(request?.title ?? "");
  const [details, setDetails] = useState(request?.details ?? "");
  const [name, setName] = useState(initialCategory?.name ?? "");
  const [categoryId, setCategoryId] = useState(initialCategory?.id);
  const [customCategory, setCustomCategory] = useState(false);
  const { act, error, busy } = useAction();
  const choices = book.categories.length
    ? book.categories
    : [{ name: "Personal" }, { name: "Family" }, { name: "Community" }];
  const options = choices.some((item) => item.name.toLowerCase() === "personal")
    ? choices
    : [{ name: "Personal" }, ...choices];

  async function save() {
    const trimmedTitle = title.trim();
    const trimmedDetails = details.trim() || null;
    if (!trimmedTitle) throw Error("Give your request a title.");
    const id = original?.id ?? randomUUID();
    const created_at = new Date().toISOString();
    await edit((old) => {
      if (original && !old.requests.some((row) => row.id === id))
        throw Error("This request is unavailable.");
      const fields = {};
      if (!original || trimmedTitle !== original.title)
        fields.title = trimmedTitle;
      if (!original || trimmedDetails !== (original.details || null))
        fields.details = trimmedDetails;

      let next = old;
      if (
        !original ||
        categoryId !== categoryAtOpen?.id ||
        name !== (categoryAtOpen?.name ?? "")
      ) {
        const categoryName = name.trim() || "Personal";
        let category =
          old.categories.find(
            (item) =>
              item.id === categoryId ||
              item.id === old.categoryIds?.[categoryId],
          ) ?? findCategory(old, categoryName);
        if (categoryId && !category)
          throw Error("That category is unavailable. Choose another category.");
        if (!category) {
          if (categoryName.length > 60)
            throw Error("New category names can be up to 60 characters.");
          category = { id: randomUUID(), name: categoryName, created_at };
          next = apply(next, 0, category);
        }
        fields.category_id = category.id;
      }

      return original
        ? Object.keys(fields).length
          ? apply(next, 1, { id, ...fields })
          : next
        : apply(next, 1, { id, ...fields, status: "active", created_at });
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    sync();
    if (original && router.canGoBack()) router.back();
    else router.replace({ pathname: "/prayer", params: { id } });
  }

  return (
    <FormSheet title={original ? "Edit request" : "New request"} busy={busy}>
      <Field
        label="Prayer request"
        placeholder="What are you praying for?"
        value={title}
        onChangeText={setTitle}
        maxLength={Math.max(120, original?.title.length ?? 0)}
      />
      <Field
        label="Details (optional)"
        multiline
        value={details}
        onChangeText={setDetails}
        maxLength={Math.max(2000, original?.details?.length ?? 0)}
      />
      <View style={{ gap: 6 }}>
        <T style={{ fontWeight: "600", color: c.text }}>Category</T>
        <View style={s.wrap}>
          {options.map((item) => (
            <Button
              key={item.id ?? item.name}
              quiet
              selected={!customCategory && (name || "Personal").toLowerCase() === item.name.toLowerCase()}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setCustomCategory(false);
                setName(item.name);
                setCategoryId(item.id);
              }}
            >
              {item.name}
            </Button>
          ))}
          <Button quiet selected={customCategory} onPress={() => {
            if (customCategory) return;
            void Haptics.selectionAsync().catch(() => {});
            setCustomCategory(true);
            setName("");
            setCategoryId(undefined);
          }}>
            New category
          </Button>
        </View>
        {customCategory && (
          <Field
            label="New category name"
            autoFocus
            placeholder="Category name"
            value={name}
            onChangeText={setName}
            maxLength={60}
          />
        )}
      </View>
      {error}
      <Button disabled={busy || !title.trim() || (customCategory && !name.trim())} onPress={() => act(save)}>
        {original ? "Save changes" : "Save request"}
      </Button>
    </FormSheet>
  );
}
