import React, { useMemo, useRef, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { usePrayer } from "../../../context";
import { usePrayerActions } from "../../../actions";
import { categoryColor } from "../../../categories";
import { requestStats } from "../../../prayer-stats";
import { lastPrayedLabel, plural, shortDate } from "../../../format";
import { useToday } from "../../../habits/use-insights";
import { fonts, radius, space } from "../../../design/tokens";
import { sectionLayout } from "../../../motion/layout";
import { useAppTheme } from "../../../theme";
import { Screen } from "../../../components/Screen";
import { Text } from "../../../components/Text";
import { Chip } from "../../../components/Chip";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";
import { HeaderButton } from "../../../components/HeaderButton";
import { SegmentedControl } from "../../../components/SegmentedControl";
import { RequestRow, RowGroup } from "../../../components/RequestRow";
import { EmptyState } from "../../../components/EmptyState";
import { Menu } from "../../../components/Menu";
import { Skeleton } from "../../../components/Skeleton";
import { Button } from "../../../components/Button";
import { useAI } from "../../../ai/use-ai";
import { searchInput } from "../../../ai/payloads";
import { AIConsent, AIErrorNote, AILabel } from "../../../ai/components";

const statuses = ["active", "answered", "archived"];
const sorts = [
  { value: "category", label: "By category" },
  { value: "due", label: "Least recently prayed" },
  { value: "newest", label: "Newest first" },
  { value: "most", label: "Most prayed" },
];

export default function Requests() {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const actions = usePrayerActions();
  const today = useToday();
  const params = useLocalSearchParams();
  const categoryParam =
    typeof params.category === "string" ? params.category : "";
  const filter =
    typeof params.status === "string" && statuses.includes(params.status)
      ? params.status
      : "active";
  const [sort, setSort] = useState("category");
  const [sorting, setSorting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const search = useRef(null);
  const ai = useAI();
  const [meaning, setMeaning] = useState(
    /** @type {{ query: string, ids: Set<string> | null, loading: boolean, error: string } | null} */ (
      null
    ),
  );
  const [consent, setConsent] = useState(false);

  const category = book?.categories.find(
    (item) =>
      item.id === categoryParam ||
      item.id === book.categoryIds?.[categoryParam],
  );
  const stats = useMemo(
    () => requestStats(book?.logs ?? [], today),
    [book, today],
  );
  const prayedToday = useMemo(
    () =>
      new Set(
        (book?.logs ?? [])
          .filter((log) => log.prayed_on === today)
          .map((log) => log.request_id),
      ),
    [book, today],
  );
  const pinned = new Set(book?.prayerQueue?.pinned ?? []);
  const counts = Object.fromEntries(
    statuses.map((status) => [
      status,
      (book?.requests ?? []).filter(
        (item) =>
          item.status === status &&
          (!category || item.category_id === category.id),
      ).length,
    ]),
  );

  const needle = query.trim().toLowerCase();
  const current = meaning?.query === query.trim() ? meaning : null;
  const related = current?.ids ?? null;
  const inView = (item) =>
    item.status === filter && (!category || item.category_id === category.id);

  async function searchByMeaning() {
    if (!ai.ready) {
      setConsent(true);
      return;
    }
    const wanted = query.trim();
    const { ids, input } = searchInput(book.requests.filter(inView), wanted);
    setMeaning({ query: wanted, ids: null, loading: true, error: "" });
    try {
      const { matches } = await ai.run("search", input);
      setMeaning({
        query: wanted,
        ids: new Set(matches.map((index) => ids[index])),
        loading: false,
        error: "",
      });
    } catch (error) {
      setMeaning({
        query: wanted,
        ids: null,
        loading: false,
        error: error.message || String(error),
      });
    }
  }

  const scriptureText = useMemo(() => {
    const map = new Map();
    for (const item of book?.scriptures ?? [])
      map.set(
        item.request_id,
        `${map.get(item.request_id) ?? ""} ${item.content} ${item.reference ?? ""}`.toLowerCase(),
      );
    return map;
  }, [book]);
  const rows = (book?.requests ?? [])
    .filter(
      (item) =>
        inView(item) &&
        (!needle ||
          (related
            ? related.has(item.id)
            : item.title.toLowerCase().includes(needle) ||
              (item.details ?? "").toLowerCase().includes(needle) ||
              (scriptureText.get(item.id) ?? "").includes(needle))),
    )
    .sort((a, b) => {
      if (sort === "due")
        return (
          (stats.get(a.id)?.last ?? "").localeCompare(
            stats.get(b.id)?.last ?? "",
          ) || a.created_at.localeCompare(b.created_at)
        );
      if (sort === "most")
        return (stats.get(b.id)?.count ?? 0) - (stats.get(a.id)?.count ?? 0);
      return b.created_at.localeCompare(a.created_at);
    });

  const grouped = sort === "category" && !category;
  const sections = grouped
    ? [
        ...(book?.categories ?? []).map((item) => ({
          key: item.id,
          title: item.name,
          color: categoryColor(item.color),
          rows: rows.filter((row) => row.category_id === item.id),
        })),
        {
          key: "none",
          title: "Uncategorized",
          color: colors.outline,
          rows: rows.filter(
            (row) =>
              !book?.categories.some((item) => item.id === row.category_id),
          ),
        },
      ].filter((section) => section.rows.length)
    : [{ key: "all", title: null, color: null, rows }];

  function meta(row) {
    const history = stats.get(row.id);
    if (row.status === "answered")
      return row.answered_at
        ? `Answered ${shortDate(row.answered_at.slice(0, 10), today)}`
        : "Answered";
    const times = history ? ` · ${plural(history.count, "time")}` : "";
    return lastPrayedLabel(history?.last, today) + times;
  }

  function colorFor(row) {
    const found = book.categories.find((item) => item.id === row.category_id);
    return found ? categoryColor(found.color) : undefined;
  }

  function toggleSearch() {
    if (searching) {
      setQuery("");
      setSearching(false);
    } else {
      setSearching(true);
      setTimeout(() => search.current?.focus(), 60);
    }
  }

  return (
    <Screen
      title="Requests"
      headerRight={
        <>
          <HeaderButton
            icon={searching ? "close" : "search"}
            label={searching ? "Close search" : "Search requests"}
            onPress={toggleSearch}
          />
          <HeaderButton
            icon="add"
            label="New request"
            testID="requests-new"
            onPress={() =>
              router.push({
                pathname: "/new",
                params: category ? { category: category.id } : {},
              })
            }
          />
        </>
      }
    >
      {searching && (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(120)}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              paddingHorizontal: space.md,
              minHeight: 46,
              borderRadius: radius.md,
              backgroundColor: colors.sunken,
            }}
          >
            <Icon name="search" size={18} color="subtle" />
            <TextInput
              ref={search}
              value={query}
              onChangeText={setQuery}
              placeholder="Search titles, details and scripture"
              placeholderTextColor={colors.subtle}
              accessibilityLabel="Search requests"
              returnKeyType="search"
              autoCorrect={false}
              style={{
                flex: 1,
                color: colors.text,
                fontFamily: fonts.sans,
                fontSize: 16,
                minHeight: 44,
              }}
            />
            {!!query && (
              <IconButton
                icon="close"
                label="Clear search"
                size={32}
                onPress={() => setQuery("")}
              />
            )}
          </View>
          {needle.length >= 3 && ai.status !== "unavailable" && (
            <View style={{ gap: space.sm, paddingTop: space.sm }}>
              {related ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <AILabel>Related by meaning</AILabel>
                  <Button
                    variant="tertiary"
                    size="sm"
                    onPress={() => setMeaning(null)}
                  >
                    Exact words
                  </Button>
                </View>
              ) : (
                <Button
                  variant="tertiary"
                  size="sm"
                  icon="sparkle"
                  loading={!!current?.loading}
                  onPress={searchByMeaning}
                  style={{ alignSelf: "flex-start" }}
                  testID="requests-search-meaning"
                >
                  Search by meaning
                </Button>
              )}
              <AIErrorNote message={current?.error} onRetry={searchByMeaning} />
              {consent && <AIConsent feature="Search your requests by meaning" />}
            </View>
          )}
        </Animated.View>
      )}

      <View style={{ gap: space.md }}>
        <SegmentedControl
          label="Status"
          value={filter}
          onChange={(value) => router.setParams({ status: value })}
          options={statuses.map((value) => ({
            value,
            label: value[0].toUpperCase() + value.slice(1),
            count: counts[value],
          }))}
        />
        {!!book?.categories.length && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ gap: space.sm, paddingHorizontal: 20 }}
          >
            <Chip
              selected={!category}
              onPress={() => router.setParams({ category: "" })}
              label="All categories"
            >
              All
            </Chip>
            {book.categories.map((item) => (
              <Chip
                key={item.id}
                selected={category?.id === item.id}
                dot={categoryColor(item.color)}
                label={`Category, ${item.name}`}
                onPress={() =>
                  router.setParams({
                    category: category?.id === item.id ? "" : item.id,
                  })
                }
              >
                {item.name}
              </Chip>
            ))}
            <Chip
              icon="edit"
              onPress={() => router.push("/categories")}
              label="Edit categories"
            >
              Edit
            </Chip>
          </ScrollView>
        )}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            variant="captionStrong"
            color="muted"
            accessibilityLiveRegion="polite"
          >
            {needle
              ? `${plural(rows.length, "result")}`
              : plural(rows.length, `${filter} request`)}
            {category ? ` in ${category.name}` : ""}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text variant="captionStrong" color="muted">
              {sorts.find((item) => item.value === sort).label}
            </Text>
            <IconButton
              icon="sort"
              label="Sort requests"
              size={36}
              onPress={() => setSorting(true)}
            />
          </View>
        </View>
      </View>

      {!book ? (
        <View style={{ gap: space.lg }}>
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} height={56} round={radius.md} />
          ))}
        </View>
      ) : rows.length ? (
        sections.map((section) => (
          <Animated.View
            key={section.key}
            layout={sectionLayout}
            style={{ gap: space.sm }}
          >
            {section.title && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.sm,
                  paddingHorizontal: space.xs,
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: section.color,
                  }}
                />
                <Text variant="overline" color="muted">
                  {section.title}
                </Text>
                <Text variant="caption" color="subtle">
                  {section.rows.length}
                </Text>
              </View>
            )}
            <RowGroup>
              {section.rows.map((row, index) => {
                const active = row.status === "active";
                return (
                  <RequestRow
                    key={row.id}
                    index={index}
                    divider={index > 0}
                    request={row}
                    color={colorFor(row)}
                    meta={meta(row)}
                    detail={row.details}
                    prayedToday={active && prayedToday.has(row.id)}
                    pinned={active && pinned.has(row.id)}
                    badge={filter === "active" ? null : row.status}
                    onPress={() =>
                      router.push({
                        pathname: "/(book)/(requests)/prayer",
                        params: { id: row.id },
                      })
                    }
                    onPrayed={
                      active ? () => actions.markPrayed(row) : undefined
                    }
                    onPin={
                      active
                        ? () => actions.togglePin(row, pinned.has(row.id))
                        : undefined
                    }
                    onArchive={
                      active
                        ? () => actions.setStatus(row, "archived")
                        : undefined
                    }
                  />
                );
              })}
            </RowGroup>
          </Animated.View>
        ))
      ) : needle ? (
        <EmptyState
          icon="search"
          title="Nothing found"
          body={
            related
              ? `No ${filter} requests relate to “${query.trim()}”.`
              : `No ${filter} requests match “${query.trim()}”.${ai.status !== "unavailable" && needle.length >= 3 ? " Try searching by meaning." : ""}`
          }
          compact
        />
      ) : filter === "answered" ? (
        <EmptyState
          icon="answered"
          title="Answered prayers live here"
          body="When God answers, mark the request as answered and it will be kept here to remember."
          compact
        />
      ) : filter === "archived" ? (
        <EmptyState
          icon="archive"
          title="Nothing archived"
          body="Requests you archive rest here, out of your daily list."
          compact
        />
      ) : (
        <EmptyState
          title={
            category
              ? `Nothing in ${category.name} yet`
              : "Start your prayer list"
          }
          body="Add the people and needs you’re carrying. Swipe right on any request when you’ve prayed."
          action="Add a request"
          actionIcon="add"
          onAction={() =>
            router.push({
              pathname: "/new",
              params: category ? { category: category.id } : {},
            })
          }
        />
      )}

      <Menu
        visible={sorting}
        onClose={() => setSorting(false)}
        title="Sort"
        top={170}
        items={sorts.map((item) => ({
          label: item.label,
          checked: item.value === sort,
          onPress: () => setSort(item.value),
        }))}
      />
    </Screen>
  );
}
