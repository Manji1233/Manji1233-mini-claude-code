import type Anthropic from '@anthropic-ai/sdk'
import { errorToMessage } from '../utils/errors.js'
import { MAX_TOOL_ITERATIONS } from '../runtime/limits.js'
import { printAssistantText, printToolResult, printToolUse } from '../cli/ui.js'
import { findLocalTool, localTools } from '../tools/registry.js'
import { toolDefinitions, type ToolContext } from '../tools/types.js'
import type { Conversation } from './conversation.js'

type RunOptions = {
  client: Anthropic
  conversation: Conversation
  context: ToolContext
  system: string
  model: string
  maxTokens: number
  effort: string
}

export async function runToolLoop(options: RunOptions): Promise<void> {
  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
    const request: Record<string, unknown> = {
      model: options.model,
      max_tokens: options.maxTokens,
      system: options.system,
      messages: options.conversation.all(),
      tools: toolDefinitions(localTools),
    }

    // Anthropic-only parameters can break Anthropic-compatible gateways that route
    // to non-Claude model IDs. Keep them only for Claude model IDs.
    if (isClaudeModel(options.model)) {
      request.thinking = { type: 'adaptive' }
      request.output_config = { effort: options.effort }
    }

    const response = await options.client.messages.create(request as any)

    options.conversation.addAssistantContent(response.content)
    await options.context.audit.log({ type: 'assistant_response', stopReason: response.stop_reason, usage: response.usage })

    for (const block of response.content as any[]) {
      if (block.type === 'text') printAssistantText(block.text)
    }

    if (response.stop_reason === 'end_turn') return
    if (response.stop_reason === 'pause_turn') continue

    const toolUses = (response.content as any[]).filter(block => block.type === 'tool_use')
    if (!toolUses.length) return

    const toolResults = []
    for (const toolUse of toolUses) {
      const result = await executeToolUse(toolUse, options.context)
      toolResults.push({
        type: 'tool_result',
        tool_use_id: toolUse.id,
        content: result.content,
        is_error: result.isError === true,
      })
    }
    options.conversation.addToolResults(toolResults)
  }

  throw new Error(`Stopped after ${MAX_TOOL_ITERATIONS} tool iterations to avoid an infinite loop.`)
}

function isClaudeModel(model: string): boolean {
  return model.startsWith('claude-') || model.startsWith('anthropic.claude-')
}

async function executeToolUse(toolUse: any, context: ToolContext): Promise<{ content: string; isError?: boolean }> {
  const tool = findLocalTool(toolUse.name)
  if (!tool) return { isError: true, content: `Unknown tool: ${toolUse.name}` }

  try {
    const input = tool.parse(toolUse.input)
    const classification = await tool.classifyPermission(input, context)
    printToolUse(tool.definition.name, classification.summary)
    await context.permissions.ensureAllowed(tool.definition.name, classification)
    const result = await tool.execute(input, context)
    printToolResult(tool.definition.name, result.isError === true)
    return result
  } catch (error) {
    const message = errorToMessage(error)
    printToolResult(tool.definition.name, true)
    await context.audit.log({ tool: tool.definition.name, error: message })
    return { isError: true, content: message }
  }
}
