import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { assertInsideWorkspace } from '../fs/pathSafety.js'
import { snapshotFile } from '../fs/fileSnapshot.js'
import { ask } from '../permissions/policy.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  path: z.string(),
  content: z.string(),
  createDirs: z.boolean().optional(),
})

type Input = z.infer<typeof Input>

export const writeFileTool: LocalTool<Input> = {
  definition: {
    name: 'write_file',
    description: 'Create or overwrite a file in the workspace. Call this only when you need to write a full file.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path inside the workspace.' },
        content: { type: 'string', description: 'Full content to write.' },
        createDirs: { type: 'boolean', description: 'Create parent directories if needed.' },
      },
      required: ['path', 'content'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission(input, context) {
    const resolved = assertInsideWorkspace(context.cwd, input.path)
    return ask('write', `Write ${resolved.relativePath} (${input.content.length} chars)`, 'This will create or overwrite a workspace file.')
  },
  async execute(input, context) {
    const resolved = assertInsideWorkspace(context.cwd, input.path)
    const before = await snapshotFile(resolved.absolutePath)
    if (input.createDirs) await fs.mkdir(path.dirname(resolved.absolutePath), { recursive: true })
    await fs.writeFile(resolved.absolutePath, input.content, 'utf8')
    await context.audit.log({ tool: 'write_file', path: resolved.relativePath, before, after: await snapshotFile(resolved.absolutePath) })
    return { content: `Wrote ${resolved.relativePath} (${input.content.length} chars). Previous file existed: ${before.exists}` }
  },
}
