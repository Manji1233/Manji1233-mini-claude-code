import fg from 'fast-glob'
import { z } from 'zod'
import { MAX_GLOB_RESULTS } from '../runtime/limits.js'
import { allow } from '../permissions/policy.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  pattern: z.string(),
  maxResults: z.number().int().positive().max(1_000).optional(),
})

type Input = z.infer<typeof Input>

export const globTool: LocalTool<Input> = {
  definition: {
    name: 'glob',
    description: 'Find files in the workspace by glob pattern. Call this when you need to discover relevant files.',
    input_schema: {
      type: 'object',
      properties: {
        pattern: { type: 'string', description: 'Glob pattern such as **/*.ts.' },
        maxResults: { type: 'integer', description: 'Optional maximum result count.' },
      },
      required: ['pattern'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission: input => allow(`Glob ${input.pattern}`),
  async execute(input, context) {
    const maxResults = input.maxResults ?? MAX_GLOB_RESULTS
    const results = await fg(input.pattern, {
      cwd: context.cwd,
      onlyFiles: true,
      dot: false,
      ignore: ['**/.git/**', '**/node_modules/**', '**/dist/**', '**/build/**', '**/.mini-cc/**'],
      absolute: false,
      unique: true,
    })
    const selected = results.slice(0, maxResults)
    return {
      content: `${selected.length} file(s) matched${results.length > selected.length ? ` (${results.length - selected.length} omitted)` : ''}:\n${selected.join('\n')}`,
    }
  },
}
