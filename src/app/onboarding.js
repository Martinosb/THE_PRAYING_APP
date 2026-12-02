import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { randomUUID } from "expo-crypto";
import { usePrayer } from "../context";
import { usePrefs } from "../prefs";
import { apply } from "../book";
import { categoryPresets, findCategory } from "../categories";
import { requestReminderPermission, remindersSupported } from "../reminders";
import { haptic } from "../motion/haptics";
import { nativeOnly } from "../motion/layout";
import { gutter, maxContentWidth, radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Text } from "../components/Text";
import { Button } from "../components/Button";
import { Field } from "../components/Field";
import { Chip } from "../components/Chip";
import { Icon } from "../components/Icon";
import { IconButton } from "../components/IconButton";
import { ArchMark } from "../components/ArchMark";

const steps = ["welcome", "name", "categories", "request", "rhythm", "ready"];
const times = [
  { id: "morning", label: "Morning", time: "07:00", icon: "sun" },
  { id: "midday", label: "Midday", time: "12:30", icon: "light" },
  { id: "evening", label: "Evening", time: "21:00", icon: "dark" },
];

export default function Onboarding() {
  const { colors, scheme } = useAppTheme();
  const { book, edit, sync } = usePrayer();
  const { prefs, update } = usePrefs();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(prefs.name);
  const [chosen, setChosen] = useState(/** @type {string[]} */ ([]));
  const [title, setTitle] = useState("");
  const [requestCategory, setRequestCategory] = useState(
    /** @type {string | null} */ (null),
  );
  const [slots, setSlots] = useState(/** @type {string[]} */ (["morning"]));
  const [goal, setGoal] = useState(prefs.weeklyGoal);
  const [createdId, setCreatedId] = useState(
    /** @type {string | null} */ (null),
  );
  const [busy, setBusy] = useState(false);
  const current = steps[step];
  const existing = !!book?.requests.length;

  function next() {
    haptic.tap();
    setStep((value) => Math.min(steps.length - 1, value + 1));
  }
  function back() {
    haptic.tap();
    setStep((value) => Math.max(0, value - 1));
  }

  async function saveRequest() {
    const text = title.trim();
    setBusy(true);
    try {
      let id = null;
      await edit((old) => {
        let book = old;
        const created_at = new Date().toISOString();
        const ids = new Map();
        for (const name of chosen) {
          const found = findCategory(book, name);
          if (found) {
            ids.set(name, found.id);
            continue;
          }
          const preset = categoryPresets.find((item) => item.name === name);
          const category = {
            id: randomUUID(),
            name,
            color: preset?.color ?? null,
            description: preset?.description ?? null,
            created_at,
          };
          ids.set(name, category.id);
          book = apply(book, 0, category);
        }
        if (!text) return book;
        const categoryName = requestCategory ?? chosen[0] ?? "Personal";
        let categoryId =
          ids.get(categoryName) ?? findCategory(book, categoryName)?.id;
        if (!categoryId) {
          const category = { id: randomUUID(), name: categoryName, created_at };
          categoryId = category.id;
          book = apply(book, 0, category);
        }
        id = randomUUID();
        return apply(book, 1, {
          id,
          title: text,
          details: null,
          category_id: categoryId,
          status: "active",
          created_at,
        });
      });
      setCreatedId(id);
      sync();
      next();
    } finally {
      setBusy(false);
    }
  }

  async function saveRhythm(remind) {
    setBusy(true);
    let reminders = prefs.reminders;
    if (remind && slots.length) {
      const granted = await requestReminderPermission().catch(() => false);
      reminders = times
        .filter((item) => slots.includes(item.id))
        .map((item) => ({ id: item.id, time: item.time, enabled: granted }));
    }
    update({ weeklyGoal: goal, reminders });
    setBusy(false);
    next();
  }

  function finish(pray) {
    haptic.success();
    update({ onboarded: true, name: name.trim() });
    if (pray && createdId)
      setTimeout(
        () => router.push({ pathname: "/pray", params: { id: createdId } }),
        450,
      );
  }

  const dark = current === "welcome" || current === "ready";
  const background = dark ? colors.featured : colors.canvas;

  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <StatusBar style={dark || scheme === "dark" ? "light" : "dark"} />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {step > 0 && step < steps.length - 1 && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
                paddingHorizontal: space.md,
                minHeight: 52,
              }}
            >
              <IconButton icon="back" label="Back" onPress={back} />
              <View
                style={{
                  flex: 1,
                  flexDirection: "row",
                  gap: 6,
                  justifyContent: "center",
                }}
                accessibilityLabel={`Step ${step} of ${steps.length - 2}`}
              >
                {steps.slice(1, -1).map((item, index) => (
                  <View
                    key={item}
                    style={{
                      width: index + 1 === step ? 22 : 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor:
                        index + 1 <= step ? colors.accent : colors.outline,
                    }}
                  />
                ))}
              </View>
              <View style={{ width: 44 }} />
            </View>
          )}
          <Animated.View
            key={current}
            entering={
              nativeOnly(
                SlideInRight.springify().duration(480).dampingRatio(0.92),
              ) ?? FadeIn.duration(240)
            }
            exiting={
              nativeOnly(SlideOutLeft.duration(200)) ?? FadeOut.duration(1)
            }
            style={{ flex: 1 }}
          >
            {current === "welcome" && (
              <Welcome
                onStart={next}
                existing={existing}
                onSkip={() => finish(false)}
              />
            )}
            {current === "name" && (
              <Step
                title="What should we call you?"
                body="Today will greet you by name. You can change it any time."
                footer={
                  <>
                    <Button block onPress={next} testID="onboarding-continue">
                      {name.trim() ? "Continue" : "Skip"}
                    </Button>
                  </>
                }
              >
                <Field
                  large
                  autoFocus
                  placeholder="Your first name"
                  accessibilityLabel="Your name"
                  value={name}
                  onChangeText={setName}
                  maxLength={40}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={next}
                />
              </Step>
            )}
            {current === "categories" && (
              <Step
                title="Who and what do you pray for?"
                body="Pick a few to organise your list. You can add your own later."
                footer={
                  <Button block onPress={next} testID="onboarding-continue">
                    {chosen.length
                      ? `Continue with ${chosen.length}`
                      : "Skip for now"}
                  </Button>
                }
              >
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: space.sm,
                  }}
                >
                  {categoryPresets.map((preset) => {
                    const selected = chosen.includes(preset.name);
                    return (
                      <Chip
                        key={preset.name}
                        size="lg"
                        dot={preset.color}
                        selected={selected}
                        onPress={() =>
                          setChosen((value) =>
                            selected
                              ? value.filter((item) => item !== preset.name)
                              : [...value, preset.name],
                          )
                        }
                      >
                        {preset.name}
                      </Chip>
                    );
                  })}
                </View>
              </Step>
            )}
            {current === "request" && (
              <Step
                title="What’s on your heart today?"
                body="Start with one person or need. Each day the app brings one to the top, so nothing is forgotten."
                footer={
                  <Button
                    block
                    loading={busy}
                    onPress={saveRequest}
                    testID="onboarding-continue"
                  >
                    {title.trim() ? "Add to my prayers" : "Skip for now"}
                  </Button>
                }
              >
                <Field
                  large
                  multiline
                  autoFocus
                  placeholder="e.g. Peace at home, my exams, Grandma’s recovery"
                  accessibilityLabel="Your first prayer request"
                  value={title}
                  onChangeText={setTitle}
                  maxLength={120}
                  testID="onboarding-request"
                />
                {chosen.length > 1 && !!title.trim() && (
                  <Animated.View
                    entering={FadeIn.duration(200)}
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: space.sm,
                    }}
                  >
                    {chosen.map((item) => (
                      <Chip
                        key={item}
                        dot={
                          categoryPresets.find((preset) => preset.name === item)
                            ?.color
                        }
                        selected={(requestCategory ?? chosen[0]) === item}
                        onPress={() => setRequestCategory(item)}
                      >
                        {item}
                      </Chip>
                    ))}
                  </Animated.View>
                )}
              </Step>
            )}
            {current === "rhythm" && (
              <Step
                title="Build a gentle rhythm"
                body="A reminder at the right moment makes prayer a habit. We’ll only nudge you when you choose."
                footer={
                  <View style={{ gap: space.sm }}>
                    <Button
                      block
                      icon={remindersSupported ? "bell" : undefined}
                      loading={busy}
                      onPress={() => saveRhythm(remindersSupported)}
                      testID="onboarding-continue"
                    >
                      {remindersSupported && slots.length
                        ? "Remind me"
                        : "Continue"}
                    </Button>
                    {remindersSupported && (
                      <Button
                        variant="tertiary"
                        block
                        onPress={() => saveRhythm(false)}
                      >
                        Not now
                      </Button>
                    )}
                  </View>
                }
              >
                {remindersSupported && (
                  <View style={{ gap: space.sm }}>
                    <Text variant="captionStrong" color="muted">
                      When do you like to pray?
                    </Text>
                    <View style={{ flexDirection: "row", gap: space.sm }}>
                      {times.map((item) => {
                        const selected = slots.includes(item.id);
                        return (
                          <TimeCard
                            key={item.id}
                            icon={item.icon}
                            label={item.label}
                            selected={selected}
                            onPress={() =>
                              setSlots((value) =>
                                selected
                                  ? value.filter((slot) => slot !== item.id)
                                  : [...value, item.id],
                              )
                            }
                          />
                        );
                      })}
                    </View>
                  </View>
                )}
                <View style={{ gap: space.sm }}>
                  <Text variant="captionStrong" color="muted">
                    How many days a week?
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      gap: space.sm,
                      flexWrap: "wrap",
                    }}
                  >
                    {[3, 5, 7].map((value) => (
                      <Chip
                        key={value}
                        size="lg"
                        radio
                        selected={goal === value}
                        onPress={() => setGoal(value)}
                      >
                        {value === 7 ? "Every day" : `${value} days`}
                      </Chip>
                    ))}
                  </View>
                  <Text variant="caption" color="subtle">
                    Miss a day? One grace day a week keeps your rhythm going.
                  </Text>
                </View>
              </Step>
            )}
            {current === "ready" && (
              <Ready
                name={name.trim()}
                hasRequest={!!createdId}
                onFinish={finish}
              />
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function Welcome({ onStart, existing, onSkip }) {
  const { colors } = useAppTheme();
  const points = [
    { icon: "sun", text: "One prayer at a time, every day" },
    { icon: "flame", text: "A gentle rhythm, with grace when you miss" },
    { icon: "answered", text: "Remember every prayer God answers" },
  ];
  return (
    <View
      style={{
        flex: 1,
        padding: gutter + 4,
        width: "100%",
        maxWidth: maxContentWidth,
        alignSelf: "center",
      }}
    >
      <View style={{ flex: 1, justifyContent: "center", gap: space.xl }}>
        <ArchMark size={112} draw glow />
        <Animated.View
          entering={FadeInDown.delay(500).duration(600)}
          style={{ gap: space.md }}
        >
          <Text variant="hero" color="onFeatured" accessibilityRole="header">
            A quiet place to carry your prayers
          </Text>
          <Text variant="bodyLarge" color="featuredMuted">
            Keep the people and needs on your heart, pray for them with focus,
            and remember how God answers.
          </Text>
        </Animated.View>
        <Animated.View
          entering={FadeInDown.delay(900).duration(600)}
          style={{ gap: space.md, marginTop: space.sm }}
        >
          {points.map((point) => (
            <View
              key={point.text}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "rgba(241,204,136,0.14)",
                }}
              >
                <Icon
                  name={/** @type {any} */ (point.icon)}
                  size={18}
                  color={colors.featuredAccent}
                />
              </View>
              <Text variant="callout" color="onFeatured" style={{ flex: 1 }}>
                {point.text}
              </Text>
            </View>
          ))}
        </Animated.View>
      </View>
      <Animated.View
        entering={FadeIn.delay(1200).duration(500)}
        style={{ gap: space.sm }}
      >
        <Button
          variant="featured"
          block
          onPress={onStart}
          testID="onboarding-start"
        >
          Begin
        </Button>
        {existing && (
          <Button variant="onFeatured" block onPress={onSkip}>
            Skip, I’ve used the app before
          </Button>
        )}
      </Animated.View>
    </View>
  );
}

