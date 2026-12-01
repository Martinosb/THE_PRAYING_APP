import React, { useState } from "react";
import { View, Pressable, ScrollView } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Frame } from "../../../frame";
import { usePrayer } from "../../../context";
import { T, Button, useUI } from "../../../ui";
import { categoryColor } from "../../../categories";
import { formatPrayerDate, requestStats } from "../../../prayer-stats";
const statuses = ["active", "answered", "archived", "all"];
const statusLabel = (value) =>
  value === "all" ? "All statuses" : value[0].toUpperCase() + value.slice(1);
export default function Requests() {
  const { c, s } = useUI();
  const { book } = usePrayer();
  const { category: categoryParam, status } = useLocalSearchParams();
  const categoryId = typeof categoryParam === "string" ? categoryParam : "";
  const filter =
    typeof status === "string" && statuses.includes(status) ? status : "active";
  const [choosingStatus, setChoosingStatus] = useState(false);
  const category = book?.categories.find(
    (item) =>
      item.id === categoryId || item.id === book.categoryIds?.[categoryId],
  );
  const stats = requestStats(book?.logs ?? []);
  const rows =
    book?.requests
      .filter(
        (r) =>
          (filter === "all" || r.status === filter) &&
          (!category || r.category_id === category.id),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at)) || [];
  return (
    <Frame tab="Requests">
      <T style={s.title}>Requests</T>
      <View style={s.wrap}>
        <Button
          onPress={() =>
            router.push({
              pathname: "/new",
              params: category ? { category: category.id } : {},
            })
          }
        >
          ＋ New request
        </Button>
        <Button quiet onPress={() => router.push("/categories")}>
          Manage categories
        </Button>
      </View>
      {!!book?.categories.length && (
        <View style={{ gap: 8 }}>
          <T style={s.kicker}>CATEGORIES</T>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {[{ id: null, name: "All" }, ...book.categories].map((item) => {
              const selected = (category?.id ?? null) === item.id;
              return (
                <Button
                  key={item.id ?? "all"}
                  label={item.id ? `Category, ${item.name}` : "All categories"}
                  quiet={!selected}
                  selected={selected}
                  onPress={() => router.setParams({ category: item.id ?? "" })}
                >
                  {item.name}
                </Button>
              );
            })}
          </ScrollView>
        </View>
      )}
      <View
        style={{
          borderBottomWidth: 1,
          borderColor: c.divider,
          paddingBottom: 4,
        }}
      >
        <View
          style={[s.row, { justifyContent: "space-between", flexWrap: "wrap" }]}
        >
          <T>
            {rows.length} {rows.length === 1 ? "request" : "requests"}
          </T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Status, ${filter}`}
            accessibilityState={{ expanded: choosingStatus }}
            onPress={() => setChoosingStatus((v) => !v)}
            style={{
              minHeight: 48,
              justifyContent: "center",
              paddingHorizontal: 8,
            }}
          >
            <T>
              Status · {statusLabel(filter)} {choosingStatus ? "▴" : "▾"}
            </T>
          </Pressable>
        </View>
        {choosingStatus && (
          <View style={s.wrap}>
            {statuses.map((value) => (
              <Button
                key={value}
                quiet
                selected={value === filter}
                onPress={() => {
                  router.setParams({ status: value });
                  setChoosingStatus(false);
                }}
              >
                {statusLabel(value)}
              </Button>
            ))}
          </View>
        )}
      </View>
      {book?.categories.map((cat) => {
        const items = rows.filter((r) => r.category_id === cat.id);
        return (
          items.length > 0 && (
            <View key={cat.id} style={{ gap: 2 }}>
              {!category && <T style={s.kicker}>{cat.name.toUpperCase()}</T>}
              {items.map((row) => {
                const history = stats.get(row.id);
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={row.id}
                    onPress={() =>
                      router.push({
                        pathname: "/(book)/(requests)/prayer",
                        params: { id: row.id },
                      })
                    }
                    style={{
                      borderBottomWidth: 1,
                      borderColor: c.divider,
                      paddingVertical: 14,
                    }}
                  >
                    <View style={[s.row, { justifyContent: "space-between" }]}>
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: categoryColor(cat.color),
                        }}
                      />
                      <T style={[s.heading, { flex: 1 }]}>{row.title}</T>
                      <T accessible={false} style={{ fontSize: 22 }}>
                        ›
                      </T>
                    </View>
                    {!!row.details && <T numberOfLines={1}>{row.details}</T>}
                    <T style={{ fontSize: 14 }}>
                      {filter === "all" ? statusLabel(row.status) + " · " : ""}
                      {history
                        ? `${history.count} logged · Last prayed ${formatPrayerDate(history.last)}`
                        : "Never prayed"}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          )
        );
      })}
      {book && !rows.length && (
        <T>
          {category
            ? `No ${filter === "all" ? "" : filter + " "}requests in ${category.name}.`
            : filter === "answered"
              ? "Prayers you mark answered will appear here."
              : filter === "archived"
                ? "Archived requests will appear here."
                : "Add a request to start your prayer list."}
        </T>
      )}
    </Frame>
  );
}
