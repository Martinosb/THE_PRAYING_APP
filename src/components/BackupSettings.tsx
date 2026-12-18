import React, { useEffect, useState } from "react";
import { Platform, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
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
import { csvFileName, historyCsv, requestsCsv } from "../csv";
import type { CsvKind } from "../csv";
import { buildJournalHtml, journalFileName } from "../journal";
import { confirmAction } from "../confirm";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Button } from "./Button";
import { Field } from "./Field";
import { Icon } from "./Icon";
import { SegmentedControl } from "./SegmentedControl";
import { Text } from "./Text";
import { Toggle } from "./Toggle";
import { useToast } from "./Toast";

/**
 * Export the prayer book to a file and restore it from one. Nothing leaves the
 * device except through the share sheet the person chooses from.
 */
export type BackupSettingsProps = {
  /** Counts up each time the section should be pointed out. */
  highlight?: number;
  onLayout?: (event: LayoutChangeEvent) => void;
};

export function BackupSettings({ highlight = 0, onLayout = undefined }: BackupSettingsProps) {
  const { colors } = useAppTheme();
  // A gold ring that fades in and out when the section is pointed out.
  const glow = useSharedValue(0);
  useEffect(() => {
    if (!highlight) return;
    glow.set(
      withSequence(
        withTiming(1, { duration: 300 }),
        withDelay(1800, withTiming(0, { duration: 700 })),
      ),
    );
  }, [highlight, glow]);
  const ring = useAnimatedStyle(() => ({ opacity: glow.value }));
  const toast = useToast();
  const { book, edit } = usePrayer();
  const { prefs, update } = usePrefs();
  const [scope, setScope] = useState<BackupScope>({
    requests: true,
    history: true,
    testimonies: true,
  });
  const [busy, setBusy] = useState(false);
  // What to make: the app's own backup, a readable PDF, or a spreadsheet.
  const [format, setFormat] = useState<"backup" | "journal" | "sheet">("backup");
  const [sheetKind, setSheetKind] = useState<CsvKind>("requests");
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

  const nothingChosen =
    format !== "sheet" && !scope.requests && !scope.history && !scope.testimonies;
  const passwordError =
    protect && password.length > 0 && password.length < MIN_PASSWORD_LENGTH
      ? `Use at least ${MIN_PASSWORD_LENGTH} characters.`
      : protect && confirmPassword.length > 0 && confirmPassword !== password
        ? "The passwords don’t match."
        : "";
  const passwordReady =
    format !== "backup" ||
    !protect || (password.length >= MIN_PASSWORD_LENGTH && password === confirmPassword);

  /** Open the share sheet for a file. Returns false if sharing isn't possible. */
  async function shareFile(file: File, mimeType: string, UTI: string, dialogTitle: string) {
    if (!(await Sharing.isAvailableAsync())) {
      toast.show({ message: "Sharing isn’t available on this device." });
      return false;
    }
    await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle });
    return true;
  }

  async function exportJournal() {
    if (!book) return;
    setBusy(true);
    try {
      const html = buildJournalHtml(book, scope, { name: prefs.name });
      // A4 at 72 points per inch.
      const printed = new File((await Print.printToFileAsync({ html, width: 595, height: 842 })).uri);
      await printed.move(new File(Paths.cache, journalFileName()), { overwrite: true });
      await shareFile(printed, "application/pdf", "com.adobe.pdf", "Save your prayer journal");
    } catch {
      toast.show({ message: "Couldn’t make the journal. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function exportSheet() {
    if (!book) return;
    setBusy(true);
    try {
      const file = new File(Paths.cache, csvFileName(sheetKind));
      file.create({ overwrite: true });
      file.write(sheetKind === "requests" ? requestsCsv(book) : historyCsv(book));
      await shareFile(file, "text/csv", "public.comma-separated-values-text", "Save your spreadsheet");
    } catch {
      toast.show({ message: "Couldn’t make the spreadsheet. Try again." });
    } finally {
      setBusy(false);
    }
  }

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
    <View style={{ gap: space.sm }} onLayout={onLayout}>
      <View>
        <Text
          variant="overline"
          color="muted"
          accessibilityRole="header"
          style={{ paddingHorizontal: space.xs }}
        >
          Backup
        </Text>
        {/* The same heading in gold, faded in while the section is pointed out. */}
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[{ position: "absolute", left: 0, top: 0 }, ring]}
        >
          <Text variant="overline" color="gold" style={{ paddingHorizontal: space.xs }}>
            Backup
          </Text>
        </Animated.View>
      </View>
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
        <View
          style={{
            gap: space.sm,
            paddingHorizontal: space.lg,
            paddingBottom: space.lg,
          }}
        >
          <SegmentedControl
            label="What to save"
            value={format}
            onChange={(value) => setFormat(value as typeof format)}
            options={[
              { value: "backup", label: "Backup" },
              { value: "journal", label: "PDF journal" },
              { value: "sheet", label: "Spreadsheet" },
            ]}
          />
          <Text variant="caption" color="muted">
            {format === "backup"
              ? "A file you can restore from on this or a new phone."
              : format === "journal"
                ? "A readable keepsake you can print or share. It can’t be restored into the app."
                : "A table you can open in Excel or Google Sheets. It can’t be restored into the app, and it isn’t password protected."}
          </Text>
          {format === "sheet" && (
            <SegmentedControl
              label="Spreadsheet contents"
              value={sheetKind}
              onChange={(value) => setSheetKind(value as CsvKind)}
              options={[
                { value: "requests", label: "Requests" },
                { value: "history", label: "Prayer history" },
              ]}
            />
          )}
          {format === "journal" && (
            <Text variant="caption" color="muted">
              The journal isn’t password protected. Keep it somewhere private.
            </Text>
          )}
        </View>
        {format !== "sheet" &&
          (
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
        {format === "backup" && (
          <>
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
          </>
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
            onPress={
              format === "backup"
                ? exportBackup
                : format === "journal"
                  ? exportJournal
                  : exportSheet
            }
            disabled={busy || !book || nothingChosen || !passwordReady}
            style={{ flex: 1 }}
          >
            {format === "backup"
              ? "Export"
              : format === "journal"
                ? "Create PDF"
                : "Create spreadsheet"}
          </Button>
          {format === "backup" && (
            <Button
              variant="secondary"
              icon="restore"
              onPress={chooseFile}
              disabled={busy || !book}
              style={{ flex: 1 }}
            >
              Import
            </Button>
          )}
        </View>
        {format === "backup" && locked && (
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
        {format === "backup" && pending && (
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
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              borderRadius: radius.lg,
              borderCurve: "continuous",
              borderWidth: 2,
              borderColor: colors.goldBright,
            },
            ring,
          ]}
        />
      </View>
    </View>
  );
}
