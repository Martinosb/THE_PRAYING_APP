import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { haptic } from "../motion/haptics";
import { Button } from "../components/Button";
import { Text } from "../components/Text";
import { transcribe } from "./client";

const LIMIT_MS = 2 * 60 * 1000;

function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * Record up to two minutes of speech and hand back the words.
 *
 * @param {object} props
 * @param {(text: string) => void} props.onText
 * @param {(message: string) => void} props.onError
 * @param {boolean} [props.disabled]
 */
export function VoiceButton({ onText, onError, disabled = false }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const [busy, setBusy] = useState(false);
  const stopping = useRef(false);

  async function start() {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        onError(
          "Microphone access is off. Allow it in your phone’s settings to speak your requests.",
        );
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      stopping.current = false;
      haptic.soft();
    } catch (error) {
      onError(error.message || "Recording couldn’t start.");
    }
  }

  async function stop() {
    if (stopping.current) return;
    stopping.current = true;
    setBusy(true);
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      haptic.soft();
      if (!recorder.uri) throw Error("Nothing was recorded.");
      onText(await transcribe(recorder.uri));
    } catch (error) {
      onError(error.message || "That recording couldn’t be used.");
    } finally {
      setBusy(false);
    }
  }

  // Stop on its own at the limit so uploads stay small.
  const over = state.isRecording && state.durationMillis >= LIMIT_MS;
  useEffect(() => {
    if (over) stop();
    // stop() only reads refs and the recorder, which don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const recording = state.isRecording;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Button
        variant={recording ? "destructive" : "secondary"}
        icon={recording ? "stop" : "mic"}
        loading={busy}
        disabled={disabled && !recording}
        onPress={recording ? stop : start}
        label={recording ? "Stop recording" : "Speak your requests"}
        testID="voice-button"
      >
        {busy ? "Listening back…" : recording ? "Stop" : "Speak"}
      </Button>
      {recording && (
        <Text
          variant="captionStrong"
          color="muted"
          style={{ fontVariant: ["tabular-nums"] }}
          accessibilityLiveRegion="polite"
        >
          Recording {clock(state.durationMillis)} of {clock(LIMIT_MS)}
        </Text>
      )}
    </View>
  );
}
