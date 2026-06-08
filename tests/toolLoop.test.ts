import { describe, expect, it } from 'vitest'
import { Conversation } from '../src/core/conversation.js'

describe('Conversation', () => {
  it('keeps full assistant content and tool results', () => {
    const conversation = new Conversation()
    conversation.addUserText('hello')
    conversation.addAssistantContent([{ type: 'tool_use', id: 'toolu_1', name: 'read_file', input: { path: 'a.txt' } }])
    conversation.addToolResults([{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'ok' }])
    expect(conversation.all()).toHaveLength(3)
    expect(conversation.all()[1].content).toEqual([{ type: 'tool_use', id: 'toolu_1', name: 'read_file', input: { path: 'a.txt' } }])
  })
})
