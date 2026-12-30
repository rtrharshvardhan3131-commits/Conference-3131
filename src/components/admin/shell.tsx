import Link from "next/link"
import { Suspense } from "react"
import { signOut } from "@/app/actions/auth"
import { AdminMenu } from "@/components/admin/admin-menu"
import { AdminNav } from "@/components/admin/nav"
import { DistrictLogo } from "@/components/public/district-logo"
import { PageSkeleton } from "@/components/ui/page-skeleton"
import { staffNavigation } from "@/domain/permissions"
import { requireActor } from "@/server/session"

async function AdminMenuSlot() {
  const actor = await requireActor()
  const role = actor.roles[0]?.replaceAll("_", " ") ?? "staff"
  return <AdminMenu links={staffNavigation(actor.roles)} role={role} email={actor.email} />
}

async function AdminDesktopNav() {
  const actor = await requireActor()
  const role = actor.roles[0]?.replaceAll("_", " ") ?? "staff"
  return (
    <aside className="admin-sidebar hidden lg:flex lg:min-h-screen lg:flex-col">
      <div className="px-5 py-6">
        <Link href="/admin" aria-label="Rotaract District 3131">
          <DistrictLogo className="h-11 w-auto" />
        </Link>
        <p className="mt-4 text-sm tracking-[0.16em] text-gold/80 uppercase">Committee desk</p>
        <p className="mt-1 font-serif text-2xl text-ivory">SOVEREIGN</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        <AdminNav links={staffNavigation(actor.roles)} />
      </div>
      <div className="border-t border-white/10 px-5 py-5">
        <p className="text-xs tracking-[0.14em] text-gold uppercase">{role}</p>
        <p className="mt-1 truncate text-sm text-ivory/70">{actor.email}</p>
        <form action={signOut} className="mt-4">
          <button className="text-sm text-ivory/70 underline decoration-gold/60 underline-offset-4">Sign out</button>
        </form>
      </div>
    </aside>
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const testMode = process.env.VERCEL_ENV !== "production"
  return (
    <div className="admin-shell min-h-screen lg:grid lg:grid-cols-[17.5rem_1fr]">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 bg-navy/95 px-4 py-3 text-ivory backdrop-blur lg:hidden">
        <Link href="/" className="min-w-0" aria-label="Rotaract District 3131">
          <DistrictLogo className="h-9 w-auto max-w-full" />
        </Link>
        <Suspense fallback={<span className="border border-ivory/40 px-3 py-2 text-sm">Menu</span>}>
          <AdminMenuSlot />
        </Suspense>
      </header>
      <Suspense fallback={<aside className="admin-sidebar hidden lg:block lg:min-h-screen" />}>
        <AdminDesktopNav />
      </Suspense>
      <div className="desk admin-main min-w-0 px-4 py-6 md:px-8 lg:px-10 lg:py-8">
        {testMode ? (
          <p className="mb-4 rounded-xl border border-cranberry bg-cranberry px-4 py-3 text-sm font-semibold tracking-[0.14em] text-white uppercase" role="status">
            Test mode — allowlisted registrations may be marked as test
          </p>
        ) : null}
        <Suspense fallback={<PageSkeleton label="Opening the committee desk" />}>
          {children}
        </Suspense>
      </div>
    </div>
  )
}
