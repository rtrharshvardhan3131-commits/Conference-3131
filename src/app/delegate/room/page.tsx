import {
  DelegateCard,
  DelegateDl,
  DelegateKicker,
  DelegateLead,
  DelegateTitle,
} from "@/components/delegate/page-chrome"
import { createServerSupabase } from "@/lib/supabase/server"
import { getCachedPublicSite } from "@/server/content"
import { requireActor } from "@/server/session"

export const instant = false

export default async function DelegateRoomPage() {
  const actor = await requireActor()
  const site = await getCachedPublicSite()
  let room = "Not assigned"
  let roommate = "Not assigned"
  let note = ""
  if (actor.id) {
    const supabase = await createServerSupabase()
    const { data } = await supabase
      .from("registrations")
      .select("room_number, roommate_name, room_note")
      .eq("user_id", actor.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    room = data?.room_number || room
    roommate = data?.roommate_name || roommate
    note = data?.room_note || ""
  }

  const rows: Array<[string, string]> = [
    ["Room", room],
    ["Sharing with", roommate],
    ["Venue", site.venue.status === "published" && site.venue.name ? site.venue.name : "Venue Announcement Coming Soon"],
  ]

  return (
    <section>
      <DelegateKicker>Stay</DelegateKicker>
      <DelegateTitle>Room allocation</DelegateTitle>
      <DelegateLead>
        A room number is shown here only after the committee assigns it.
      </DelegateLead>

      <DelegateCard className="mt-8 max-w-3xl">
        <DelegateDl rows={rows} />
      </DelegateCard>

      {note ? (
        <DelegateCard className="mt-4 max-w-3xl">
          <p className="text-sm text-slate">{note}</p>
        </DelegateCard>
      ) : null}
      {site.venue.accommodation ? (
        <p className="mt-6 max-w-3xl text-sm text-slate">{site.venue.accommodation}</p>
      ) : null}
    </section>
  )
}
