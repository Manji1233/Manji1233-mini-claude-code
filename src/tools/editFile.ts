import fs from 'node:fs/promises'
import { z } from 'zod'
import { assertInsideWorkspace } from '../fs/pathSafety.js'
import { snapshotFile } from '../fs/fileSnapshot.js'
import { ask } from '../permissions/policy.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  path: z.string(),
  oldText: z.string(),
  newText: z.string(),
  replaceAll: z.boolean().optional(),
})

type Input = z.infer<typeof Input>

export const editFileTool: LocalTool<Input> = {
  definition: {
    name: 'edit_file',
    description: 'Edit a workspace file by exact string replacement. Read the file first and provide enough oldText to uniquely identify the change.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path inside the workspace.' },
        oldText: { type: 'string', description: 'Exact text to replace.' },
        newText: { type: 'string', description: 'Replacement text.' },
        replaceAll: { type: 'boolean', description: 'Replace all occurrences instead of requiring a unique match.' },
      },
      required: ['path', 'oldText', 'newText'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission(input, context) {
    const resolved = assertInsideWorkspace(context.cwd, input.path)
    return ask('write', `Edit ${resolved.relativePath}: ${input.oldText.length} chars -> ${input.newText.length} chars`, 'This will modify a workspace file.')
  },
  async execute(input, context) {
    const resolved = assertInsideWorkspace(context.cwd, input.path)
    const before = await snapshotFile(resolved.absolutePath)
    const original = await fs.readFile(resolved.absolutePath, 'utf8')
    const occurrences = countOccurrences(original, input.oldText)
    if (occurrences === 0) {
      return { isError: true, content: `oldText was not found in ${resolved.relativePath}. Read the file and try again with exact text.` }
    }
    if (occurrences > 1 && !input.replaceAll) {
      return { isError: true, content: `oldText appears ${occurrences} times in ${resolved.relativePath}. Provide more context or set replaceAll=true.` }
    }

    const updated = input.replaceAll ? original.split(input.oldText).join(input.newText) : original.replace(input.oldText, input.newText)
    await fs.writeFile(resolved.absolutePath, updated, 'utf8')
    await context.audit.log({ tool: 'edit_file', path: resolved.relativePath, occurrences: input.replaceAll ? occurrences : 1, before, after: await snapshotFile(resolved.absolutePath) })
    return { content: `Edited ${resolved.relativePath}. Replaced ${input.replaceAll ? occurrences : 1} occurrence(s).` }
  },
}

function countOccurrences(text: string, needle: string): number {
  if (!needle) return 0
  let count = 0
  let index = 0
  while (true) {
    const found = text.indexOf(needle, index)
    if (found === -1) return count
    count++
    index = found + needle.length
  }
}
