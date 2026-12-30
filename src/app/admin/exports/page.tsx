import { AdminPageHeader } from "@/components/admin/insight-ui"
import { hasPermission } from "@/domain/permissions"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function ExportsPage() {
  const actor = await requirePermission("export_registrations")
  const finance = hasPermission(actor.roles, "export_finance")
  const links = [
    {
      href: "/api/admin/exports/registrations",
      title: "Registrations CSV",
      detail: "Full registration export including role, club, zone, Rotary ID, T-shirt, and gender.",
    },
    {
      href: "/api/admin/exports/registration-desk",
      title: "Club desk list",
      detail: "Compact club list for desk and check-in use.",
    },
    {
      href: "/api/admin/exports/interest-signups",
      title: "Interest signups CSV",
      detail: "People who signed up for updates before registration.",
    },
  ]
  if (finance) {
    links.splice(1, 0, {
      href: "/api/admin/exports/payments",
      title: "Payments CSV",
      detail: "Payment rows for finance reconciliation.",
    })
  }
  return (
    <section>
      <AdminPageHeader
        title="Exports"
        summary="Download the current live tables. These files always reflect the latest database state."
      />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {links.map((link) => (
          <a key={link.href} href={link.href} className="admin-card block px-5 py-5 transition hover:border-gold">
            <h2 className="font-serif text-2xl text-navy">{link.title}</h2>
            <p className="mt-2 text-sm text-slate">{link.detail}</p>
            <span className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline decoration-gold underline-offset-4">
              Download
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
