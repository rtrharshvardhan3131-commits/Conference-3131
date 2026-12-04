import { NextResponse } from "next/server"
import { hasPermission } from "@/domain/permissions"
import { isSupabaseConfigured } from "@/lib/env"
import { createServerSupabase } from "@/lib/supabase/server"
import { getActor } from "@/server/session"

export async function GET() {
  const actor = await getActor()
  if (!actor || !hasPermission(actor.roles, "export_registrations")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 })
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Database not connected" }, { status: 503 })
  }

  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("interest_signups")
    .select("created_at, topic, full_name, email, phone, club")
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ ok: false, message: "Export failed" }, { status: 500 })
  }

  const header = ["created_at", "topic", "full_name", "email", "phone", "club"]
  const lines = [
    header.join(","),
    ...(data ?? []).map((row) =>
      header
        .map((key) => {
          const value = String((row as Record<string, unknown>)[key] ?? "")
          return `"${value.replaceAll('"', '""')}"`
        })
        .join(","),
    ),
  ]

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="interest-signups.csv"',
    },
  })
}
