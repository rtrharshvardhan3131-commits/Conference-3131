"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import { createServerSupabase } from "@/lib/supabase/server"
import { requireActor } from "@/server/session"

/** Profile fields from registration are read-only in the delegate portal. */
export async function updateDelegateProfile(_formData: FormData) {
  return
}

async function ownedRegistration(actorId: string, registrationId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(registrationId)) return null
  const admin = createAdminClient()
  const { data } = await admin.from("registrations").select("id, status").eq("id", registrationId).eq("user_id", actorId).maybeSingle()
  return data
}

export async function submitDelegateSupport(formData: FormData) {
  const actor = await requireActor()
  const message = String(formData.get("message") ?? "").trim()
  if (message.length < 10) return
  const owned = await ownedRegistration(actor.id, String(formData.get("registration_id") ?? ""))
  const admin = createAdminClient()
  await admin.from("support_enquiries").insert({
    kind: "delegate_support",
    name: actor.email,
    email: actor.email,
    subject: "Delegate support",
    message,
    registration_id: owned?.id ?? null,
  })
}

/** Cancellation requests are disabled — registrations are final. */
export async function requestCancellation(_formData: FormData) {
  return
}
