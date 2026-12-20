"use client";

import { usePathname } from "next/navigation";
import { IntroLoader } from "@/components/IntroLoader";
import { ScrollProgress } from "@/components/ScrollProgress";
import { CrosshairCursor } from "@/components/CrosshairCursor";
import { CoordinateReadout } from "@/components/CoordinateReadout";
import { SheetIndexRail } from "@/components/SheetIndexRail";

export function PublicChrome() {
  const path = usePathname();
  if (path === "/admin" || path === "/yayinlar" || path.startsWith("/yayinlar/")) return null;
  return <>
    <IntroLoader />
    <ScrollProgress />
    <CoordinateReadout />
    <CrosshairCursor />
    <SheetIndexRail />
  </>;
}
