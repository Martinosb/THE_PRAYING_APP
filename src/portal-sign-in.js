import Constants, { AppOwnership } from "expo-constants";
import { CryptoDigestAlgorithm, digest, getRandomValues } from "expo-crypto";
import { openAuthSessionAsync } from "expo-web-browser";
import { completePortalSignIn, portalSignInUrl } from "./account";

export const canUseGoogleSignIn = Constants.appOwnership !== AppOwnership.Expo;
const callback = "stillhour://auth-callback";

export async function signInWithGoogle() {
  // Supabase PKCE needs secure randomness and SHA-256 on native Hermes.
  if (!globalThis.crypto)
    Object.defineProperty(globalThis, "crypto", {
      value: {},
      configurable: true,
    });
  if (!globalThis.crypto.getRandomValues)
    Object.defineProperty(globalThis.crypto, "getRandomValues", {
      value: getRandomValues,
      configurable: true,
    });
  if (!globalThis.crypto.subtle) {
    Object.defineProperty(globalThis.crypto, "subtle", {
      value: {
        digest(algorithm, data) {
          const name =
            typeof algorithm === "string" ? algorithm : algorithm.name;
          if (name.toUpperCase() !== "SHA-256")
            return Promise.reject(Error("Unsupported digest algorithm."));
          return digest(CryptoDigestAlgorithm.SHA256, data);
        },
      },
      configurable: true,
    });
  }
  const url = await portalSignInUrl(callback);
  const result = await openAuthSessionAsync(url, callback);
  if (result.type !== "success") return;
  const params = new URL(result.url).searchParams;
  if (params.has("error"))
    throw Error(
      params.get("error_description") || "Google sign-in was declined.",
    );
  await completePortalSignIn(params.get("code"));
}
