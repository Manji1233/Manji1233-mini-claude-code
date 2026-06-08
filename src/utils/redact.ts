const SENSITIVE_NAME_RE = /(key|token|secret|password|authorization|cookie)/i

export function isSensitiveName(name: string): boolean {
  return SENSITIVE_NAME_RE.test(name)
}

export function redactValue(name: string, value: string | undefined): string {
  if (value === undefined) return '<unset>'
  if (!isSensitiveName(name)) return value
  if (value.length <= 8) return '<redacted>'
  return `${value.slice(0, 4)}...${value.slice(-4)}`
}

export function redactRecord(record: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, redactValue(key, value)]),
  )
}
