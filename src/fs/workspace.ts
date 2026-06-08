import fs from 'node:fs/promises'
import path from 'node:path'

export async function ensureMiniCcDirs(cwd: string): Promise<void> {
  const base = path.join(cwd, '.mini-cc')
  await fs.mkdir(path.join(base, 'sessions'), { recursive: true })
}

export function miniCcPath(cwd: string, ...parts: string[]): string {
  return path.join(cwd, '.mini-cc', ...parts)
}
