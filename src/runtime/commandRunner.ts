import { spawn } from 'node:child_process'
import { DEFAULT_COMMAND_TIMEOUT_MS, MAX_STDIO_CHARS } from './limits.js'
import { truncateText } from '../utils/truncate.js'

export type CommandResult = {
  command: string
  exitCode: number | null
  signal: NodeJS.Signals | null
  timedOut: boolean
  stdout: string
  stderr: string
}

export async function runCommand(options: {
  command: string
  cwd: string
  env: NodeJS.ProcessEnv
  timeoutMs?: number
}): Promise<CommandResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS

  return await new Promise<CommandResult>((resolve, reject) => {
    const child = spawn(options.command, {
      cwd: options.cwd,
      env: options.env,
      shell: true,
      windowsHide: true,
    })

    let stdout = ''
    let stderr = ''
    let timedOut = false

    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGTERM')
    }, timeoutMs)

    child.stdout?.setEncoding('utf8')
    child.stderr?.setEncoding('utf8')
    child.stdout?.on('data', chunk => {
      stdout += String(chunk)
    })
    child.stderr?.on('data', chunk => {
      stderr += String(chunk)
    })
    child.on('error', reject)
    child.on('close', (exitCode, signal) => {
      clearTimeout(timer)
      resolve({
        command: options.command,
        exitCode,
        signal,
        timedOut,
        stdout: truncateText(stdout, MAX_STDIO_CHARS).text,
        stderr: truncateText(stderr, MAX_STDIO_CHARS).text,
      })
    })
  })
}
