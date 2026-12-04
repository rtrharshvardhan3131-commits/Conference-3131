import { SummitLoader } from "@/components/ui/summit-loader"

export default function Loading() {
  return (
    <div className="min-h-[100dvh] bg-navy">
      <SummitLoader label="Opening the committee desk" fullscreen />
    </div>
  )
}
