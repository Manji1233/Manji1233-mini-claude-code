import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import chalk from 'chalk'
import { printInfo } from './ui.js'
import type { MiniAgent } from '../core/agent.js'

export async function startRepl(agent: MiniAgent): Promise<void> {
  const rl = readline.createInterface({ input, output })
  console.log(chalk.cyan('\n╭────────────────────────────╮'))
  console.log(chalk.cyan('│      Mini Claude Code      │'))
  console.log(chalk.cyan('╰────────────────────────────╯'))
  printInfo('直接输入问题即可；输入 /exit 退出，/clear 清空当前对话。')

  try {
    while (true) {
      const line = await rl.question(chalk.green('mini-claude> '))
      const text = line.trim()
      if (!text) continue
      if (text === '/exit' || text === '/quit') break
      if (text === '/clear') {
        agent.clearConversation()
        printInfo('Conversation cleared.')
        continue
      }
      await agent.send(text)
    }
  } finally {
    rl.close()
  }
}
