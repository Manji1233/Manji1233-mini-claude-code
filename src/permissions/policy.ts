import { askPermission } from './prompt.js'
import { SessionDecisionStore } from './decisionStore.js'

export type PermissionDecision = 'allow' | 'ask' | 'deny'
export type PermissionRisk = 'safe' | 'write' | 'execute' | 'network' | 'dangerous'

export type PermissionClassification = {
  decision: PermissionDecision
  risk: PermissionRisk
  reason: string
  summary: string
}

export class PermissionDeniedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PermissionDeniedError'
  }
}

export class PermissionManager {
  constructor(
    private readonly decisions = new SessionDecisionStore(),
    private readonly nonInteractive = false,
  ) {}

  async ensureAllowed(toolName: string, classification: PermissionClassification): Promise<void> {
    if (classification.decision === 'allow') return
    if (classification.decision === 'deny') {
      throw new PermissionDeniedError(classification.reason)
    }
    if (this.decisions.isToolAllowed(toolName)) return
    if (this.nonInteractive) {
      throw new PermissionDeniedError(`Permission required in non-interactive mode: ${toolName}`)
    }

    const decision = await askPermission({
      toolName,
      summary: classification.summary,
      risk: classification.risk,
      reason: classification.reason,
    })

    if (decision === 'deny') {
      throw new PermissionDeniedError(`User denied ${toolName}`)
    }
    if (decision === 'allow_session') {
      this.decisions.allowToolForSession(toolName)
    }
  }
}

export function allow(summary: string, reason = 'Read-only operation'): PermissionClassification {
  return { decision: 'allow', risk: 'safe', reason, summary }
}

export function ask(risk: PermissionRisk, summary: string, reason: string): PermissionClassification {
  return { decision: 'ask', risk, reason, summary }
}

export function deny(summary: string, reason: string): PermissionClassification {
  return { decision: 'deny', risk: 'dangerous', reason, summary }
}
