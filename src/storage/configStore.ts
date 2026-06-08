import fs from 'node:fs/promises'
import { DEFAULT_EFFORT, DEFAULT_MAX_TOKENS, DEFAULT_MODEL } from '../runtime/limits.js'
import { miniCcPath } from '../fs/workspace.js'

export type MiniConfig = {
  model: string
  maxTokens: number
  effort: string
}

export async function loadConfig(cwd: string): Promise<MiniConfig> {
  const defaults: MiniConfig = {
    model: process.env.ANTHROPIC_MODEL ?? DEFAULT_MODEL,
    maxTokens: DEFAULT_MAX_TOKENS,
    effort: DEFAULT_EFFORT,
  }

  try {
    const raw = await fs.readFile(miniCcPath(cwd, 'config.json'), 'utf8')
    return { ...defaults, ...JSON.parse(raw) }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return defaults
    throw error
  }
}
