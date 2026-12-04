import { SummitLoader } from "@/components/ui/summit-loader"

export default function Loading() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-navy">
      <SummitLoader label="Opening The SOVEREIGN Summit" fullscreen />
    </div>
  )
}
