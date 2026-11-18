"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { postComment, postReply, startDiscussion, type PostError, type PostState } from "./actions";
import styles from "./community.module.css";

type Labels = Dictionary["community"];

const errorKey: Record<PostError, keyof Labels> = {
  signIn: "errSignIn",
  rate: "errRate",
  short: "errShort",
  long: "errLong",
  generic: "errGeneric",
};

function Feedback({ state, t }: { state: PostState; t: Labels }) {
  if (state.error) return <p className={styles.formError} role="alert">{t[errorKey[state.error]] as string}</p>;
  if (state.done) return <p className={styles.formDone} role="status">{t.posted}</p>;
  return null;
}

export function SignInPrompt({ t, next }: { t: Labels; next: string }) {
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <div className={styles.signInPrompt}>
      <p>{t.signInPrompt}</p>
      <div>
        <a className={styles.primarySmall} href={`/login${query}`}>{t.signIn}</a>
        <a className={styles.secondarySmall} href={`/signup${query}`}>{t.signUp}</a>
      </div>
    </div>
  );
}

export function ReplyForm({ t, mode, targetId, area, postingNote }: { t: Labels; mode: "comment" | "reply"; targetId: string; area?: string; postingNote: string }) {
  const [state, action, pending] = useActionState<PostState, FormData>(mode === "comment" ? postComment : postReply, {});
  const max = mode === "comment" ? 1000 : 2000;
  return (
    <form className={styles.postForm} action={action} key={state.done ?? "form"}>
      <input type="hidden" name={mode === "comment" ? "reportId" : "discussionId"} value={targetId} />
      {area && <input type="hidden" name="area" value={area} />}
      <label className={styles.field}>
        <span className={styles.srOnly}>{mode === "comment" ? t.commentLabel : t.replyLabel}</span>
        <textarea
          name="body"
          rows={3}
          minLength={2}
          maxLength={max}
          required
          placeholder={mode === "comment" ? t.commentPlaceholder : t.replyPlaceholder}
          defaultValue={state.error ? state.body : ""}
        />
      </label>
      <Feedback state={state} t={t} />
      <div className={styles.formFoot}>
        <small>{postingNote} {t.kindness}</small>
        <button className={styles.primarySmall} type="submit" disabled={pending}>
          {pending ? t.posting : mode === "comment" ? t.commentButton : t.replyButton}
        </button>
      </div>
    </form>
  );
}

export function StartDiscussionForm({ t, area, postingNote }: { t: Labels; area: string; postingNote: string }) {
  const [state, action, pending] = useActionState<PostState, FormData>(startDiscussion, {});
  return (
    <form className={styles.postForm} action={action}>
      <input type="hidden" name="area" value={area} />
      <fieldset className={styles.kindPicker}>
        <legend>{t.kindLabel}</legend>
        {(["discussion", "idea", "question", "alert"] as const).map((kind, index) => (
          <label key={kind} data-kind={kind}>
            <input type="radio" name="kind" value={kind} defaultChecked={index === 0} />
            <span>{t.kinds[kind]}</span>
          </label>
        ))}
      </fieldset>
      <label className={styles.field}>
        <span>{t.titleLabel}</span>
        <input name="title" required minLength={5} maxLength={120} placeholder={t.titlePlaceholder} defaultValue={state.title ?? ""} />
      </label>
      <label className={styles.field}>
        <span>{t.bodyLabel}</span>
        <textarea name="body" rows={5} required minLength={10} maxLength={4000} placeholder={t.bodyPlaceholder} defaultValue={state.body ?? ""} />
      </label>
      <Feedback state={state} t={t} />
      <div className={styles.formFoot}>
        <small>{postingNote} {t.kindness}</small>
        <button className={styles.primarySmall} type="submit" disabled={pending}>{pending ? t.posting : t.startButton}</button>
      </div>
    </form>
  );
}
