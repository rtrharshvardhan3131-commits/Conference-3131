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
  let preference = "Not recorded"
  let room = "Not assigned"
  let roommate = "Not assigned"
  let note = ""
  if (actor.id) {
    const supabase = await createServerSupabase()
    const { data, error } = await supabase
      .from("registrations")
      .select("accommodation_preference, room_number, roommate_name, room_note")
      .eq("user_id", actor.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) {
      const fallback = await supabase
        .from("registrations")
        .select("accommodation_preference")
        .eq("user_id", actor.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      preference = fallback.data?.accommodation_preference || preference
    } else {
      preference = data?.accommodation_preference || preference
      room = data?.room_number || room
      roommate = data?.roommate_name || roommate
      note = data?.room_note || ""
    }
  }

  const rows: Array<[string, string]> = [
    ["Your preference", preference],
    ["Room", room],
    ["Sharing with", roommate],
    ["Venue", site.venue.status === "published" && site.venue.name ? site.venue.name : "Venue Announcement Coming Soon"],
  ]

  return (
    <section>
      <DelegateKicker>Stay</DelegateKicker>
      <DelegateTitle>Room allocation</DelegateTitle>
      <DelegateLead>
        A room number is shown here only after the committee assigns it. Your preference is not an allocation.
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
