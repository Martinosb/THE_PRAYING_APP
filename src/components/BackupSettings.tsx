import React, { useState } from "react";
import { Platform, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { usePrayer } from "../context";
import {
  BackupError,
  backupFileName,
  createBackup,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from "../backup";
import type { Backup, BackupScope, RestoreMode } from "../backup";
import { confirmAction } from "../confirm";
import { plural } from "../format";
import { radius, space } from "../design/tokens";
import { useAppTheme } from "../theme";
import { Button } from "./Button";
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
  const [scope, setScope] = useState<BackupScope>({
    requests: true,
    history: true,
    testimonies: true,
  });
  const [busy, setBusy] = useState(false);
  // A file that was read and checked, waiting for Merge or Replace.
  const [pending, setPending] = useState<Backup | null>(null);

  // Picking and sharing files is a phone feature; the web preview skips it.
  if (Platform.OS === "web") return null;

  const nothingChosen = !scope.requests && !scope.history && !scope.testimonies;

  async function exportBackup() {
    if (!book) return;
    setBusy(true);
    try {
      const file = new File(Paths.cache, backupFileName());
      file.create({ overwrite: true });
      file.write(serializeBackup(createBackup(book, scope)));
      if (!(await Sharing.isAvailableAsync())) {
        toast.show({ message: "Sharing isn’t available on this device." });
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: "application/json",
        UTI: "public.json",
        dialogTitle: "Save your prayer backup",
      });
    } catch {
      toast.show({ message: "Couldn’t make the backup. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function chooseFile() {
    setBusy(true);
    try {
      const picked = await File.pickFileAsync();
      if (picked.canceled) return;
      setPending(parseBackup(await picked.result.text()));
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
            gap: space.sm,
            padding: space.lg,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
          }}
        >
          <Button
            icon="share"
            onPress={exportBackup}
            disabled={busy || !book || nothingChosen}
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
