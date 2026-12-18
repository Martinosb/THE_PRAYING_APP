// Scheduled reminders need the Android or iOS app.
export const remindersSupported = false;

export async function requestReminderPermission() {
  return false;
}

export async function reminderPermissionGranted() {
  return false;
}

export function scheduleReminders() {
  return Promise.resolve();
}

export function ReminderScheduler() {
  return null;
}

export function useNotificationRouting() {}
