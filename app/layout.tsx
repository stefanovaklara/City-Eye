import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Pwa from "@/app/components/pwa";
import { getI18n } from "@/lib/i18n";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getI18n();

  return {
    ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
    title: { default: t.meta.siteTitle, template: "%s | CityEye" },
    description: t.meta.siteDescription,
    applicationName: "CityEye",
    appleWebApp: { capable: true, title: "CityEye", statusBarStyle: "default" },
    openGraph: {
      type: "website",
      siteName: "CityEye",
      title: t.meta.siteTitle,
      description: t.meta.siteDescription,
      locale: locale === "mk" ? "mk_MK" : "en_US",
    },
    twitter: { card: "summary_large_image", title: t.meta.siteTitle, description: t.meta.siteDescription },
  };
}

export const viewport: Viewport = {
  themeColor: "#2b7055",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Pwa labels={t.pwa} />
        <Analytics />
      </body>
    </html>
  );
}
