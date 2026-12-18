import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar as RNStatusBar,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { useKeepAwake } from "expo-keep-awake";
import { usePrayer } from "../context";
import { usePrefs } from "../prefs";
import { day, logSession } from "../book";
import { categoryColor } from "../categories";
import { selectPrayerQueue } from "../prayer-queue";
import { computeInsights } from "../habits/use-insights";
import { verseOfDay } from "../habits/verses";
import { plural } from "../format";
import { haptic } from "../motion/haptics";
import { nativeOnly } from "../motion/layout";
import { PrayerConfetti } from "../prayer-confetti";
import {
  fonts,
  gutter,
  maxContentWidth,
  radius,
  space,
} from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { IconButton } from "../components/IconButton";
import { ArchMark } from "../components/ArchMark";
import { usePrayPrompts } from "../ai/pray-prompts";
import { AILabel } from "../ai/components";
import { ProgressRing } from "../components/ProgressRing";
import { WeekStrip } from "../components/Habit";
import { Menu } from "../components/Menu";

const prompts = [
  "Bring it to God in your own words.",
  "Thank Him for what He has already done.",
  "Ask boldly, then pause and listen.",
  "Pray for the people at the centre of this.",
  "Hand it over. You don’t have to carry it alone.",
];

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export default function Pray() {
  const { id } = useLocalSearchParams();
  const { book } = usePrayer();
  const { prefs } = usePrefs();
  const [stage, setStage] = useState(
    (
      prefs.breathIntro ? "intro" : "pray" as "intro" | "pray" | "done"
    ),
  );
  const [results, setResults] = useState(
    ([] as { id: string, minutes: number }[]),
  );
  const [startedAt] = useState(() => Date.now());

  // Fix the list once the book is ready so it doesn't shift while praying.
  const [list, setList] = useState(() => (book ? buildList(book, id) : null));
  if (!list && book) setList(buildList(book, id));

  return (
    <FocusShell>
      {stage === "intro" && <BreathIntro onDone={() => setStage("pray")} />}
      {stage === "pray" && !list && (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ArchMark size={72} glow />
        </View>
      )}
      {stage === "pray" &&
        list &&
        (list.length ? (
          <Session
            list={list}
            onFinish={(done) => {
              setResults(done);
              setStage("done");
            }}
          />
        ) : (
          <Nothing />
        ))}
      {stage === "done" && <Summary results={results} startedAt={startedAt} />}
    </FocusShell>
  );
}

/** Today's remaining requests in queue order, or one request by id. */
function buildList(book, id) {
  if (typeof id === "string")
    return book.requests.filter((item) => item.id === id);
  const today = day();
  const queue = selectPrayerQueue(book, today);
  const remaining = book.requests.filter(
    (item) =>
      item.status === "active" &&
      !book.logs.some(
        (log) => log.request_id === item.id && log.prayed_on === today,
      ),
  );
  const ordered = queue.suggestions.map((entry) => entry.request);
  const rest = remaining.filter(
    (item) => !ordered.some((entry) => entry.id === item.id),
  );
  const all = [...ordered, ...rest];
  return all.length
    ? all
    : book.requests.filter((item) => item.status === "active");
}

function FocusShell({ children }) {
  const { colors } = useAppTheme();
  // The screen stays on while praying, especially with a quiet timer.
  useKeepAwake("pray");
  // This screen is a full-screen modal. A <SafeAreaView> can measure its
  // insets as 0 while the modal fades in, which slides the buttons under the
  // status bar. The hook re-renders when the real insets arrive, and the floor
  // keeps the buttons clear of the clock even if the first reading is wrong.
  const insets = useSafeAreaInsets();
  const topFloor =
    Platform.OS === "ios" ? 47 : (RNStatusBar.currentHeight ?? 24);
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.featured,
        paddingTop: Math.max(insets.top, topFloor),
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <StatusBar style="light" />
      {children}
    </View>
  );
}

