import path from 'node:path'
import { printError } from '../cli/ui.js'
import { normalizeWorkspaceRoot } from '../fs/pathSafety.js'
import { ensureMiniCcDirs } from '../fs/workspace.js'
import { PermissionManager } from '../permissions/policy.js'
import { ProcessEnvStore } from '../runtime/processEnv.js'
import { AuditLogger } from '../storage/auditLog.js'
import { loadConfig } from '../storage/configStore.js'
import { SessionStore } from '../storage/sessionStore.js'
import { createAnthropicClient } from './anthropicClient.js'
import { Conversation } from './conversation.js'
import { buildSystemPrompt } from './systemPrompt.js'
import { runToolLoop } from './toolLoop.js'

export class MiniAgent {
  readonly cwd: string
  private readonly conversation = new Conversation()
  private readonly env = new ProcessEnvStore()
  private readonly permissions: PermissionManager
  private readonly audit: AuditLogger
  private readonly session: SessionStore
  private readonly client = createAnthropicClient()
  private readonly modelOverride?: string

  constructor(options: { cwd: string; model?: string; nonInteractive?: boolean }) {
    this.cwd = normalizeWorkspaceRoot(path.resolve(options.cwd))
    this.modelOverride = options.model
    this.permissions = new PermissionManager(undefined, options.nonInteractive ?? false)
    this.audit = new AuditLogger(this.cwd)
    this.session = new SessionStore(this.cwd)
  }

  async initialize(): Promise<void> {
    await ensureMiniCcDirs(this.cwd)
  }

  clearConversation(): void {
    this.conversation.clear()
  }

  async send(userText: string): Promise<void> {
    const config = await loadConfig(this.cwd)
    const model = this.modelOverride ?? config.model
    this.conversation.addUserText(userText)
    await this.session.append({ role: 'user', content: userText })

    try {
      await runToolLoop({
        client: this.client,
        conversation: this.conversation,
        context: {
          cwd: this.cwd,
          env: this.env,
          permissions: this.permissions,
          audit: this.audit,
        },
        system: buildSystemPrompt(this.cwd),
        model,
        maxTokens: config.maxTokens,
        effort: config.effort,
      })
      await this.session.append({ role: 'conversation_snapshot', messages: this.conversation.all() })
    } catch (error) {
      printError(error instanceof Error ? error.message : String(error))
      throw error
    }
  }
}
