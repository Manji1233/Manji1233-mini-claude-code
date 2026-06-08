import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { resolveWorkspacePath } from '../fs/pathSafety.js'
import { MAX_DOCX_FILE_BYTES, MAX_READ_FILE_BYTES } from '../runtime/limits.js'
import { allow, ask } from '../permissions/policy.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  path: z.string(),
  offset: z.number().int().nonnegative().optional(),
  limit: z.number().int().positive().max(2_000).optional(),
})

type Input = z.infer<typeof Input>

export const readFileTool: LocalTool<Input> = {
  definition: {
    name: 'read_file',
    description: 'Read a text or .docx file. Workspace files are allowed automatically; absolute paths outside the workspace require user approval. Call this before answering questions about a file or before editing it.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path. Relative paths resolve inside the workspace; absolute paths outside the workspace require approval.' },
        offset: { type: 'integer', description: 'Optional 0-based line offset.' },
        limit: { type: 'integer', description: 'Optional max number of lines to return.' },
      },
      required: ['path'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission(input, context) {
    const resolved = resolveWorkspacePath(context.cwd, input.path)
    if (resolved.isInsideWorkspace) return allow(`Read ${resolved.relativePath || input.path}`)
    return ask('safe', `Read external file ${resolved.absolutePath}`, 'This file is outside the current workspace.')
  },
  async execute(input, context) {
    const resolved = resolveWorkspacePath(context.cwd, input.path)
    const stat = await fs.stat(resolved.absolutePath)
    if (!stat.isFile()) throw new Error(`Not a file: ${input.path}`)

    const ext = path.extname(resolved.absolutePath).toLowerCase()
    const maxBytes = ext === '.docx' ? MAX_DOCX_FILE_BYTES : MAX_READ_FILE_BYTES
    if (stat.size > maxBytes) {
      throw new Error(`File too large (${stat.size} bytes). Limit is ${maxBytes} bytes for ${ext || 'text'} files.`)
    }

    const raw = ext === '.docx' ? await extractDocxText(resolved.absolutePath) : await fs.readFile(resolved.absolutePath, 'utf8')
    const lines = raw.split(/\r?\n/)
    const offset = input.offset ?? 0
    const limit = input.limit ?? lines.length
    const selected = lines.slice(offset, offset + limit)
    const numbered = selected.map((line, index) => `${offset + index + 1}\t${line}`).join('\n')
    return {
      content: `File: ${resolved.isInsideWorkspace ? resolved.relativePath : resolved.absolutePath}\nType: ${ext === '.docx' ? 'docx' : 'text'}\nLines ${offset + 1}-${offset + selected.length} of ${lines.length}\n\n${numbered}`,
    }
  },
}

async function extractDocxText(filePath: string): Promise<string> {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ path: filePath })
  return result.value.trim()
}
