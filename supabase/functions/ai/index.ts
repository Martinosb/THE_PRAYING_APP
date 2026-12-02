// AI companion for The Praying App. The Groq key stays here on the server;
// the app only ever sends a signed-in user's token.
//
// Secrets (supabase secrets set …):
//   GROQ_API_KEY            required
//   GROQ_CHAT_MODEL         optional, defaults to llama-3.3-70b-versatile
//   GROQ_TRANSCRIBE_MODEL   optional, defaults to whisper-large-v3-turbo
//   AI_DAILY_LIMIT          optional, requests per user per day (default 80)
//
// Nothing the person sends is stored. Only a daily request count is kept.

import { createClient } from "npm:@supabase/supabase-js@2";
import catalog from "./kjv-catalog.json" with { type: "json" };
import { AIError, SYSTEM, isTask, parseJSON, tasks } from "./tasks.js";

const GROQ = "https://api.groq.com/openai/v1";
const CHAT_MODEL = Deno.env.get("GROQ_CHAT_MODEL") || "llama-3.3-70b-versatile";
const TRANSCRIBE_MODEL =
  Deno.env.get("GROQ_TRANSCRIBE_MODEL") || "whisper-large-v3-turbo";
const DAILY_LIMIT = Number(Deno.env.get("AI_DAILY_LIMIT") || 80);
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

/** The signed-in user behind the request, or null. */
async function userFrom(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}

/** Count this request against the user's daily allowance. */
async function withinLimit(userId: string) {
  const { data, error } = await admin.rpc("ai_use", {
    p_user: userId,
    p_limit: DAILY_LIMIT,
  });
  if (error) {
    console.error("ai_use failed", error.message);
    throw new AIError("AI usage tracking isn't set up on the server yet.", 503);
  }
  return data === true;
}

async function groq(path: string, init: RequestInit) {
  const response = await fetch(`${GROQ}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${Deno.env.get("GROQ_API_KEY")}`,
      ...init.headers,
    },
    signal: AbortSignal.timeout(30000),
  });
  if (response.ok) return response.json();
  const detail = await response.text();
  console.error("Groq", path, response.status, detail.slice(0, 500));
  if (response.status === 429)
    throw new AIError("The AI is busy right now. Try again in a minute.", 503);
  if (response.status === 400 && detail.includes("json_validate_failed"))
    throw new AIError("The reply wasn't JSON.", 502);
  throw new AIError("The AI couldn't answer just now.", 502);
}

async function chat(prompt: { user: string; maxTokens: number; temperature: number }) {
  const body = JSON.stringify({
    model: CHAT_MODEL,
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: prompt.user },
    ],
    temperature: prompt.temperature,
    max_completion_tokens: prompt.maxTokens,
    response_format: { type: "json_object" },
  });
  // One retry covers the occasional reply that isn't valid JSON.
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await groq("/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      return parseJSON(result?.choices?.[0]?.message?.content);
    } catch (error) {
      if (attempt > 0 || !(error instanceof AIError) || error.status !== 502)
        throw error;
    }
  }
}

async function transcribe(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size)
    throw new AIError("No recording was received.");
  if (file.size > MAX_AUDIO_BYTES)
    throw new AIError("That recording is too long. Keep it under 2 minutes.");
  const upstream = new FormData();
  upstream.append("file", file, file.name || "voice.m4a");
  upstream.append("model", TRANSCRIBE_MODEL);
  upstream.append("response_format", "json");
  upstream.append("temperature", "0");
  const language = form.get("language");
  if (typeof language === "string" && /^[a-z]{2}$/.test(language))
    upstream.append("language", language);
  const result = await groq("/audio/transcriptions", {
    method: "POST",
    body: upstream,
  });
  const text = typeof result?.text === "string" ? result.text.trim() : "";
  if (!text) throw new AIError("We couldn't hear any words in that.", 422);
  return { text };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Use POST." }, 405);
  try {
    if (!Deno.env.get("GROQ_API_KEY"))
      throw new AIError("AI isn't set up on the server yet.", 503);
    const user = await userFrom(req);
    if (!user) throw new AIError("Sign in to use the AI companion.", 401);

    const multipart = req.headers
      .get("Content-Type")
      ?.toLowerCase()
      .startsWith("multipart/form-data");
    const form = multipart ? await req.formData() : null;
    const input = form ? null : await req.json().catch(() => null);
    const name = form ? "transcribe" : input?.task;
    if (!form && !isTask(name)) throw new AIError("Unknown AI task.");

    if (!(await withinLimit(user.id)))
      throw new AIError(
        "You've reached today's AI limit. It resets tomorrow.",
        429,
      );

    if (form) return reply(await transcribe(form));
    const task = tasks[name];
    const context = { catalog };
    const output = await chat(task.build(input, context));
    return reply(task.read(output, input, context));
  } catch (error) {
    if (error instanceof AIError)
      return reply({ error: error.message }, error.status);
    console.error(error);
    return reply({ error: "Something went wrong. Try again." }, 500);
  }
});
