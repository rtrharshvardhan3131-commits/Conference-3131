import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { isSupabaseConfigured } from "@/lib/env"
import { logServerError } from "@/server/errors"

export type RegistrationAccessSnapshot = {
  mode: "open" | "queue" | "queued" | "admitted" | "checkout" | "full" | "closed"
  slabId: string | null
  slabName: string | null
  quantityLimit: number | null
  seatsHeld: number | null
  remaining: number | null
  requiresToken: boolean
  accessToken: string | null
  expiresAt: string | null
  position: number | null
  message: string | null
}

function asSnapshot(data: Record<string, unknown> | null): RegistrationAccessSnapshot {
  const modeRaw = typeof data?.mode === "string" ? data.mode : "closed"
  const mode = (
    ["open", "queue", "queued", "admitted", "checkout", "full", "closed"].includes(modeRaw) ? modeRaw : "closed"
  ) as RegistrationAccessSnapshot["mode"]
  return {
    mode,
    slabId: typeof data?.slab_id === "string" ? data.slab_id : null,
    slabName: typeof data?.slab_name === "string" ? data.slab_name : null,
    quantityLimit: typeof data?.quantity_limit === "number" ? data.quantity_limit : null,
    seatsHeld: typeof data?.seats_held === "number" ? data.seats_held : null,
    remaining: typeof data?.remaining === "number" ? data.remaining : null,
    requiresToken: data?.requires_token === true,
    accessToken: typeof data?.access_token === "string" ? data.access_token : null,
    expiresAt: typeof data?.expires_at === "string" ? data.expires_at : null,
    position: typeof data?.position === "number" ? data.position : null,
    message: typeof data?.message === "string" ? data.message : null,
  }
}

function closedSnapshot(message: string): RegistrationAccessSnapshot {
  return {
    mode: "closed",
    slabId: null,
    slabName: null,
    quantityLimit: null,
    seatsHeld: null,
    remaining: null,
    requiresToken: false,
    accessToken: null,
    expiresAt: null,
    position: null,
    message,
  }
}

function publicSnapshot(snapshot: RegistrationAccessSnapshot): RegistrationAccessSnapshot {
  return {
    ...snapshot,
    quantityLimit: null,
    seatsHeld: null,
    remaining: null,
  }
}

export async function claimRegistrationAccess(
  sessionKey: string,
  slabId?: string | null,
  heartbeat = false,
): Promise<RegistrationAccessSnapshot> {
  if (!isSupabaseConfigured()) {
    return closedSnapshot("Registration is not connected yet.")
  }
  const admin = createAdminClient()
  const { data, error } = await admin.rpc("claim_registration_access", {
    p_session_key: sessionKey,
    p_slab_id: slabId || null,
    p_heartbeat: heartbeat === true,
  })
  if (error) {
    logServerError("registration_access", error)
    return closedSnapshot("Registration access could not be checked. Refresh and try again.")
  }
  return publicSnapshot(asSnapshot((data ?? null) as Record<string, unknown> | null))
}

export async function beginRegistrationCheckout(
  sessionKey: string,
  accessToken: string,
): Promise<RegistrationAccessSnapshot> {
  if (!isSupabaseConfigured()) {
    return closedSnapshot("Registration is not connected yet.")
  }
  const admin = createAdminClient()
  const { data, error } = await admin.rpc("begin_registration_checkout", {
    p_session_key: sessionKey,
    p_access_token: accessToken,
  })
  if (error) {
    logServerError("registration_checkout_begin", error)
    return {
      ...closedSnapshot("Your payment hold expired. Refresh and rejoin the queue."),
      mode: "queued",
      requiresToken: true,
      message: "Your payment hold expired. Refresh and rejoin the queue.",
    }
  }
  return publicSnapshot(asSnapshot((data ?? null) as Record<string, unknown> | null))
}

export async function leaveRegistrationCheckout(
  sessionKey: string,
  accessToken: string,
): Promise<RegistrationAccessSnapshot> {
  if (!isSupabaseConfigured()) {
    return closedSnapshot("Registration is not connected yet.")
  }
  const admin = createAdminClient()
  const { data, error } = await admin.rpc("leave_registration_checkout", {
    p_session_key: sessionKey,
    p_access_token: accessToken,
  })
  if (error) {
    logServerError("registration_checkout_leave", error)
    return {
      ...closedSnapshot("Your form access expired. Refresh and try again."),
      mode: "queued",
      requiresToken: true,
      message: "Your form access expired. Refresh and try again.",
    }
  }
  return publicSnapshot(asSnapshot((data ?? null) as Record<string, unknown> | null))
}
