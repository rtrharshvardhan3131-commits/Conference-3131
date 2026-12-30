import { connection } from "next/server"
import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/shell"
import { isStaff } from "@/domain/permissions"
import { requireActor } from "@/server/session"

export const instant = false

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Committee desk never opens publicly. Unauthenticated visitors go to /login;
  // signed-in delegates without a staff role go to the delegate portal.
  await connection()
  const actor = await requireActor()
  if (!isStaff(actor.roles)) redirect("/delegate")
  return <AdminShell>{children}</AdminShell>
}
