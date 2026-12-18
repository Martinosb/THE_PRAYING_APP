import React, { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { randomUUID } from "expo-crypto";
import Constants from "expo-constants";
import { importGuest, empty, groups } from "../../book";
import { usePrayer } from "../../context";
import { usePrefs } from "../../prefs";
import { client } from "../../account";
import { canUseGoogleSignIn, signInWithGoogle } from "../../portal-sign-in";
import storage from "../../storage";
import {
  remindersSupported,
  reminderPermissionGranted,
  requestReminderPermission,
} from "../../reminders";
import { appearanceOptions, useAppTheme } from "../../theme";
import { clockLabel } from "../../format";
import { radius, space } from "../../design/tokens";
import { Screen } from "../../components/Screen";
import { Text } from "../../components/Text";
import { Icon } from "../../components/Icon";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { Chip } from "../../components/Chip";
import { IconButton } from "../../components/IconButton";
import { SegmentedControl } from "../../components/SegmentedControl";
import { TimeField } from "../../components/TimeField";
import { Toggle } from "../../components/Toggle";
import { BackupSettings } from "../../components/BackupSettings";
import { useToast } from "../../components/Toast";
import { useAI } from "../../ai/use-ai";
import { AI_DISCLOSURE } from "../../ai/components";

const appearanceLabels = { system: "System", light: "Light", dark: "Dark" };

export default function Settings() {
  const { preference, selectAppearance } = useAppTheme();
  const { prefs, update } = usePrefs();
  return (
    <Screen title="Settings">
      <Group title="You">
        <View style={{ padding: space.lg }}>
          <Field
            label="Your name"
            placeholder="So Today can greet you"
            value={prefs.name}
            onChangeText={(name) => update({ name })}
            maxLength={40}
            autoCapitalize="words"
            textContentType="givenName"
          />
        </View>
      </Group>

      <Reminders />

      <Group title="Prayer">
        <Row
          icon="goal"
          label="Weekly goal"
          detail="How many days a week you’d like to pray"
        >
          <View />
        </Row>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: space.sm,
            paddingHorizontal: space.lg,
            paddingBottom: space.lg,
          }}
        >
          {[3, 4, 5, 6, 7].map((value) => (
            <Chip
              key={value}
              selected={prefs.weeklyGoal === value}
              onPress={() => update({ weeklyGoal: value })}
              radio
            >
              {value === 7 ? "Every day" : `${value} days`}
            </Chip>
          ))}
        </View>
        <Row
          icon="breathe"
          label="Breathe before praying"
          detail="A short, quiet start to Pray mode"
          divider
        >
          <Toggle
            value={prefs.breathIntro}
            onChange={(breathIntro) => update({ breathIntro })}
            label="Breathe before praying"
          />
        </Row>
        <Row
          icon="timer"
          label="Quiet timer"
          detail="A gentle signal when your time is up"
          divider
        >
          <View />
        </Row>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: space.sm,
            paddingHorizontal: space.lg,
            paddingBottom: space.lg,
          }}
        >
          {[0, 2, 5, 10].map((value) => (
            <Chip
              key={value}
              selected={prefs.focusMinutes === value}
              onPress={() => update({ focusMinutes: value })}
              radio
            >
              {value ? `${value} min` : "Off"}
            </Chip>
          ))}
        </View>
        {Platform.OS !== "web" && (
          <Row
            icon="pray"
            label="Haptics"
            detail="Feel each prayer, swipe and milestone"
            divider
          >
            <Toggle
              value={prefs.haptics}
              onChange={(haptics) => update({ haptics })}
              label="Haptics"
            />
          </Row>
        )}
      </Group>

      <Group title="Appearance">
        <View style={{ padding: space.lg }}>
          <SegmentedControl
            label="Appearance"
            value={preference}
            onChange={(value) => selectAppearance((value as any))}
            options={appearanceOptions.map((value) => ({
              value,
              label: appearanceLabels[value],
            }))}
          />
        </View>
      </Group>

      <BackupSettings />

      <Companion />

      <Account />

      <Group title="About">
        <Row
          icon="book"
          label="The Praying App"
          detail={`Version ${Constants.expoConfig?.version ?? "1.0.0"}`}
        >
          <View />
        </Row>
        <Row
          icon="restore"
          label="Replay the welcome"
          detail="See the introduction again"
          divider
        >
          <Button
            variant="tertiary"
            size="sm"
            onPress={() => update({ onboarded: false })}
          >
            Replay
          </Button>
        </Row>
      </Group>
    </Screen>
  );
}

