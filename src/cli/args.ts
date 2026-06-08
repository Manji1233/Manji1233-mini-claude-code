import { Command } from 'commander'

export type CliArgs = {
  prompt?: string
  cwd: string
  model?: string
}

export function parseArgs(argv: string[]): CliArgs {
  const program = new Command()
  program
    .name('mini-claude')
    .description('A small Claude Code-inspired local CLI agent')
    .option('--cwd <path>', 'workspace directory', process.cwd())
    .option('--model <model>', 'Model ID. Defaults to ANTHROPIC_MODEL or claude-opus-4-8.')
    .argument('[prompt...]', 'one-shot prompt')
    .allowUnknownOption(false)

  program.parse(argv)
  const opts = program.opts<{ cwd: string; model?: string }>()
  const promptParts = program.args as string[]
  return {
    prompt: promptParts.length ? promptParts.join(' ') : undefined,
    cwd: opts.cwd,
    model: opts.model,
  }
}
