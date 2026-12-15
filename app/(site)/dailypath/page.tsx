import type { Metadata } from "next";
import "../calivo-ai/calivo.css";
import LocalizedAppLanding from "@/components/LocalizedAppLanding";
import { dailyPathApp, dailyPathContent, dailyPathMetadata } from "@/lib/dailypath";

export const metadata: Metadata = dailyPathMetadata;

export default function DailyPathPage() {
  return <LocalizedAppLanding app={dailyPathApp} lang="en" c={dailyPathContent} />;
}
