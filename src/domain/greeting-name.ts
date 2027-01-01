const HONORIFIC = /^(rtr|phf|dr|mr|mrs|ms|miss)\.?$/i
/** Glued forms like Rtr.Adhishree / Rtr.XYZ with no space after the prefix. */
const GLUED_HONORIFIC = /^(rtr|phf|dr|mr|mrs|ms|miss)\.?(?=[A-Za-z])/i

/** First usable given name for email greetings — skips Rtr./PHF/Dr. prefixes. */
export function welcomeGreetingName(fullName: string | null | undefined): string {
  const parts = String(fullName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return "delegate"

  let index = 0
  while (index < parts.length && HONORIFIC.test(parts[index])) {
    index += 1
  }

  const candidate = parts[index] ?? parts[parts.length - 1] ?? "delegate"
  const withoutGlued = candidate.replace(GLUED_HONORIFIC, "")
  return withoutGlued || candidate
}
