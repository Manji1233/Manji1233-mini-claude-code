import { redactRecord, redactValue } from '../utils/redact.js'

export class ProcessEnvStore {
  private readonly overlay = new Map<string, string | undefined>()

  constructor(private readonly baseEnv: NodeJS.ProcessEnv = process.env) {}

  get(name: string): string | undefined {
    if (this.overlay.has(name)) return this.overlay.get(name)
    return this.baseEnv[name]
  }

  set(name: string, value: string): void {
    this.overlay.set(name, value)
  }

  unset(name: string): void {
    this.overlay.set(name, undefined)
  }

  list(redacted = true): Record<string, string> {
    const merged = this.toProcessEnv()
    const plain = Object.fromEntries(
      Object.entries(merged).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
    return redacted ? redactRecord(plain) : plain
  }

  toProcessEnv(): NodeJS.ProcessEnv {
    const env: NodeJS.ProcessEnv = { ...this.baseEnv }
    for (const [key, value] of this.overlay.entries()) {
      if (value === undefined) delete env[key]
      else env[key] = value
    }
    return env
  }

  describe(name: string): string {
    return `${name}=${redactValue(name, this.get(name))}`
  }
}
