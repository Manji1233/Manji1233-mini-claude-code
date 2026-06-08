export class SessionDecisionStore {
  private readonly allowedTools = new Set<string>()

  allowToolForSession(toolName: string): void {
    this.allowedTools.add(toolName)
  }

  isToolAllowed(toolName: string): boolean {
    return this.allowedTools.has(toolName)
  }
}
