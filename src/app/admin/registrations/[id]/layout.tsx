import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Suspense } from "react"
import { connection } from "next/server"

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }]
}

export const metadata: Metadata = {
  title: "Registration",
  robots: { index: false, follow: false },
}

async function DynamicConnectionMarker() {
  await connection()
  return null
}

export default function RegistrationDetailLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <DynamicConnectionMarker />
      </Suspense>
    </>
  )
}