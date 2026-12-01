import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { usePrayer } from "../context";
import { categoryColor } from "../categories";
import { plural } from "../format";
import { space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Screen } from "../components/Screen";
import { Text } from "../components/Text";
import { HeaderButton } from "../components/HeaderButton";
import { IconButton } from "../components/IconButton";
import { PressableScale } from "../components/PressableScale";
import { RowGroup } from "../components/RequestRow";
import { EmptyState } from "../components/EmptyState";

export default function Categories() {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const counts = new Map();
  for (const request of book?.requests ?? []) {
    if (request.status !== "active") continue;
    counts.set(request.category_id, (counts.get(request.category_id) ?? 0) + 1);
  }

  return (
    <Screen
      back
      title="Categories"
      subtitle="Group the people and needs you pray for."
      headerRight={
        <HeaderButton
          icon="add"
          label="New category"
          onPress={() => router.push("/category")}
        />
      }
    >
      {book && !book.categories.length ? (
        <EmptyState
          icon="book"
          title="No categories yet"
          body="Categories keep your list tidy: family, friends, work, church, the nation."
          action="Create a category"
          actionIcon="add"
          onAction={() => router.push("/category")}
        />
      ) : (
        <RowGroup>
          {(book?.categories ?? []).map((category, index) => {
            const count = counts.get(category.id) ?? 0;
            return (
              <View
                key={category.id}
                style={
                  index > 0
                    ? { borderTopWidth: 1, borderTopColor: colors.divider }
                    : undefined
                }
              >
                <PressableScale
                  haptic="tap"
                  scaleTo={0.985}
                  accessibilityLabel={`${category.name}, ${plural(count, "active request")}. Shows its requests.`}
                  onPress={() =>
                    router.dismissTo({
                      pathname: "/requests",
                      params: { category: category.id },
                    })
                  }
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: space.md,
                    paddingLeft: space.lg,
                    paddingRight: space.xs,
                    paddingVertical: space.md,
                    minHeight: 64,
                    backgroundColor: pressed ? colors.pressed : colors.surface,
                  })}
                >
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: categoryColor(category.color),
                    }}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="bodyStrong">{category.name}</Text>
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      {[plural(count, "active request"), category.description]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                  <IconButton
                    icon="edit"
                    label={`Edit ${category.name}`}
                    color="muted"
                    onPress={() =>
                      router.push({
                        pathname: "/category",
                        params: { id: category.id },
                      })
                    }
                  />
                </PressableScale>
              </View>
            );
          })}
        </RowGroup>
      )}
    </Screen>
  );
}
