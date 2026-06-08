import fs from 'node:fs/promises'
import path from 'node:path'
import fg from 'fast-glob'
import { z } from 'zod'
import { assertInsideWorkspace } from '../fs/pathSafety.js'
import { MAX_SEARCH_FILE_BYTES, MAX_SEARCH_RESULTS } from '../runtime/limits.js'
import { allow } from '../permissions/policy.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  query: z.string(),
  path: z.string().optional(),
  regex: z.boolean().optional(),
  caseSensitive: z.boolean().optional(),
  include: z.string().optional(),
  maxResults: z.number().int().positive().max(1_000).optional(),
})

type Input = z.infer<typeof Input>

export const searchTextTool: LocalTool<Input> = {
  definition: {
    name: 'search_text',
    description: 'Search text in workspace files. Call this when looking for functions, errors, symbols, TODOs, or code references.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Text or regex pattern to search.' },
        path: { type: 'string', description: 'Optional subdirectory or file path inside the workspace.' },
        regex: { type: 'boolean', description: 'Treat query as regex.' },
        caseSensitive: { type: 'boolean', description: 'Case-sensitive search.' },
        include: { type: 'string', description: 'Optional glob include pattern such as **/*.ts.' },
        maxResults: { type: 'integer', description: 'Optional maximum match count.' },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission: input => allow(`Search for ${input.query}`),
  async execute(input, context) {
    const maxResults = input.maxResults ?? MAX_SEARCH_RESULTS
    const root = input.path ? assertInsideWorkspace(context.cwd, input.path).absolutePath : context.cwd
    const stat = await fs.stat(root).catch(() => undefined)
    const files = stat?.isFile()
      ? [path.relative(context.cwd, root)]
      : await fg(input.include ?? '**/*', {
          cwd: root,
          onlyFiles: true,
          dot: false,
          ignore: ['**/.git/**', '**/node_modules/**', '**/dist/**', '**/build/**', '**/.mini-cc/**'],
          absolute: true,
          unique: true,
        }).then(paths => paths.map(file => path.relative(context.cwd, file)))

    const flags = input.caseSensitive ? 'g' : 'gi'
    const regex = input.regex ? new RegExp(input.query, flags) : new RegExp(escapeRegExp(input.query), flags)
    const matches: string[] = []

    for (const relative of files) {
      if (matches.length >= maxResults) break
      const filePath = path.resolve(context.cwd, relative)
      const fileStat = await fs.stat(filePath).catch(() => undefined)
      if (!fileStat?.isFile() || fileStat.size > MAX_SEARCH_FILE_BYTES) continue
      let text: string
      try {
        text = await fs.readFile(filePath, 'utf8')
      } catch {
        continue
      }
      const lines = text.split(/\r?\n/)
      for (let i = 0; i < lines.length; i++) {
        regex.lastIndex = 0
        if (regex.test(lines[i])) {
          matches.push(`${relative}:${i + 1}: ${lines[i]}`)
          if (matches.length >= maxResults) break
        }
      }
    }

    return {
      content: matches.length ? `${matches.length} match(es):\n${matches.join('\n')}` : 'No matches found.',
    }
  },
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
