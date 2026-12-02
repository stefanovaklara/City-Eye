"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction, type DeleteState } from "@/app/auth/actions";
import type { Dictionary } from "@/lib/dictionaries";
import authStyles from "@/app/auth/auth.module.css";
import styles from "./profile.module.css";

export default function DeleteAccount({ t }: { t: Dictionary["auth"] }) {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, {});
  const [typed, setTyped] = useState("");
  const word = t.deleteWord;
  const ready = typed.trim().toLocaleUpperCase() === word;

  return (
    <details className={styles.danger}>
      <summary>{t.deleteTitle}</summary>
      <form className={authStyles.form} action={action}>
        <p className={styles.note}>{t.deleteText}</p>
        {state.error && <p className={authStyles.error} role="alert">{state.error === "confirm" ? t.deleteMismatch : t.deleteError}</p>}
        <label className={authStyles.field}>
          <span>{t.deleteConfirm}</span>
          <input name="confirm" type="text" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
        </label>
        <button className={styles.dangerButton} type="submit" disabled={!ready || pending}>{t.deleteButton}</button>
      </form>
    </details>
  );
}
