export type ConversationMessage = {
  role: 'user' | 'assistant'
  content: unknown
}

export class Conversation {
  private readonly messages: ConversationMessage[] = []

  addUserText(text: string): void {
    this.messages.push({ role: 'user', content: text })
  }

  addAssistantContent(content: unknown): void {
    this.messages.push({ role: 'assistant', content })
  }

  addToolResults(results: unknown[]): void {
    this.messages.push({ role: 'user', content: results })
  }

  clear(): void {
    this.messages.length = 0
  }

  all(): ConversationMessage[] {
    return [...this.messages]
  }
}
