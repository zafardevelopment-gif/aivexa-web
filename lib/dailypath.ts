import type { Metadata } from "next";
import type { LandingApp } from "@/components/LocalizedAppLanding";
import type { LandingContent } from "@/lib/landing-i18n";
import { siteConfig } from "@/lib/seo/config";

export const DAILYPATH_SUPPORT_EMAIL = "aivexallp@gmail.com";

export const dailyPathApp: LandingApp = {
  name: "DailyPath",
  basePath: "/dailypath",
  langs: ["en"],
  icon: "/dailypath/dailypath-icon.svg",
  playUrl: () => "https://play.google.com/store",
  playUrlClean: "https://play.google.com/store",
  badgeImg: "",
  category: "GameApplication",
  subCategory: "Offline puzzle & maths practice",
  schemaType: "MobileApplication",
  absoluteTitle: true,
  noKeywords: true,
  alternateNames: ["DailyPath: Offline Puzzles & Math Quest", "DailyPath by AIVEXA"],
  privacyHref: "/dailypath-privacy",
  supportEmail: DAILYPATH_SUPPORT_EMAIL,
  screenshots: [],
  brandStyle: {
    "--cv-green": "#184c43",
    "--cv-green-d": "#122d33",
    "--cv-green-l": "#d8f2e7",
  } as React.CSSProperties,
  heroBackground:
    "radial-gradient(1100px 480px at 85% 10%, #d8f2e7 0%, transparent 60%), linear-gradient(180deg, #f3f7f5 0%, #fff 100%)",
  h1Gradient: "linear-gradient(90deg, #122d33, #11584a)",
  bandBackground: "linear-gradient(135deg, #122d33 0%, #184c43 60%, #11584a 100%)",
  stepBackground: "linear-gradient(135deg, #184c43, #122d33)",
  heroVisual: "card",
  comingSoon: true,
};

export const dailyPathContent: LandingContent = {
  title: "DailyPath: Offline Puzzle & Math Quest App for Android | AIVEXA LLP",
  desc: "DailyPath is an offline puzzle and maths-practice Android app by AIVEXA LLP. No login, no ads, and all game progress stays on your device.",
  keywords: [],
  h1Rest: "Offline Puzzles & Math Quest for Android",
  sub: "Play daily logic puzzles and practise Class 3–10 maths completely offline. No account, no ads, and no remote tracking — your progress stays on your device.",
  trust: ["✅ Works 100% offline", "🔒 No login or ads", "📱 Progress saved on-device"],
  what: [
    "DailyPath is an offline puzzle and maths-practice Android app built by AIVEXA LLP.",
    "It combines quick daily puzzles with Math Quest practice for Class 3–10, while keeping everything simple and private: there is no account system, no advertising, no in-app purchases, and no remote analytics. Your puzzle progress, scores, streaks, and settings stay in local storage on your device.",
  ],
  featuresTitle: "Built for focused, offline play",
  features: [
    {
      icon: "🧩",
      title: "Offline Puzzle Play",
      text: "Enjoy logic puzzles anytime without an internet connection. Resume unfinished games right where you left off.",
    },
    {
      icon: "🧮",
      title: "Math Quest (Class 3–10)",
      text: "Practise maths by selecting your class level from Class 3 to Class 10. Choosing a class sets difficulty — no profile or age check needed.",
    },
    {
      icon: "🔥",
      title: "Scores & Streaks On-Device",
      text: "Your puzzle scores, streaks, settings, and Math Quest progress are stored locally on your device and never sent to AIVEXA LLP.",
    },
    {
      icon: "📤",
      title: "Optional Result Sharing",
      text: "Tap Share result whenever you want to send your puzzle result as text through Android's share sheet to an app or person you choose.",
    },
    {
      icon: "🚫",
      title: "No Login, No Ads",
      text: "Open and play immediately. This release has no sign-up, no advertising, no in-app purchases, and no remote analytics.",
    },
    {
      icon: "🗑️",
      title: "Simple Data Control",
      text: "Clear app storage in Android Settings or uninstall DailyPath at any time to remove all local progress and settings.",
    },
  ],
  steps: [
    {
      title: "Open DailyPath",
      text: "Launch the app and start playing right away — no sign-up, phone number, or personal details required.",
    },
    {
      title: "Pick a puzzle or class",
      text: "Play a daily puzzle or choose a Class 3–10 level in Math Quest to match your preferred difficulty.",
    },
    {
      title: "Play offline anytime",
      text: "Scores, streaks, and unfinished games are saved automatically in your device's local storage.",
    },
    {
      title: "Share only if you want",
      text: "Use Share result to send your score as text via Android's share sheet, or keep everything private on-device.",
    },
  ],
  audience: [
    "Students in Class 3–10 practising maths offline",
    "Puzzle players who want a calm daily challenge without ads",
    "Parents looking for a privacy-first app with no account or tracking",
    "Commuters and travellers who want games that work without mobile data",
  ],
  price: "Free offline Android app. No ads, no in-app purchases, and no account required.",
  faqs: [
    {
      q: "Does DailyPath require an internet connection or login?",
      a: "No. DailyPath works offline and does not ask for an account, name, email, phone number, or location.",
    },
    {
      q: "Where is my game progress stored?",
      a: "Puzzle progress, scores, streaks, settings, a locally generated game identifier, and Math Quest practice progress are stored locally on your device.",
    },
    {
      q: "Does DailyPath have ads or analytics trackers?",
      a: "No. The current offline release has no advertising, no in-app purchases, and no remote analytics.",
    },
    {
      q: "How does Math Quest work for Class 3–10?",
      a: "Selecting a class from Class 3–10 simply sets the question difficulty. It is not an age check and does not create a profile.",
    },
    {
      q: "What happens when I tap Share result?",
      a: "DailyPath opens Android's standard share sheet with your puzzle result as text so you can choose where to send it. Nothing is sent automatically.",
    },
    {
      q: "How can I delete my saved data?",
      a: "Open Android Settings, select DailyPath, and clear app storage, or uninstall the app. That removes all local progress and settings.",
    },
  ],
  heroCard: {
    greet: "Offline build · Android",
    next: "Math Quest + Puzzles",
    prayer: "Class 3–10",
    remaining: "No login · No ads · On-device storage",
  },
  ctaTitle: "DailyPath is coming soon to Google Play",
  ctaText: "Offline puzzles and Class 3–10 Math Quest with zero ads and on-device privacy.",
};

export const dailyPathMetadata: Metadata = {
  title: { absolute: dailyPathContent.title },
  description: dailyPathContent.desc,
  keywords: null,
  alternates: { canonical: "/dailypath" },
  openGraph: {
    title: dailyPathContent.title,
    description: dailyPathContent.desc,
    url: "/dailypath",
    type: "website",
    siteName: siteConfig.name,
    locale: "en",
    images: [{ url: "/aivexa-logo.png", width: 512, height: 512, alt: "DailyPath by AIVEXA LLP" }],
  },
  twitter: {
    card: "summary",
    title: dailyPathContent.title,
    description: dailyPathContent.desc,
    images: ["/aivexa-logo.png"],
  },
};