function Step({ title, body, children, footer }) {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: gutter + 4,
          paddingTop: space.xl,
          gap: space.xl,
          width: "100%",
          maxWidth: maxContentWidth,
          alignSelf: "center",
        }}
      >
        <View style={{ gap: space.sm }}>
          <Text variant="display" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="bodyLarge" color="muted">
            {body}
          </Text>
        </View>
        {children}
      </ScrollView>
      <View
        style={{
          padding: gutter,
          width: "100%",
          maxWidth: maxContentWidth,
          alignSelf: "center",
        }}
      >
        {footer}
      </View>
    </View>
  );
}

function TimeCard({ icon, label, selected, onPress }) {
  return (
    <View style={{ flex: 1 }}>
      <Chip
        size="lg"
        selected={selected}
        onPress={onPress}
        icon={icon}
        style={{
          justifyContent: "center",
          borderRadius: radius.md,
          minHeight: 56,
        }}
      >
        {label}
      </Chip>
    </View>
  );
}

function Ready({ name, hasRequest, onFinish }) {
  return (
    <View
      style={{
        flex: 1,
        padding: gutter + 4,
        width: "100%",
        maxWidth: maxContentWidth,
        alignSelf: "center",
      }}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          gap: space.xl,
        }}
      >
        <ArchMark size={120} draw glow />
        <Text
          variant="hero"
          color="onFeatured"
          align="center"
          accessibilityRole="header"
        >
          {name ? `You’re ready, ${name}` : "You’re ready"}
        </Text>
        <Text variant="bodyLarge" color="featuredMuted" align="center">
          {hasRequest
            ? "Your first request is waiting. Take a minute and pray for it now."
            : "Add what’s on your heart whenever you’re ready. Today will keep it in front of you."}
        </Text>
      </View>
      <View style={{ gap: space.sm }}>
        {hasRequest && (
          <Button
            variant="featured"
            icon="pray"
            block
            onPress={() => onFinish(true)}
            testID="onboarding-pray"
          >
            Pray for it now
          </Button>
        )}
        <Button
          variant={hasRequest ? "onFeatured" : "featured"}
          block
          onPress={() => onFinish(false)}
          testID="onboarding-finish"
        >
          Go to Today
        </Button>
      </View>
    </View>
  );
}
