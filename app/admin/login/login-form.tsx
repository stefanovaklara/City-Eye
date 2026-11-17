"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { signIn, type LoginState } from "../actions";
import styles from "../admin.module.css";

export default function LoginForm({ t }: { t: Dictionary["admin"] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const error = state.error === "invalid" ? t.errInvalid : state.error === "notAdmin" ? t.errNotAdmin : state.error ? t.errGeneric : null;

  return (
    <form className={styles.loginForm} action={action}>
      {error && <p className={styles.loginError} role="alert">{error}</p>}
      <label>
        <span>{t.email}</span>
        <input name="email" type="email" autoComplete="username" required defaultValue={state.email ?? ""} />
      </label>
      <label>
        <span>{t.password}</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className={styles.primary} type="submit" disabled={pending}>{pending ? t.signingIn : t.signIn}</button>
    </form>
  );
}
