import type { MetadataRoute } from "next";
import { areas } from "@/lib/community";
import { getAllReports } from "@/lib/report-queries";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://cityeye-mk.vercel.app").replace(/\/$/, "");

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/reports`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${siteUrl}/map`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${siteUrl}/report`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/neighborhoods`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${siteUrl}/stats`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
  const neighborhoods = areas.map((area) => ({ url: `${siteUrl}/neighborhoods/${area.slug}`, changeFrequency: "daily" as const, priority: 0.5 }));

  const { reports } = await getAllReports();
  const reportPages = reports.slice(0, 5000).map((report) => ({
    url: `${siteUrl}/reports/${encodeURIComponent(String(report.id))}`,
    lastModified: report.created_at ? new Date(report.created_at) : undefined,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...pages, ...neighborhoods, ...reportPages];
}
