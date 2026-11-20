import type { Dictionary, Locale } from "./dictionaries";
import { areaName } from "./community";
import { normalizeStatus } from "./reports";

export type NotificationKind = "status" | "comment" | "official" | "discussion" | "reply";

export type NotificationRow = {
  id: string;
  kind: NotificationKind;
  report_id: string | null;
  discussion_id: string | null;
  area: string | null;
  title: string | null;
  status: string | null;
  actor_name: string | null;
  excerpt: string | null;
  read_at: string | null;
  created_at: string;
};

export type FollowType = "report" | "discussion" | "area";

/** Where a notification should take the reader. */
export function notificationHref(row: NotificationRow) {
  if (row.kind === "status" && row.report_id) return `/reports/${row.report_id}`;
  if ((row.kind === "comment" || row.kind === "official") && row.report_id) return `/reports/${row.report_id}#conversation`;
  if (row.kind === "discussion" && row.discussion_id && row.area) return `/neighborhoods/${row.area}/${row.discussion_id}`;
  if (row.kind === "reply" && row.discussion_id && row.area) return `/neighborhoods/${row.area}/${row.discussion_id}#replies`;
  return "/notifications";
}

/** Short, plain sentence describing a notification, in the reader's language. */
export function notificationText(row: NotificationRow, t: Dictionary, locale: Locale) {
  const n = t.notifications;
  const title = row.title ?? "";
  switch (row.kind) {
    case "status":
      return n.status.replace("{status}", t.status[normalizeStatus(row.status)]).replace("{title}", title);
    case "comment":
      return n.comment.replace("{title}", title);
    case "official":
      return n.official.replace("{title}", title);
    case "discussion":
      return n.discussion.replace("{area}", row.area ? areaName(row.area, locale) : "").replace("{title}", title);
    case "reply":
      return n.reply.replace("{title}", title);
    default:
      return title;
  }
}
