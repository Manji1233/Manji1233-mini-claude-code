#!/usr/bin/env node
import { parseArgs } from './cli/args.js'
import { startRepl } from './cli/repl.js'
import { printError, printInfo } from './cli/ui.js'
import { MiniAgent } from './core/agent.js'

async function main(): Promise<void> {
  const args = parseArgs(process.argv)
  const agent = new MiniAgent({ cwd: args.cwd, model: args.model, nonInteractive: false })
  await agent.initialize()
  printInfo(`Workspace: ${agent.cwd}`)

  if (args.prompt) {
    await agent.send(args.prompt)
  } else {
    await startRepl(agent)
  }
}

main().catch(error => {
  printError(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