function BreathIntro({ onDone }) {
  const { colors } = useAppTheme();
  const { update } = usePrefs();
  const scale = useSharedValue(0.6);
  const [phase, setPhase] = useState("Be still");
  const [breath, setBreath] = useState(0);
  const total = 3;

  useEffect(() => {
    scale.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.6, { duration: 3500, easing: Easing.inOut(Easing.sin) }),
        ),
        total,
      ),
    );
    const timers = [];
    timers.push(setTimeout(() => setPhase("Breathe in"), 300));
    for (let index = 0; index < total; index++) {
      const start = index * 7000;
      timers.push(
        setTimeout(() => {
          setPhase("Breathe in");
          setBreath(index + 1);
          haptic.soft();
        }, start + 100),
      );
      timers.push(
        setTimeout(() => {
          setPhase("Breathe out");
          haptic.soft();
        }, start + 3600),
      );
    }
    timers.push(setTimeout(onDone, total * 7000 + 200));
    return () => timers.forEach(clearTimeout);
  }, [onDone, scale]);

  const circle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: 0.35 + 0.4 * scale.value,
  }));

  return (
    <Animated.View
      entering={FadeIn.duration(500)}
      exiting={FadeOut.duration(300)}
      style={{ flex: 1 }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          padding: space.md,
        }}
      >
        <IconButton
          icon="close"
          label="Close"
          variant="onFeatured"
          onPress={close}
        />
        <Button
          variant="onFeatured"
          size="sm"
          onPress={onDone}
          style={{ borderRadius: radius.pill }}
        >
          Skip
        </Button>
      </View>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: space.xxxl,
        }}
      >
        <View
          style={{
            width: 240,
            height: 240,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Animated.View
            style={[
              {
                position: "absolute",
                width: 240,
                height: 240,
                borderRadius: 120,
                backgroundColor: "rgba(241,204,136,0.16)",
                borderWidth: 1,
                borderColor: colors.featuredAccent,
              },
              circle,
            ]}
          />
          <ArchMark size={96} draw glow />
        </View>
        <View
          style={{ alignItems: "center", gap: space.sm }}
          accessibilityLiveRegion="polite"
        >
          <Text variant="display" color="onFeatured">
            {phase}
          </Text>
          <Text variant="callout" color="featuredMuted">
            {breath
              ? `Breath ${breath} of ${total}`
              : "A moment to quiet your heart"}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          update({ breathIntro: false });
          onDone();
        }}
        style={{
          alignSelf: "center",
          padding: space.lg,
          marginBottom: space.lg,
        }}
      >
        <Text variant="caption" color="featuredMuted">
          Don’t show this before praying
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function Session({ list, onFinish }) {
  const { colors } = useAppTheme();
  const { book, edit, sync } = usePrayer();
  const { prefs, update } = usePrefs();
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(
    ([] as { id: string, minutes: number }[]),
  );
  const [note, setNote] = useState("");
  const [noting, setNoting] = useState(false);
  const [burst, setBurst] = useState(0);
  const [timerMenu, setTimerMenu] = useState(false);
  const pageStart = useRef(0);
  useEffect(() => {
    pageStart.current = Date.now();
  }, []);
  const guided = usePrayPrompts(list);
  const request = list[index];
  const guide = guided[request.id];
  const category = book.categories.find(
    (item) => item.id === request.category_id,
  );
  const scripture = (book.scriptures ?? [])
    .filter((item) => item.request_id === request.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  function advance(nextDone) {
    setNote("");
    setNoting(false);
    pageStart.current = Date.now();
    if (index + 1 >= list.length) onFinish(nextDone);
    else setIndex(index + 1);
  }

  async function amen() {
    const seconds = (Date.now() - pageStart.current) / 1000;
    const minutes = seconds >= 45 ? Math.max(1, Math.round(seconds / 60)) : 0;
    const now = new Date();
    await edit((current) =>
      logSession(
        current,
        request.id,
        {
          prayed_on: day(now),
          prayed_at: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
          duration_minutes: minutes || null,
          note: note.trim() || null,
        },
        randomUUID,
      ),
    );
    sync();
    haptic.success();
    setBurst((value) => value + 1);
    const nextDone = [...done, { id: request.id, minutes }];
    setDone(nextDone);
    setTimeout(() => advance(nextDone), 650);
  }

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          paddingHorizontal: space.md,
          paddingTop: space.sm,
        }}
      >
        <IconButton
          icon="close"
          label="End prayer time"
          variant="onFeatured"
          onPress={() => (done.length ? onFinish(done) : close())}
        />
        <View
          style={{ flex: 1, flexDirection: "row", gap: 4 }}
          accessibilityLabel={`Request ${index + 1} of ${list.length}`}
        >
          {list.map((item, position) => (
            <View
              key={item.id}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 2,
                backgroundColor:
                  position < index
                    ? colors.featuredAccent
                    : position === index
                      ? colors.onFeatured
                      : "rgba(255,255,255,0.2)",
              }}
            />
          ))}
        </View>
        <QuietTimer
          minutes={prefs.focusMinutes}
          onPress={() => setTimerMenu(true)}
        />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: gutter + 4,
          paddingVertical: space.xxl,
          width: "100%",
          maxWidth: maxContentWidth,
          alignSelf: "center",
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          key={request.id}
          entering={nativeOnly(
            SlideInRight.springify().duration(520).dampingRatio(0.9),
          )}
          exiting={nativeOnly(SlideOutLeft.duration(240))}
          style={{ gap: space.lg }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
            }}
          >
            {category && (
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: categoryColor(category.color),
                }}
              />
            )}
            <Text variant="overline" color="featuredAccent">
              {category?.name ?? "Prayer"}
            </Text>
          </View>
          <Text variant="hero" color="onFeatured" accessibilityRole="header">
            {request.title}
          </Text>
          {!!request.details && (
            <Text variant="bodyLarge" color="featuredMuted">
              {request.details}
            </Text>
          )}
          {scripture && (
            <View
              style={{
                borderLeftWidth: 2,
                borderLeftColor: colors.featuredAccent,
                paddingLeft: space.lg,
                gap: space.xs,
              }}
            >
              <Text variant="scripture" color="onFeatured">
                {scripture.content}
              </Text>
              {!!scripture.reference && (
                <Text variant="captionStrong" color="featuredAccent">
                  {scripture.reference}
                </Text>
              )}
            </View>
          )}
          <Animated.View
            key={guide ? "guided" : "general"}
            entering={FadeInDown.delay(guide ? 150 : 500).duration(500)}
            style={{ gap: space.xs }}
          >
            {!!guide && <AILabel onFeatured>A prompt for this request</AILabel>}
            <Text
              variant="callout"
              color="featuredMuted"
              style={{ fontFamily: fonts.serifItalic, fontSize: 17 }}
            >
              {guide || prompts[(index + list.length) % prompts.length]}
            </Text>
          </Animated.View>
          {noting ? (
            <TextInput
              autoFocus
              multiline
              value={note}
              onChangeText={setNote}
              placeholder="What’s on your heart, or what you sensed…"
              placeholderTextColor="rgba(255,255,255,0.45)"
              accessibilityLabel="Prayer note"
              keyboardAppearance="dark"
              maxLength={500}
              style={{
                minHeight: 96,
                padding: space.lg,
                borderRadius: radius.md,
                backgroundColor: "rgba(255,255,255,0.08)",
                color: colors.onFeatured,
                fontFamily: fonts.sans,
                fontSize: 16,
                lineHeight: 23,
                textAlignVertical: "top",
              }}
            />
          ) : (
            <Button
              variant="onFeatured"
              size="sm"
              icon="note"
              onPress={() => setNoting(true)}
              style={{ borderRadius: radius.pill }}
            >
              Add a note
            </Button>
          )}
        </Animated.View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: gutter,
          paddingBottom: space.lg,
          gap: space.sm,
          width: "100%",
          maxWidth: maxContentWidth,
          alignSelf: "center",
        }}
      >
        <Button
          variant="featured"
          icon="check"
          haptic={null}
          block
          onPress={amen}
          testID="pray-amen"
        >
          Amen
        </Button>
        <Button
          variant="tertiary"
          size="sm"
          style={{ alignSelf: "center" }}
          onPress={() => advance(done)}
        >
          <Text variant="label" color="featuredMuted">
            {index + 1 >= list.length ? "Finish" : "Skip to next"}
          </Text>
        </Button>
      </View>
      {burst > 0 && <PrayerConfetti key={burst} medallion={false} />}
      <Menu
        visible={timerMenu}
        onClose={() => setTimerMenu(false)}
        title="Quiet timer"
        items={[0, 2, 5, 10].map((value) => ({
          label: value ? `${value} minutes` : "Off",
          checked: prefs.focusMinutes === value,
          onPress: () => update({ focusMinutes: value }),
        }))}
      />
    </View>
  );
}

