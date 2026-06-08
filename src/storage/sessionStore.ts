import fs from 'node:fs/promises'
import { miniCcPath } from '../fs/workspace.js'
import { safeJsonStringify } from '../utils/json.js'

export class SessionStore {
  private readonly fileName: string

  constructor(private readonly cwd: string) {
    this.fileName = `${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`
  }

  async append(record: Record<string, unknown>): Promise<void> {
    const dir = miniCcPath(this.cwd, 'sessions')
    await fs.mkdir(dir, { recursive: true })
    await fs.appendFile(`${dir}/${this.fileName}`, safeJsonStringify(record, 0) + '\n', 'utf8')
  }
}
