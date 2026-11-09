"use client";

import { usePathname } from "next/navigation";

/**
 * Picks the footer for the page (third Nov 2026 doc): Palmo's game footer
 * on the home page only — "For the rest, keep the actual footer we have
 * it right now". Both are rendered on the server and handed in.
 */
export function SiteFooter({ home, rest }: { home: React.ReactNode; rest: React.ReactNode }) {
  const pathname = usePathname();
  return pathname === "/" ? home : rest;
}
