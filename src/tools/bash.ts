import { z } from 'zod'
import { ask, deny, type PermissionClassification } from '../permissions/policy.js'
import { DEFAULT_COMMAND_TIMEOUT_MS } from '../runtime/limits.js'
import { runCommand } from '../runtime/commandRunner.js'
import { safeJsonStringify } from '../utils/json.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  command: z.string(),
  timeoutMs: z.number().int().positive().max(600_000).optional(),
  description: z.string().optional(),
})

type Input = z.infer<typeof Input>

export const bashTool: LocalTool<Input> = {
  definition: {
    name: 'bash',
    description: 'Run a shell command in the workspace. Prefer dedicated tools for file reads, edits, searches, HTTP requests, and environment changes. Call this for tests, builds, and project commands.',
    input_schema: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'Shell command to run.' },
        timeoutMs: { type: 'integer', description: 'Optional timeout in milliseconds.' },
        description: { type: 'string', description: 'Short reason for running this command.' },
      },
      required: ['command'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission(input): PermissionClassification {
    const danger = classifyDanger(input.command)
    if (danger === 'deny') return deny(input.command, 'Command appears destructive or modifies persistent system/user environment variables.')
    const reason = danger === 'network' ? 'This command may access the network.' : 'This executes a local shell command.'
    return ask('execute', input.command, reason)
  },
  async execute(input, context) {
    const result = await runCommand({
      command: input.command,
      cwd: context.cwd,
      env: context.env.toProcessEnv(),
      timeoutMs: input.timeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS,
    })
    await context.audit.log({ tool: 'bash', command: input.command, exitCode: result.exitCode, timedOut: result.timedOut })
    return {
      isError: result.exitCode !== 0 || result.timedOut,
      content: safeJsonStringify(result),
    }
  },
}

function classifyDanger(command: string): 'ask' | 'network' | 'deny' {
  const c = command.toLowerCase()
  const denyPatterns = [
    /rm\s+-rf\s+[/.~]?/,
    /\bdel\s+.*\/s\b/,
    /\bformat\b/,
    /\bshutdown\b/,
    /git\s+reset\s+--hard/,
    /git\s+push\b/,
    /\b(?:npm|pnpm|yarn)\s+publish\b/,
    /\bsetx\b/,
    /setenvironmentvariable\s*\([^)]*(user|machine)/,
    />\s*\$profile\b/,
  ]
  if (denyPatterns.some(re => re.test(c))) return 'deny'
  if (/\b(curl|wget|invoke-webrequest|irm)\b/.test(c)) return 'network'
  if (/\|\s*(sh|bash|powershell|pwsh)\b/.test(c)) return 'deny'
  return 'ask'
}
