import { Platform } from "react-native";
import { client } from "../account";

/** Why an AI call failed, in words that can be shown to the person. */
export class AIUnavailable extends Error {}

async function explain(error) {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch {
    // Fall through to a general message.
  }
  if (error?.name === "FunctionsFetchError")
    return "You seem to be offline. Try again when you’re connected.";
  if (error?.name === "AbortError" || /abort|timeout/i.test(error?.message))
    return "That took too long. Try again.";
  return "The AI couldn’t answer just now. Try again.";
}

async function invoke(body, timeout) {
  if (!client)
    throw new AIUnavailable("AI needs an account, which this build doesn’t have.");
  const { data, error } = await client.functions.invoke("ai", {
    body,
    timeout,
  });
  if (error) throw new AIUnavailable(await explain(error));
  return data;
}

/**
 * Run one AI task on the server.
 * @param {string} task
 * @param {object} input
 */
export function askAI(task, input) {
  return invoke({ ...input, task }, 40000);
}

/**
 * Send a voice recording to be transcribed.
 * @param {string} uri The recorder's file (native) or blob URL (web).
 * @returns {Promise<string>}
 */
export async function transcribe(uri) {
  const form = new FormData();
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("file", blob, "voice.webm");
  } else {
    // React Native's FormData uploads a local file from { uri, name, type }.
    form.append(
      "file",
      /** @type {any} */ ({ uri, name: "voice.m4a", type: "audio/m4a" }),
    );
  }
  const data = await invoke(form, 60000);
  return data.text;
}
