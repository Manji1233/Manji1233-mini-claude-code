import prompts from 'prompts'
import chalk from 'chalk'

export type PermissionPromptResult = 'allow_once' | 'deny' | 'allow_session'

export type PermissionPromptInput = {
  toolName: string
  summary: string
  risk: string
  reason: string
}

export async function askPermission(input: PermissionPromptInput): Promise<PermissionPromptResult> {
  console.log(chalk.yellow('\nPermission required'))
  console.log(chalk.gray(`Tool: ${input.toolName}`))
  console.log(chalk.gray(`Summary: ${input.summary}`))
  console.log(chalk.gray(`Risk: ${input.risk}`))
  console.log(chalk.gray(`Reason: ${input.reason}`))

  const response = await prompts({
    type: 'select',
    name: 'decision',
    message: 'Allow this tool call?',
    choices: [
      { title: 'Allow once', value: 'allow_once' },
      { title: 'Deny', value: 'deny' },
      { title: 'Allow this tool for this session', value: 'allow_session' },
    ],
    initial: 1,
  })

  return response.decision ?? 'deny'
}
