import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Frame } from "../frame";
import { usePrayer } from "../context";
import { categoryColor } from "../categories";
import { Button, T, useUI } from "../ui";

export default function Categories() {
  const { s } = useUI();
  const { book } = usePrayer();
  const counts = new Map();
  for (const request of book?.requests ?? [])
    counts.set(request.category_id, (counts.get(request.category_id) ?? 0) + 1);

  return (
    <Frame back>
      <T style={s.title}>Categories</T>
      <Button onPress={() => router.push("/category")} disabled={!book}>
        New category
      </Button>
      {book && !book.categories.length && (
        <T>Create a category to group related prayer requests.</T>
      )}
      {book?.categories.map((category) => {
        const count = counts.get(category.id) ?? 0;
        return (
          <View key={category.id} style={{ gap: 9 }}>
            <View style={s.rule} />
            <View style={s.row}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: categoryColor(category.color),
                }}
              />
              <T style={[s.heading, { flex: 1 }]}>{category.name}</T>
            </View>
            {!!category.description && <T>{category.description}</T>}
            <T>
              {count} {count === 1 ? "request" : "requests"}
            </T>
            <View style={s.wrap}>
              <Button
                quiet
                label={`View requests in ${category.name}`}
                onPress={() =>
                  router.dismissTo({
                    pathname: "/requests",
                    params: { category: category.id, status: "all" },
                  })
                }
              >
                View requests
              </Button>
              <Button
                quiet
                label={`Edit ${category.name}`}
                onPress={() =>
                  router.push({
                    pathname: "/category",
                    params: { id: category.id },
                  })
                }
              >
                Edit category
              </Button>
            </View>
          </View>
        );
      })}
    </Frame>
  );
}
