"use client";

import { usePathname } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { IntroLoader } from "@/components/IntroLoader";
import { ScrollProgress } from "@/components/ScrollProgress";
import { CrosshairCursor } from "@/components/CrosshairCursor";
import { CoordinateReadout } from "@/components/CoordinateReadout";
import { SheetIndexRail } from "@/components/SheetIndexRail";

export function PublicChrome() {
  const path = usePathname();
  if (path === "/admin" || path.startsWith("/admin/") || path === "/yonetim-giris" || path === "/parola-yenile") return null;
  if (path === "/yayinlar" || path.startsWith("/yayinlar/")) return <Analytics />;
  return <>
    <Analytics />
    <IntroLoader />
    <ScrollProgress />
    <CoordinateReadout />
    <CrosshairCursor />
    <SheetIndexRail />
  </>;
}
