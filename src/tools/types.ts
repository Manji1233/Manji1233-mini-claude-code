import type { AuditLogger } from '../storage/auditLog.js'
import type { PermissionClassification, PermissionManager } from '../permissions/policy.js'
import type { ProcessEnvStore } from '../runtime/processEnv.js'

export type ToolResult = {
  content: string
  isError?: boolean
}

export type ToolContext = {
  cwd: string
  env: ProcessEnvStore
  permissions: PermissionManager
  audit: AuditLogger
}

export type ToolDefinition = {
  name: string
  description: string
  input_schema: {
    type: 'object'
    properties: Record<string, unknown>
    required?: string[]
    additionalProperties?: boolean
  }
}

export type LocalTool<TInput = unknown> = {
  definition: ToolDefinition
  parse(input: unknown): TInput
  classifyPermission(input: TInput, context: ToolContext): Promise<PermissionClassification> | PermissionClassification
  execute(input: TInput, context: ToolContext): Promise<ToolResult>
}

export function toolDefinitions(tools: LocalTool[]): ToolDefinition[] {
  return tools.map(tool => tool.definition)
}
