import { z } from 'zod'
import { allow, ask } from '../permissions/policy.js'
import { safeJsonStringify } from '../utils/json.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  action: z.enum(['get', 'set', 'unset', 'list']),
  name: z.string().optional(),
  value: z.string().optional(),
})

type Input = z.infer<typeof Input>

export const envTool: LocalTool<Input> = {
  definition: {
    name: 'env',
    description: 'Manage temporary environment variables for this mini-claude process and its child processes only. This never modifies Windows user/system environment variables or .env files.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['get', 'set', 'unset', 'list'], description: 'Environment action.' },
        name: { type: 'string', description: 'Variable name for get/set/unset.' },
        value: { type: 'string', description: 'Variable value for set.' },
      },
      required: ['action'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission(input) {
    if (input.action === 'get' || input.action === 'list') return allow(`env ${input.action}`)
    return ask('write', `env ${input.action} ${input.name ?? ''}`, 'This changes the temporary environment overlay for this process and child commands.')
  },
  async execute(input, context) {
    if (input.action === 'list') return { content: safeJsonStringify(context.env.list(true)) }
    if (!input.name) return { isError: true, content: `name is required for action ${input.action}` }
    if (input.action === 'get') return { content: context.env.describe(input.name) }
    if (input.action === 'set') {
      if (input.value === undefined) return { isError: true, content: 'value is required for set' }
      context.env.set(input.name, input.value)
      await context.audit.log({ tool: 'env', action: 'set', name: input.name, value: '<redacted>' })
      return { content: `Set temporary environment variable ${context.env.describe(input.name)}. This is not persisted.` }
    }
    context.env.unset(input.name)
    await context.audit.log({ tool: 'env', action: 'unset', name: input.name })
    return { content: `Unset temporary environment variable ${input.name} for this process and child processes.` }
  },
}
