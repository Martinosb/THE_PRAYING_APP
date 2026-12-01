import { useEffect } from "react";
import { Platform } from "react-native";
import * as N from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { router } from "expo-router";
import { usePrayer } from "./context";
import { usePrefs } from "./prefs";
import { selectPrayerQueue } from "./prayer-queue";
import { computeInsights, useToday } from "./habits/use-insights";
import { daysAfter } from "./habits/streak";
import { localDate } from "./prayer-stats";
import { plural } from "./format";

export const remindersSupported = true;

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const prefix = "prayer-";
const channelId = "reminders";
const horizonDays = 14;

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await N.setNotificationChannelAsync(channelId, {
    name: "Prayer reminders",
    importance: AndroidImportance.DEFAULT,
  });
}

/** Ask for permission in context. Resolves true when reminders can be shown. */
export async function requestReminderPermission() {
  const current = await N.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const next = await N.requestPermissionsAsync();
  return next.granted;
}

export async function reminderPermissionGranted() {
  return (await N.getPermissionsAsync()).granted;
}

function at(date, time) {
  const [hours, minutes] = time.split(":").map(Number);
  const value = localDate(date);
  value.setHours(hours, minutes, 0, 0);
  return value;
}

/**
 * Build the next two weeks of reminders. Each day names a different request
 * (least recently prayed first), so reminders feel personal rather than
 * repetitive. People who prefer privacy get the same warmth without titles.
 */
export function planReminders({ book, prefs, today, now = new Date() }) {
  const plan = [];
  const enabled = prefs.reminders.filter((item) => item.enabled && item.time);
  const queue = selectPrayerQueue(book, today);
  const active = book.requests.filter((item) => item.status === "active");
  const insights = computeInsights(book, today, prefs.weeklyGoal);
  const lastPrayed = new Map();
  for (const log of book.logs)
    if ((lastPrayed.get(log.request_id) ?? "") < log.prayed_on)
      lastPrayed.set(log.request_id, log.prayed_on);
  const rotation = [...active].sort((a, b) =>
    (lastPrayed.get(a.id) ?? "").localeCompare(lastPrayed.get(b.id) ?? ""),
  );
  const titles = [
    "Time to pray",
    "A quiet moment",
    "Your prayer list is ready",
    "Come and pray",
  ];

  for (let offset = 0; offset < horizonDays; offset++) {
    const date = daysAfter(today, offset);
    for (const [index, reminder] of enabled.entries()) {
      const when = at(date, reminder.time);
      if (when <= now) continue;
      // Today's list is known; later days rotate through the requests.
      const focus =
        offset === 0
          ? queue.suggestions[0]?.request
          : rotation[(offset + index) % Math.max(1, rotation.length)];
      const waiting = offset === 0 ? queue.queuedCount : active.length;
      let body;
      if (prefs.privateNotifications || !focus)
        body = active.length
          ? "Your prayers are waiting. Take a quiet moment with God."
          : "What's on your heart today? Add it to your prayer book.";
      else if (offset === 0 && insights.streak.count >= 2)
        body = `Pray for “${focus.title}” and keep your ${insights.streak.count}-day rhythm going.`;
      else if (waiting > 1)
        body = `Pray for “${focus.title}” · ${plural(waiting - 1, "more request")} waiting`;
      else body = `Pray for “${focus.title}”.`;
      plan.push({
        identifier: `${prefix}${date}-${reminder.id}`,
        date: when,
        title: titles[(offset + index) % titles.length],
        body,
        url: focus && offset === 0 ? "/pray" : "/",
      });
    }
  }

  // A gentle evening nudge, only when a rhythm is worth keeping and today
  // has not been prayed yet. Never more than one, never guilt.
  if (
    prefs.streakSaver &&
    insights.streak.atRisk &&
    insights.streak.count >= 2 &&
    active.length
  ) {
    const evening = at(today, "20:30");
    const soon = plan.some(
      (item) => Math.abs(item.date.getTime() - evening.getTime()) < 90 * 60000,
    );
    if (evening > now && !soon)
      plan.push({
        identifier: `${prefix}${today}-evening`,
        date: evening,
        title: `Your ${insights.streak.count}-day rhythm`,
        body: "A minute of prayer before bed keeps it going.",
        url: "/pray",
      });
  }
  return plan.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 48);
}

let chain = Promise.resolve();

/** Replace every scheduled prayer reminder with a fresh plan. */
export function scheduleReminders(input) {
  chain = chain
    .then(async () => {
      const scheduled = await N.getAllScheduledNotificationsAsync();
      await Promise.all(
        scheduled
          .filter(
            (item) =>
              item.identifier.startsWith(prefix) ||
              item.identifier === "daily-prayer",
          )
          .map((item) => N.cancelScheduledNotificationAsync(item.identifier)),
      );
      if (!(await reminderPermissionGranted())) return;
      await ensureChannel();
      for (const item of planReminders(input))
        await N.scheduleNotificationAsync({
          identifier: item.identifier,
          content: {
            title: item.title,
            body: item.body,
            data: { url: item.url },
          },
          trigger: {
            type: N.SchedulableTriggerInputTypes.DATE,
            date: item.date,
            channelId,
          },
        });
    })
    .catch(() => {});
  return chain;
}

/** Keeps the schedule in step with the prayer book and preferences. */
export function ReminderScheduler() {
  const { book } = usePrayer();
  const { prefs } = usePrefs();
  const today = useToday();
  useEffect(() => {
    if (!book || !prefs.onboarded) return;
    const timer = setTimeout(
      () => scheduleReminders({ book, prefs, today }),
      1200,
    );
    return () => clearTimeout(timer);
  }, [book, prefs, today]);
  return null;
}

/** Open the screen a reminder points to when it is tapped. */
export function useNotificationRouting() {
  useEffect(() => {
    function open(response) {
      const url = response?.notification?.request?.content?.data?.url;
      if (typeof url !== "string") return;
      // Let the navigator finish mounting on a cold start.
      setTimeout(() => {
        try {
          router.push(/** @type {any} */ (url));
        } catch {
          // The route is unavailable (for example during onboarding).
        }
      }, 50);
      N.clearLastNotificationResponse();
    }
    open(N.getLastNotificationResponse());
    const subscription = N.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);
}
