import { ReignLogo } from "@/components/public/reign-logo"

/** Official SOVEREIGN Summit circular logo. */
export function SummitMark({ className }: { className?: string }) {
  return (
    <div className={className ?? "max-w-xs"}>
      <ReignLogo className="h-auto w-full" priority />
    </div>
  )
}
