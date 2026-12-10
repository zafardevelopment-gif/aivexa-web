import type { Metadata } from "next";
import { miftah, miftahPlayUrl, MIFTAH_PLAY_URL_CLEAN, MIFTAH_PACKAGE } from "@/lib/miftah";
import { calivo, calivoPlayUrl, CALIVO_PLAY_URL_CLEAN, CALIVO_PACKAGE, PLAY_BADGE_IMG } from "@/lib/calivo";
import { blogPosts } from "@/lib/blog-posts";
import { siteConfig } from "@/lib/seo/config";
import { LANG_META, type LandingContent, type LangCode } from "@/lib/landing-i18n";
import { langPath, type LandingApp } from "@/components/LocalizedAppLanding";
import { MIFTAH_CONTENT, MIFTAH_LANGS } from "./miftah-content";
import { CALIVO_CONTENT, CALIVO_LANGS } from "./calivo-content";
import { UNSCROLL_CONTENT, UNSCROLL_LANGS } from "./unscroll-content";
import { unscroll, unscrollPlayUrl, UNSCROLL_PLAY_URL_CLEAN, UNSCROLL_PACKAGE, UNSCROLL_ON_PLAY } from "@/lib/unscroll-app";

const GOLD = "#C7A25A";

export const miftahApp: LandingApp = {
  name: "Miftah",
  basePath: "/miftah",
  langs: MIFTAH_LANGS,
  icon: "/miftah/miftah-icon.png",
  playUrl: miftahPlayUrl,
  playUrlClean: MIFTAH_PLAY_URL_CLEAN,
  badgeImg: PLAY_BADGE_IMG,
  category: "LifestyleApplication",
  subCategory: "Prayer times, Quran, Islamic app",
  alternateNames: ["Miftah: Prayer Times & Quran", "Miftah Namaz Time", "مفتاح", "मिफ़्ताह"],
  privacyHref: "/miftah-privacy",
  supportEmail: miftah.supportEmail,
  screenshots: miftah.screenshots,
  brandStyle: { "--cv-green": "#2F5D50", "--cv-green-d": "#1E4438", "--cv-green-l": "#F4EEDF" } as React.CSSProperties,
  heroBackground: "radial-gradient(1200px 500px at 85% 10%, #EFE4C6 0%, transparent 60%), linear-gradient(180deg, #FAF7EE 0%, #fff 100%)",
  h1Gradient: `linear-gradient(90deg, #1E4438, ${GOLD})`,
  bandBackground: "linear-gradient(135deg, #1E4438 0%, #2F5D50 60%, #4A7F6C 100%)",
  stepBackground: "linear-gradient(135deg, #2F5D50, #1E4438)",
  heroVisual: "card",
  posts: blogPosts.filter((p) => p.cta === "miftah").slice(0, 10),
};

export const calivoApp: LandingApp = {
  name: "CALIVO AI",
  basePath: "/calivo-ai",
  langs: CALIVO_LANGS,
  icon: "/calivo/calivo-icon.png",
  playUrl: calivoPlayUrl,
  playUrlClean: CALIVO_PLAY_URL_CLEAN,
  badgeImg: PLAY_BADGE_IMG,
  category: "HealthApplication",
  subCategory: "Calorie counter, diet planner",
  alternateNames: ["CALIVO AI: Calorie Counter"],
  privacyHref: "/calivo-ai/privacy-policy",
  supportEmail: calivo.supportEmail,
  screenshots: [...calivo.screenshots],
  heroVisual: "phones",
  footNote: "CALIVO AI provides estimates for general wellness and is not medical advice.",
  posts: blogPosts.filter((p) => p.cta === "calivo").slice(0, 6),
};

