import type { Metadata } from "next"
import { DocumentPage } from "@/components/public/document-page"

export const metadata: Metadata = { title: "Cancellations and refunds" }

export default function RefundsPage() {
  return <DocumentPage slug="refunds" />
}
