import { portalSignInUrl } from "./account";

export const canUseGoogleSignIn =
  typeof window === "undefined" || window.isSecureContext;

export async function signInWithGoogle() {
  const callback = new URL("/auth-callback", window.location.origin);
  window.location.assign(await portalSignInUrl(callback.href));
}