export const unscrollApp: LandingApp = {
  name: "Unscroll",
  basePath: "/unscroll",
  langs: UNSCROLL_LANGS,
  icon: "/unscroll/unscroll-icon.png",
  playUrl: unscrollPlayUrl,
  playUrlClean: UNSCROLL_PLAY_URL_CLEAN,
  badgeImg: PLAY_BADGE_IMG,
  category: "LifestyleApplication",
  subCategory: "Screen time, parental control, app blocker",
  alternateNames: ["Unscroll: Screen Time & Parental Control", "Unscroll by AIVEXA"],
  privacyHref: "/unscroll/privacy-policy",
  supportEmail: unscroll.supportEmail,
  screenshots: [
    { src: "/unscroll/shots/screenshot-1-today.webp", alt: "Unscroll Today screen showing daily screen time and app limits" },
    { src: "/unscroll/shots/screenshot-2-limits.webp", alt: "Unscroll app-wise time limits screen" },
    { src: "/unscroll/shots/screenshot-3-family.webp", alt: "Unscroll family mode where parents set rules for a child's phone" },
    { src: "/unscroll/shots/screenshot-4-extra-time.webp", alt: "Unscroll extra-time request from child to parent" },
    { src: "/unscroll/shots/screenshot-5-focus.webp", alt: "Unscroll focus mode and study schedule" },
    { src: "/unscroll/shots/screenshot-6-weekly-report.webp", alt: "Unscroll weekly screen time report" },
    { src: "/unscroll/shots/screenshot-7-child.webp", alt: "Unscroll child view with remaining time" },
    { src: "/unscroll/shots/screenshot-8-privacy.webp", alt: "Unscroll privacy: no ads, no data selling" },
  ],
  brandStyle: { "--cv-green": "#2F6F5E", "--cv-green-d": "#1F4F43", "--cv-green-l": "#EEF4F1" } as React.CSSProperties,
  heroBackground: "radial-gradient(1100px 480px at 85% 10%, #DDEFE8 0%, transparent 60%), linear-gradient(180deg, #F6FAF8 0%, #fff 100%)",
  h1Gradient: "linear-gradient(90deg, #1F4F43, #2F6F5E)",
  bandBackground: "linear-gradient(135deg, #1F4F43 0%, #2F6F5E 60%, #4E8C7A 100%)",
  stepBackground: "linear-gradient(135deg, #2F6F5E, #1F4F43)",
  heroVisual: "card",
  comingSoon: !UNSCROLL_ON_PLAY,
};

export function contentFor(app: "miftah" | "calivo" | "unscroll", lang: string): LandingContent | null {
  const map = app === "miftah" ? MIFTAH_CONTENT : app === "unscroll" ? UNSCROLL_CONTENT : CALIVO_CONTENT;
  return map[lang] ?? null;
}

/** Metadata with canonical + hreflang alternates for every language. */
export function landingMetadata(app: LandingApp, lang: LangCode, c: LandingContent, ogImage: string, packageId: string): Metadata {
  const path = langPath(app, lang);
  const languages: Record<string, string> = {};
  for (const l of app.langs) languages[LANG_META[l].hreflang] = langPath(app, l);
  languages["x-default"] = app.basePath;
  return {
    title: c.title,
    description: c.desc,
    keywords: c.keywords,
    alternates: { canonical: path, languages },
    openGraph: {
      title: c.title,
      description: c.desc,
      url: path,
      type: "website",
      siteName: siteConfig.name,
      locale: lang,
      images: [{ url: ogImage, width: 1200, height: 630, alt: c.title }],
    },
    twitter: { card: "summary_large_image", title: c.title, description: c.desc, images: [ogImage] },
    other: { "google-play-app": `app-id=${packageId}` },
  };
}

export const MIFTAH_OG = "/miftah/miftah-og.png";
export const CALIVO_OG = "/calivo/calivo-og.png";
export const UNSCROLL_OG = "/unscroll/unscroll-og.png";
export { MIFTAH_PACKAGE, CALIVO_PACKAGE, UNSCROLL_PACKAGE };
