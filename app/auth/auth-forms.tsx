"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { forgotPasswordAction, signInAction, signUpAction, updatePasswordAction, type AuthError, type AuthState } from "./actions";
import styles from "./auth.module.css";

type Labels = Dictionary["auth"];

const errorKey: Record<AuthError, keyof Labels> = {
  invalid: "errInvalid",
  notConfirmed: "errNotConfirmed",
  exists: "errExists",
  weak: "errWeak",
  email: "errEmail",
  name: "errName",
  rate: "errRate",
  generic: "errGeneric",
};

function ErrorBox({ state, t }: { state: AuthState; t: Labels }) {
  return state.error ? <p className={styles.error} role="alert">{t[errorKey[state.error]] as string}</p> : null;
}

// After the confirmation link is opened (often in the installed app, which has
// its own window), this page would otherwise sit on "check your email" forever.
function ConfirmWatcher() {
  const router = useRouter();
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();
    const check = async () => {
      if (stopped) return;
      try {
        const res = await fetch("/auth/session-check", { cache: "no-store" });
        const json = (await res.json()) as { signedIn?: boolean };
        if (!stopped && json.signedIn) {
          router.replace("/profile");
          return;
        }
      } catch {
        // offline or a hiccup: just try again on the next tick
      }
      if (!stopped && Date.now() - startedAt < 10 * 60 * 1000) timer = setTimeout(check, 3000);
    };
    const onWake = () => {
      if (document.visibilityState === "visible") void check();
    };
    timer = setTimeout(check, 2000);
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
    };
  }, [router]);
  return null;
}

export function SignInForm({ t, next, linkError }: { t: Labels; next: string; linkError: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signInAction, {});
  return (
    <form className={styles.form} action={action}>
      {linkError && !state.error && <p className={styles.error} role="alert">{t.errLink}</p>}
      <ErrorBox state={state} t={t} />
      <input type="hidden" name="next" value={next} />
      <label className={styles.field}>
        <span>{t.email}</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email ?? ""} />
      </label>
      <label className={styles.field}>
        <span>{t.password}</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className={styles.primary} type="submit" disabled={pending}>{pending ? t.signingIn : t.signIn}</button>
    </form>
  );
}

export function SignUpForm({ t }: { t: Labels }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUpAction, {});
  if (state.done) {
    return (
      <div className={styles.done} role="status">
        <span aria-hidden="true">✉</span>
        <h2>{t.checkEmailTitle}</h2>
        <p className={styles.intro}>{t.checkEmail.replace("{email}", state.email ?? "")}</p>
        <p className={styles.waiting}>{t.checkEmailWaiting}</p>
        <Link href="/profile">{t.checkEmailDone}</Link>
        <ConfirmWatcher />
      </div>
    );
  }
  return (
    <form className={styles.form} action={action}>
      <ErrorBox state={state} t={t} />
      <label className={styles.field}>
        <span>{t.name}</span>
        <input name="displayName" type="text" autoComplete="nickname" maxLength={40} />
        <small>{t.nameHint}</small>
      </label>
      <label className={styles.field}>
        <span>{t.email}</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email ?? ""} />
      </label>
      <label className={styles.field}>
        <span>{t.password}</span>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required />
        <small>{t.passwordHint}</small>
      </label>
      <label className={styles.check}>
        <input name="showName" type="checkbox" />
        <span>{t.showName}</span>
        <small>{t.showNameHint}</small>
      </label>
      <button className={styles.primary} type="submit" disabled={pending}>{pending ? t.signingUp : t.signUp}</button>
    </form>
  );
}

export function ForgotPasswordForm({ t }: { t: Labels }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(forgotPasswordAction, {});
  return (
    <form className={styles.form} action={action}>
      {state.done && <p className={styles.success} role="status">{t.linkSent}</p>}
      <ErrorBox state={state} t={t} />
      <label className={styles.field}>
        <span>{t.email}</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={state.email ?? ""} />
      </label>
      <button className={styles.primary} type="submit" disabled={pending}>{pending ? t.sending : t.sendLink}</button>
    </form>
  );
}

export function NewPasswordForm({ t }: { t: Labels }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePasswordAction, {});
  return (
    <form className={styles.form} action={action}>
      {state.done && (
        <p className={styles.success} role="status">
          {t.passwordSaved} <Link href="/profile">{t.profileTitle}</Link>
        </p>
      )}
      <ErrorBox state={state} t={t} />
      <label className={styles.field}>
        <span>{t.newPassword}</span>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required />
        <small>{t.passwordHint}</small>
      </label>
      <button className={styles.primary} type="submit" disabled={pending}>{t.savePassword}</button>
    </form>
  );
}
