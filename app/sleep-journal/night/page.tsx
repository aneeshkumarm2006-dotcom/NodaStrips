import type { Metadata } from "next";
import { JournalListing } from "@/components/JournalListing";
import { JOURNAL_NAME, JOURNAL_SIDES } from "@/lib/brand";

const side = JOURNAL_SIDES.night;

export const metadata: Metadata = {
  title: `${side.title} — ${JOURNAL_NAME} — NODA`,
  description: side.description,
};

export default function JournalNightPage() {
  return <JournalListing side="night" />;
}
