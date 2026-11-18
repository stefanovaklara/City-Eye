import type { Locale } from "./dictionaries";

export type AreaKind = "municipality" | "city";
export type Area = { slug: string; mk: string; en: string; kind: AreaKind; parent?: string };

// Skopje municipalities first (where most neighbors are), then other cities.
export const areas: Area[] = [
  { slug: "karposh", mk: "Карпош", en: "Karposh", kind: "municipality", parent: "skopje" },
  { slug: "centar", mk: "Центар", en: "Centar", kind: "municipality", parent: "skopje" },
  { slug: "aerodrom", mk: "Аеродром", en: "Aerodrom", kind: "municipality", parent: "skopje" },
  { slug: "kisela-voda", mk: "Кисела Вода", en: "Kisela Voda", kind: "municipality", parent: "skopje" },
  { slug: "gazi-baba", mk: "Гази Баба", en: "Gazi Baba", kind: "municipality", parent: "skopje" },
  { slug: "gjorche-petrov", mk: "Ѓорче Петров", en: "Gjorče Petrov", kind: "municipality", parent: "skopje" },
  { slug: "butel", mk: "Бутел", en: "Butel", kind: "municipality", parent: "skopje" },
  { slug: "chair", mk: "Чаир", en: "Čair", kind: "municipality", parent: "skopje" },
  { slug: "shuto-orizari", mk: "Шуто Оризари", en: "Šuto Orizari", kind: "municipality", parent: "skopje" },
  { slug: "saraj", mk: "Сарај", en: "Saraj", kind: "municipality", parent: "skopje" },
  { slug: "bitola", mk: "Битола", en: "Bitola", kind: "city" },
  { slug: "kumanovo", mk: "Куманово", en: "Kumanovo", kind: "city" },
  { slug: "prilep", mk: "Прилеп", en: "Prilep", kind: "city" },
  { slug: "tetovo", mk: "Тетово", en: "Tetovo", kind: "city" },
  { slug: "ohrid", mk: "Охрид", en: "Ohrid", kind: "city" },
  { slug: "veles", mk: "Велес", en: "Veles", kind: "city" },
  { slug: "shtip", mk: "Штип", en: "Štip", kind: "city" },
  { slug: "strumica", mk: "Струмица", en: "Strumica", kind: "city" },
  { slug: "kavadarci", mk: "Кавадарци", en: "Kavadarci", kind: "city" },
  { slug: "gostivar", mk: "Гостивар", en: "Gostivar", kind: "city" },
  { slug: "kochani", mk: "Кочани", en: "Kočani", kind: "city" },
  { slug: "struga", mk: "Струга", en: "Struga", kind: "city" },
  { slug: "other", mk: "Друго место", en: "Somewhere else", kind: "city" },
];

const bySlug = new Map(areas.map((area) => [area.slug, area]));

export function findArea(slug: string | null | undefined) {
  return slug ? bySlug.get(slug) ?? null : null;
}

export function areaName(slug: string, locale: Locale) {
  const area = bySlug.get(slug);
  return area ? area[locale] : slug;
}

export const discussionKinds = ["discussion", "idea", "question", "alert"] as const;
export type DiscussionKind = (typeof discussionKinds)[number];

export function isDiscussionKind(value: unknown): value is DiscussionKind {
  return typeof value === "string" && (discussionKinds as readonly string[]).includes(value);
}

export type CommunityPost = {
  id: string;
  user_id: string | null;
  author_name: string | null;
  body: string;
  is_official: boolean;
  hidden: boolean;
  created_at: string;
};

export type ReportComment = CommunityPost & { report_id: string };
export type DiscussionReply = CommunityPost & { discussion_id: string };
export type Discussion = CommunityPost & {
  area: string;
  kind: DiscussionKind;
  title: string;
  reply_count: number;
  last_activity_at: string;
};

export type FlagTarget = "comment" | "discussion" | "reply";
