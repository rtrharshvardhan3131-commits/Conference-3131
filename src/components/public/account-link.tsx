import Link from "next/link"
import { isStaff } from "@/domain/permissions"
import { getActor } from "@/server/session"

export async function AccountLink() {
  const actor = await getActor()
  // Public login CTA stays hidden until registration opens to delegates.
  if (!actor) return null
  const href = isStaff(actor.roles) ? "/admin" : "/delegate"
  const label = isStaff(actor.roles) ? "Administration" : "Delegate portal"
  return (
    <Link href={href} className="hover:text-cranberry-deep">
      {label}
    </Link>
  )
}
