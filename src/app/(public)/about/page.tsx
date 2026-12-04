import type { Metadata } from "next"
import { DocumentPage } from "@/components/public/document-page"
import { HostClubsSection } from "@/components/public/host-clubs"

export const metadata: Metadata = {
  title: "About",
  description: "Why The SOVEREIGN Summit exists, and what Rotaract District 3131 delegates can expect.",
}

export default function AboutPage() {
  return (
    <>
      <DocumentPage slug="about" />
      <HostClubsSection tone="dark" />
    </>
  )
}
