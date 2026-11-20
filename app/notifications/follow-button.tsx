import Link from "next/link";
import type { Dictionary } from "@/lib/dictionaries";
import type { FollowType } from "@/lib/notifications";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";
import { toggleFollow } from "./actions";
import styles from "./notifications.module.css";

type Labels = Dictionary["follow"];

const labelKey: Record<FollowType, keyof Labels> = { report: "report", discussion: "discussion", area: "area" };

/** Follow button for a report, conversation or neighborhood. Works without JavaScript. */
export default async function FollowButton({ type, id, path, t, areaLabel, compact = false }: { type: FollowType; id: string; path: string; t: Labels; areaLabel?: string; compact?: boolean }) {
  const user = await getCurrentUser();
  const hint = t.hint;
  if (!user) {
    return (
      <div className={styles.followBox}>
        <Link className={styles.followButton} href={`/login?next=${encodeURIComponent(path)}`}>{t.signIn}</Link>
      </div>
    );
  }
  let following = false;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("follows").select("target_id").eq("target_type", type).eq("target_id", id).maybeSingle();
    following = Boolean(data);
  } catch {
    following = false;
  }
  const label = type === "area" && areaLabel ? t.area.replace("{area}", areaLabel) : t[labelKey[type]];
  return (
    <form action={toggleFollow} className={styles.followBox}>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="following" value={following ? "true" : "false"} />
      <button className={styles.followButton} data-following={following || undefined} type="submit">
        {following ? `✓ ${t.following} · ${t.unfollow}` : label}
      </button>
      {!compact && <small>{hint}</small>}
    </form>
  );
}
