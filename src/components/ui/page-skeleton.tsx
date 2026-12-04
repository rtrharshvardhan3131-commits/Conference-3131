import { SummitLoader } from "@/components/ui/summit-loader"

/** Route / Suspense loading UI — bouncing conference logo. */
export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return <SummitLoader label={label} fullscreen />
}