function QuietTimer({ minutes, onPress }) {
  const { colors } = useAppTheme();
  const [elapsed, setElapsed] = useState(0);
  const [started] = useState(() => Date.now());
  const finished = useRef(false);
  useEffect(() => {
    finished.current = false;
    const timer = setInterval(
      () => setElapsed((Date.now() - started) / 1000),
      1000,
    );
    return () => clearInterval(timer);
  }, [started, minutes]);
  const total = minutes * 60;
  const left = Math.max(0, total - elapsed);
  useEffect(() => {
    if (total && left === 0 && !finished.current) {
      finished.current = true;
      haptic.soft();
      setTimeout(haptic.soft, 400);
    }
  }, [left, total]);
  if (!minutes)
    return (
      <IconButton
        icon="timer"
        label="Set a quiet timer"
        variant="onFeatured"
        onPress={onPress}
      />
    );
  const label = left
    ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`
    : "Done";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Quiet timer, ${label} left`}
      onPress={onPress}
    >
      <ProgressRing
        value={total ? elapsed / total : 0}
        size={44}
        stroke={3}
        color={colors.featuredAccent}
        track="rgba(255,255,255,0.15)"
        animateFromZero={false}
      >
        <Text
          variant="caption"
          color="onFeatured"
          style={{ fontSize: 11, fontVariant: ["tabular-nums"] }}
        >
          {label}
        </Text>
      </ProgressRing>
    </Pressable>
  );
}

