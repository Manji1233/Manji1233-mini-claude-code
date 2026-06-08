import crypto from 'node:crypto'
import fs from 'node:fs/promises'

export type FileSnapshot = {
  exists: boolean
  sha256?: string
  sizeBytes?: number
}

export async function snapshotFile(filePath: string): Promise<FileSnapshot> {
  try {
    const data = await fs.readFile(filePath)
    return {
      exists: true,
      sha256: crypto.createHash('sha256').update(data).digest('hex'),
      sizeBytes: data.byteLength,
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { exists: false }
    throw error
  }
}