function Reminders() {
  const { colors } = useAppTheme();
  const { prefs, update } = usePrefs();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    if (remindersSupported)
      reminderPermissionGranted()
        .then(setAllowed)
        .catch(() => setAllowed(false));
  }, [prefs.reminders]);

  if (!remindersSupported)
    return (
      <Group title="Reminders">
        <Row
          icon="bell"
          label="Daily reminders"
          detail="Available in the Android and iOS app."
        >
          <View />
        </Row>
      </Group>
    );

  async function ensurePermission() {
    const granted = await requestReminderPermission();
    setAllowed(granted);
    return granted;
  }

  async function add() {
    if (!(await ensurePermission())) return;
    const used = new Set(prefs.reminders.map((item) => item.time));
    const time =
      ["07:00", "12:30", "21:00", "06:00"].find((value) => !used.has(value)) ??
      "08:00";
    update((current) => ({
      reminders: [
        ...current.reminders,
        { id: randomUUID().slice(0, 8), time, enabled: true },
      ],
    }));
  }

  function change(id, patch) {
    update((current) => ({
      reminders: current.reminders.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  return (
    <Group title="Reminders">
      {allowed === false && prefs.reminders.some((item) => item.enabled) && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.md,
            padding: space.lg,
            backgroundColor: colors.errorSoft,
          }}
        >
          <Icon name="bell" size={20} color="error" />
          <Text variant="callout" style={{ flex: 1 }}>
            Notifications are turned off for this app, so reminders can’t
            appear.
          </Text>
          <Button
            variant="tertiary"
            size="sm"
            onPress={() => Linking.openSettings().catch(() => {})}
          >
            Open
          </Button>
        </View>
      )}
      {prefs.reminders.map((item, index) => (
        <Animated.View key={item.id} entering={FadeIn.duration(200)}>
          <Row
            icon="bell"
            label={clockLabel(item.time)}
            detail={reminderName(item.time)}
            divider={index > 0}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.sm,
              }}
            >
              <TimeField
                value={item.time}
                onChange={(time) => change(item.id, { time })}
                label="Reminder time"
              />
              <Toggle
                value={item.enabled}
                label={`Reminder at ${clockLabel(item.time)}`}
                onChange={async (enabled) => {
                  if (enabled && !(await ensurePermission())) return;
                  change(item.id, { enabled });
                }}
              />
              <IconButton
                icon="close"
                label={`Remove reminder at ${clockLabel(item.time)}`}
                size={34}
                color="subtle"
                onPress={() =>
                  update((current) => ({
                    reminders: current.reminders.filter(
                      (row) => row.id !== item.id,
                    ),
                  }))
                }
              />
            </View>
          </Row>
        </Animated.View>
      ))}
      <View
        style={{
          padding: space.md,
          borderTopWidth: prefs.reminders.length ? 1 : 0,
          borderTopColor: colors.divider,
        }}
      >
        <Button
          variant="tertiary"
          icon="add"
          onPress={add}
          testID="settings-add-reminder"
        >
          {prefs.reminders.length ? "Add another time" : "Add a reminder"}
        </Button>
      </View>
      <Row
        icon="flame"
        label="Evening nudge"
        detail="One gentle reminder at 8:30 PM if you haven’t prayed and have a streak going"
        divider
      >
        <Toggle
          value={prefs.streakSaver}
          onChange={(streakSaver) => update({ streakSaver })}
          label="Evening nudge"
        />
      </Row>
      <Row
        icon="lock"
        label="Private notifications"
        detail="Don’t show request titles on the lock screen"
        divider
      >
        <Toggle
          value={prefs.privateNotifications}
          onChange={(privateNotifications) => update({ privateNotifications })}
          label="Private notifications"
        />
      </Row>
    </Group>
  );
}

function Companion() {
  const ai = useAI();
  const { prefs } = usePrefs();
  const detail =
    ai.status === "unavailable"
      ? "Needs an account, which this build doesn’t include."
      : ai.status === "signed-out"
        ? "Sign in below to use it."
        : "Verses, prayer prompts, quick capture, testimonies, reflections, themes and search by meaning.";
  return (
    <Group title="AI companion">
      <Row icon="sparkle" label="AI suggestions" detail={detail}>
        <Toggle
          value={prefs.ai && ai.status !== "unavailable"}
          disabled={ai.status === "unavailable" || ai.status === "signed-out"}
          onChange={(enabled) => ai.setEnabled(enabled)}
          label="AI suggestions"
          testID="settings-ai"
        />
      </Row>
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
        <Text variant="caption" color="muted">
          {AI_DISCLOSURE} Suggestions are a starting point. Change or ignore
          them freely. Turning this off also clears saved suggestions from
          this device.
        </Text>
      </View>
    </Group>
  );
}

