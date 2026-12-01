import { createClient } from "@supabase/supabase-js";
import storage from "./storage";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const client =
  url && key
    ? createClient(url, key, {
        auth: {
          storage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          flowType: "pkce",
        },
      })
    : null;

let exchange;
export function completePortalSignIn(code) {
  if (exchange?.code === code) return exchange.promise;
  const promise = (async () => {
    if (!client || !code)
      throw Error("Sign-in did not return a code. Try again.");
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
  })();
  exchange = { code, promise };
  return promise;
}

export async function portalSignInUrl(redirectTo) {
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const url = new URL(data.url);
  if (url.searchParams.get("code_challenge_method")?.toLowerCase() !== "s256")
    throw Error("Secure Google sign-in is unavailable in this environment.");
  return data.url;
}