function Summary({ results, startedAt }) {
  const { colors } = useAppTheme();
  const { book } = usePrayer();
  const { prefs } = usePrefs();
  const today = day();
  const insights = useMemo(
    () => computeInsights(book, today, prefs.weeklyGoal),
    [book, today, prefs.weeklyGoal],
  );
  const [endedAt] = useState(() => Date.now());
  const minutes = Math.max(
    results.reduce((sum, item) => sum + item.minutes, 0),
    Math.round((endedAt - startedAt) / 60000),
  );
  const verse = verseOfDay(today);
  useEffect(() => {
    if (results.length) haptic.celebrate();
  }, [results.length]);
  return (
    <Animated.View entering={FadeIn.duration(500)} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: gutter + 4,
          gap: space.xl,
          width: "100%",
          maxWidth: maxContentWidth,
          alignSelf: "center",
        }}
      >
        <View style={{ alignItems: "center", gap: space.md }}>
          <ArchMark size={104} draw glow />
          <Text
            variant="hero"
            color="onFeatured"
            align="center"
            accessibilityRole="header"
          >
            {results.length ? "Amen." : "Come back anytime"}
          </Text>
          <Text variant="bodyLarge" color="featuredMuted" align="center">
            {results.length
              ? `You prayed for ${plural(results.length, "request")}${minutes ? ` in ${plural(minutes, "minute")}` : ""}.`
              : "Nothing was logged this time, and that’s all right."}
          </Text>
        </View>
        {results.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(300).duration(400)}
            style={{
              padding: space.xl,
              gap: space.lg,
              borderRadius: radius.lg,
              backgroundColor: "rgba(255,255,255,0.06)",
              borderWidth: 1,
              borderColor: colors.featuredOutline,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
              }}
            >
              <Icon
                name="flame"
                size={28}
                color={colors.featuredAccent}
                filled
              />
              <View style={{ flex: 1 }}>
                <Text variant="title" color="onFeatured">
                  {plural(insights.streak.count, "day")} in a row
                </Text>
                <Text variant="caption" color="featuredMuted">
                  {insights.week.count} of {insights.week.goal} days this week
                </Text>
              </View>
            </View>
            <WeekStrip days={insights.week.days} onDark />
          </Animated.View>
        )}
        <Animated.View
          entering={FadeInDown.delay(500).duration(400)}
          style={{ gap: space.sm, alignItems: "center" }}
        >
          <Text variant="scripture" color="onFeatured" align="center">
            “{verse.text}”
          </Text>
          <Text variant="captionStrong" color="featuredAccent">
            {verse.reference}
          </Text>
        </Animated.View>
      </ScrollView>
      <View
        style={{
          padding: gutter,
          width: "100%",
          maxWidth: maxContentWidth,
          alignSelf: "center",
        }}
      >
        <Button variant="featured" block onPress={close} testID="pray-done">
          Done
        </Button>
      </View>
    </Animated.View>
  );
}

function Nothing() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: space.xxl,
        gap: space.lg,
      }}
    >
      <ArchMark size={88} draw glow />
      <Text variant="title" color="onFeatured" align="center">
        Nothing to pray through yet
      </Text>
      <Text variant="callout" color="featuredMuted" align="center">
        Add a request first, then come back here to pray.
      </Text>
      <Button
        variant="featured"
        icon="add"
        style={{ alignSelf: "center" }}
        onPress={() => {
          close();
          setTimeout(() => router.push("/new"), 250);
        }}
      >
        Add a request
      </Button>
    </View>
  );
}
