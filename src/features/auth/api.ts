import { api } from "@/lib/api";

export async function signUpWithEmail(email: string, password: string) {
  return api.auth.signUp({
    email: email.trim(),
    password,
  });
}

export async function signInWithEmail(email: string, password: string) {
  return api.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
}

export async function signOut() {
  return api.auth.signOut();
}

/** Local test helper — skips real authentication and marks onboarding complete via mock profile. */
export async function bypassSignIn() {
  return api.auth.enterBypass();
}

export async function requestPasswordReset(email: string) {
  return api.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: "morrow://reset-password",
  });
}

export async function updatePassword(password: string) {
  return api.auth.updateUser({ password });
}

export async function resendVerificationEmail(email: string) {
  return api.auth.resend({
    type: "signup",
    email: email.trim(),
  });
}
