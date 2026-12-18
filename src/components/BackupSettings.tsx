import React, { useState } from "react";
import { Platform, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { getRandomBytes } from "expo-crypto";
import { usePrayer } from "../context";
import { usePrefs } from "../prefs";
import {
  BackupError,
  backupFileName,
  createBackup,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from "../backup";
import type { Backup, BackupScope, RestoreMode } from "../backup";
import {
  MIN_PASSWORD_LENGTH,
  decryptBackup,
  encryptBackup,
  isEncryptedBackup,
} from "../backup-crypto";
import { confirmAction } from "../confirm";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Button } from "./Button";
import { Field } from "./Field";
import { Icon } from "./Icon";
import { Text } from "./Text";
import { Toggle } from "./Toggle";
import { useToast } from "./Toast";

/**
 * Export the prayer book to a file and restore it from one. Nothing leaves the
 * device except through the share sheet the person chooses from.
 */
export function BackupSettings() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { book, edit } = usePrayer();
  const { prefs, update } = usePrefs();
  const [scope, setScope] = useState<BackupScope>({
    requests: true,
    history: true,
    testimonies: true,
  });
  const [busy, setBusy] = useState(false);
  // A file that was read and checked, waiting for Merge or Replace.
  const [pending, setPending] = useState<Backup | null>(null);
  // Protecting an export with a password.
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // A protected file that was picked and is waiting for its password.
  const [locked, setLocked] = useState<string | null>(null);
  const [unlockPassword, setUnlockPassword] = useState("");

  // Picking and sharing files is a phone feature; the web preview skips it.
  if (Platform.OS === "web") return null;

  const nothingChosen = !scope.requests && !scope.history && !scope.testimonies;
  const passwordError =
    protect && password.length > 0 && password.length < MIN_PASSWORD_LENGTH
      ? `Use at least ${MIN_PASSWORD_LENGTH} characters.`
      : protect && confirmPassword.length > 0 && confirmPassword !== password
        ? "The passwords don’t match."
        : "";
  const passwordReady =
    !protect || (password.length >= MIN_PASSWORD_LENGTH && password === confirmPassword);

  async function exportBackup() {
    if (!book) return;
    setBusy(true);
    try {
      const plain = serializeBackup(createBackup(book, scope));
      const file = new File(Paths.cache, backupFileName(new Date(), protect));
      file.create({ overwrite: true });
      file.write(protect ? await encryptBackup(plain, password, getRandomBytes) : plain);
      if (!(await Sharing.isAvailableAsync())) {
        toast.show({ message: "Sharing isn’t available on this device." });
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: "application/json",
        UTI: "public.json",
        dialogTitle: "Save your prayer backup",
      });
      setPassword("");
      setConfirmPassword("");
      update({ lastBackupAt: new Date().toISOString(), backupSnoozedUntil: "" });
    } catch (error) {
      toast.show({
        message:
          error instanceof BackupError
            ? error.message
            : "Couldn’t make the backup. Try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function chooseFile() {
    setBusy(true);
    try {
      const picked = await File.pickFileAsync();
      if (picked.canceled) return;
      const text = await picked.result.text();
      setPending(null);
      if (isEncryptedBackup(text)) {
        setLocked(text);
        setUnlockPassword("");
      } else {
        setLocked(null);
        setPending(parseBackup(text));
      }
    } catch (error) {
      toast.show({
        message:
          error instanceof BackupError
            ? error.message
            : "Couldn’t read that file.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function unlock() {
    if (!locked) return;
    setBusy(true);
    try {
      setPending(parseBackup(await decryptBackup(locked, unlockPassword)));
      setLocked(null);
      setUnlockPassword("");
    } catch (error) {
      toast.show({
        message:
          error instanceof BackupError
            ? error.message
            : "Couldn’t open that file.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function restore(mode: RestoreMode) {
    if (!pending) return;
    if (
      mode === "replace" &&
      !(await confirmAction({
        title: "Replace your prayer book?",
        message:
          "Everything on this device is replaced by the backup. This can’t be undone.",
        confirm: "Replace",
        destructive: true,
      }))
    )
      return;
    setBusy(true);
    try {
      let summary;
      await edit((current) => {
        const result = restoreBackup(current, pending, mode);
        summary = result.summary;
        return result.book;
      });
      setPending(null);
      toast.show({
        message: `Restored ${plural(summary.requests, "request")}, ${plural(
          summary.logs,
          "prayer",
        )} and ${plural(summary.testimonies, "testimony", "testimonies")}.`,
        icon: "check",
      });
    } catch {
      toast.show({ message: "Couldn’t restore the backup. Nothing was changed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: space.sm }}>
      <Text
        variant="overline"
        color="muted"
        accessibilityRole="header"
        style={{ paddingHorizontal: space.xs }}
      >
        Backup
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
        <View style={{ padding: space.lg, gap: space.sm }}>
          <Text variant="caption" color="muted">
            Your prayers live only on this phone. Save a copy to your own
            files or cloud drive so you never lose them.
          </Text>
          <Text variant="captionStrong" color="muted">
            {prefs.lastBackupAt
              ? `Last backup: ${new Date(prefs.lastBackupAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
              : "No backup saved yet."}
          </Text>
        </View>
        {(
          [
            ["requests", "Prayer requests", "With categories and scripture"],
            ["history", "Prayer history", "Every time you prayed, with notes"],
            ["testimonies", "Testimonies", "How God answered"],
          ] as const
        ).map(([key, label, detail]) => (
          <View
            key={key}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              paddingHorizontal: space.lg,
              paddingVertical: space.md,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong">{label}</Text>
              <Text variant="caption" color="muted">
                {detail}
              </Text>
            </View>
            <Toggle
              value={scope[key]}
              onChange={(value) => setScope((s) => ({ ...s, [key]: value }))}
              label={label}
            />
          </View>
        ))}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.md,
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">Protect with a password</Text>
            <Text variant="caption" color="muted">
              Recommended if you save it to a cloud drive or send it to yourself
            </Text>
          </View>
          <Toggle
            value={protect}
            onChange={(value) => {
              setProtect(value);
              if (!value) {
                setPassword("");
                setConfirmPassword("");
              }
            }}
            label="Protect with a password"
          />
        </View>
        {protect && (
          <View style={{ gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.lg }}>
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              maxLength={200}
            />
            <Field
              label="Repeat the password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              maxLength={200}
              error={passwordError}
            />
            <Text variant="caption" color="muted">
              If you forget this password, the backup can’t be opened. Nobody can
              recover it for you.
            </Text>
          </View>
        )}
        <View
          style={{
            flexDirection: "row",
            gap: space.sm,
            padding: space.lg,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
          }}
        >
          <Button
            icon="share"
            onPress={exportBackup}
            disabled={busy || !book || nothingChosen || !passwordReady}
            style={{ flex: 1 }}
          >
            Export
          </Button>
          <Button
            variant="secondary"
            icon="restore"
            onPress={chooseFile}
            disabled={busy || !book}
            style={{ flex: 1 }}
          >
            Import
          </Button>
        </View>
        {locked && (
          <View
            style={{
              gap: space.md,
              padding: space.lg,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}>
              <Icon name="lock" size={18} color="muted" />
              <Text variant="bodyStrong" style={{ flex: 1 }}>
                This backup is protected
              </Text>
            </View>
            <Field
              label="Password"
              value={unlockPassword}
              onChangeText={setUnlockPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              maxLength={200}
              onSubmitEditing={unlock}
            />
            <View style={{ flexDirection: "row", gap: space.sm }}>
              <Button
                onPress={unlock}
                disabled={busy || !unlockPassword}
                style={{ flex: 1 }}
              >
                Unlock
              </Button>
              <Button variant="tertiary" onPress={() => setLocked(null)} disabled={busy}>
                Cancel
              </Button>
            </View>
          </View>
        )}
        {pending && (
          <View
            style={{
              gap: space.md,
              padding: space.lg,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}>
              <Icon name="book" size={18} color="muted" />
              <Text variant="bodyStrong" style={{ flex: 1 }}>
                {plural(pending.data.requests.length, "request")},{" "}
                {plural(pending.data.logs.length, "prayer")},{" "}
                {plural(
                  Object.keys(pending.data.testimonies).length,
                  "testimony",
                  "testimonies",
                )}
              </Text>
            </View>
            <Text variant="caption" color="muted">
              Merge adds what’s missing and keeps everything you have. Replace
              swaps your prayer book for this backup.
            </Text>
            <View style={{ flexDirection: "row", gap: space.sm }}>
              <Button onPress={() => restore("merge")} disabled={busy} style={{ flex: 1 }}>
                Merge
              </Button>
              <Button
                variant="secondary"
                onPress={() => restore("replace")}
                disabled={busy}
                style={{ flex: 1 }}
              >
                Replace
              </Button>
              <Button variant="tertiary" onPress={() => setPending(null)} disabled={busy}>
                Cancel
              </Button>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
