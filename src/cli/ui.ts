import chalk from 'chalk'

export function printAssistantText(text: string): void {
  if (!text) return
  process.stdout.write(chalk.white(text))
  if (!text.endsWith('\n')) process.stdout.write('\n')
}

export function printToolUse(name: string, summary: string): void {
  console.log(chalk.cyan(`\n[tool] ${name}: ${summary}`))
}

export function printToolResult(name: string, isError: boolean): void {
  console.log(isError ? chalk.red(`[tool error] ${name}`) : chalk.green(`[tool ok] ${name}`))
}

export function printInfo(message: string): void {
  console.log(chalk.gray(message))
}

export function printError(message: string): void {
  console.error(chalk.red(message))
}