function reminderName(time) {
  const hour = Number(time.split(":")[0]);
  if (hour < 5) return "Night watch";
  if (hour < 12) return "Morning prayer";
  if (hour < 17) return "Midday pause";
  return "Evening prayer";
}

function Account() {
  const toast = useToast();
  const { session, status, sync, edit, book } = usePrayer();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [guest, setGuest] = useState(null);

  useEffect(() => {
    if (session)
      storage
        .getItem("book.v1.guest")
        .then((raw) => setGuest(JSON.parse(raw) || empty()))
        .catch(() => setGuest(null));
  }, [session]);

  const canImportGuest = Boolean(
    book &&
    guest &&
    groups.some((group) =>
      guest[group]?.some((row) => !book.imported?.[row.id]),
    ),
  );

  async function act(work, success = undefined) {
    setBusy(true);
    try {
      await work();
      if (success) toast.show({ message: success, icon: "check" });
    } catch (error) {
      toast.show({ message: error.message || String(error), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Group title="Account & sync">
      {!client ? (
        <Row
          icon="cloudOff"
          label="Saved on this device"
          detail="Sign-in and sync aren’t available in this build."
        >
          <View />
        </Row>
      ) : session ? (
        <>
          <Row
            icon="person"
            label={session.user.email}
            detail={status || "Signed in"}
          >
            <View />
          </Row>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: space.sm,
              padding: space.lg,
              paddingTop: 0,
            }}
          >
            <Button
              variant="secondary"
              size="sm"
              icon="sync"
              loading={busy}
              onPress={() => act(sync, "Synced")}
            >
              Sync now
            </Button>
            {canImportGuest && (
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onPress={() =>
                  act(async () => {
                    await edit((current) =>
                      importGuest(current, guest, randomUUID),
                    );
                    await sync();
                  }, "Guest prayers copied to your account")
                }
              >
                Copy guest prayers here
              </Button>
            )}
            <Button
              variant="tertiary"
              size="sm"
              disabled={busy}
              onPress={() =>
                act(async () => {
                  const { error } = await client.auth.signOut({
                    scope: "local",
                  });
                  if (error) throw error;
                })
              }
            >
              Sign out
            </Button>
          </View>
        </>
      ) : (
        <View style={{ padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: "row", gap: space.md }}>
            <Icon name="sync" size={22} color="muted" />
            <Text variant="callout" color="muted" style={{ flex: 1 }}>
              Sign in to keep your prayers safe and in sync across devices. Your
              guest book stays on this phone.
            </Text>
          </View>
          {canUseGoogleSignIn && (
            <Button
              variant="secondary"
              block
              disabled={busy}
              onPress={() => act(signInWithGoogle)}
            >
              Continue with Google
            </Button>
          )}
          <Field
            label="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            secureTextEntry
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
          />
          <Button
            block
            loading={busy}
            disabled={!email.trim() || !password}
            onPress={() =>
              act(async () => {
                const { error } = await client.auth.signInWithPassword({
                  email: email.trim(),
                  password,
                });
                if (error) throw error;
                setPassword("");
              }, "Signed in")
            }
          >
            Sign in with email
          </Button>
        </View>
      )}
    </Group>
  );
}

function Group({ title, children }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: space.sm }}>
      <Text
        variant="overline"
        color="muted"
        accessibilityRole="header"
        style={{ paddingHorizontal: space.xs }}
      >
        {title}
      </Text>
      <View
        style={{
          borderRadius: radius.lg,
          borderCurve: "continuous",
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.divider,
          overflow: "hidden",
        }}
      >
        {children}
      </View>
    </View>
  );
}

function Row({ icon, label, detail = undefined, divider = false, children }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        minHeight: 60,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: colors.divider,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 9,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.selection,
        }}
      >
        <Icon name={icon} size={18} color="muted" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {label}
        </Text>
        {!!detail && (
          <Text variant="caption" color="muted">
            {detail}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}
