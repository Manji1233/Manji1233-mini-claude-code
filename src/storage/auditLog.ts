import fs from 'node:fs/promises'
import { miniCcPath } from '../fs/workspace.js'
import { safeJsonStringify } from '../utils/json.js'
import { redactRecord } from '../utils/redact.js'

export class AuditLogger {
  constructor(private readonly cwd: string) {}

  async log(event: Record<string, unknown>): Promise<void> {
    const sanitized = sanitizeEvent({ timestamp: new Date().toISOString(), ...event })
    await fs.mkdir(miniCcPath(this.cwd), { recursive: true })
    await fs.appendFile(miniCcPath(this.cwd, 'audit.log'), safeJsonStringify(sanitized, 0) + '\n', 'utf8')
  }
}

function sanitizeEvent(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeEvent)
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, val]) => {
      if (typeof val === 'string' && /(key|token|secret|password|authorization|cookie)/i.test(key)) {
        return [key, '<redacted>']
      }
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const rec = val as Record<string, unknown>
        if (Object.values(rec).every(v => typeof v === 'string')) {
          return [key, redactRecord(rec as Record<string, string>)]
        }
      }
      return [key, sanitizeEvent(val)]
    })
    return Object.fromEntries(entries)
  }
  return value
}
