"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { updateProfileAction, type AuthState } from "@/app/auth/actions";
import styles from "@/app/auth/auth.module.css";

export default function ProfileForm({ t, displayName, showName }: { t: Dictionary["auth"]; displayName: string; showName: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(updateProfileAction, {});
  return (
    <form className={styles.form} action={action}>
      {state.done && <p className={styles.success} role="status">{t.saved}</p>}
      {state.error && <p className={styles.error} role="alert">{state.error === "name" ? t.errName : t.errGeneric}</p>}
      <label className={styles.field}>
        <span>{t.name}</span>
        <input name="displayName" type="text" autoComplete="nickname" maxLength={40} defaultValue={displayName} />
        <small>{t.nameHint}</small>
      </label>
      <label className={styles.check}>
        <input name="showName" type="checkbox" defaultChecked={showName} />
        <span>{t.showName}</span>
        <small>{t.showNameHint}</small>
      </label>
      <button className={styles.primary} type="submit" disabled={pending}>{t.save}</button>
    </form>
  );
}
