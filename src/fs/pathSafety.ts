import path from 'node:path'

export type ResolvedWorkspacePath = {
  workspaceRoot: string
  absolutePath: string
  relativePath: string
  isInsideWorkspace: boolean
}

export function normalizeWorkspaceRoot(cwd: string): string {
  return path.resolve(cwd)
}

export function resolveWorkspacePath(cwd: string, inputPath: string): ResolvedWorkspacePath {
  const workspaceRoot = normalizeWorkspaceRoot(cwd)
  const absolutePath = path.resolve(workspaceRoot, inputPath)
  const relativePath = path.relative(workspaceRoot, absolutePath)
  const isInsideWorkspace =
    relativePath === '' ||
    (!relativePath.startsWith('..') && !path.isAbsolute(relativePath))

  return { workspaceRoot, absolutePath, relativePath, isInsideWorkspace }
}

export function assertInsideWorkspace(cwd: string, inputPath: string): ResolvedWorkspacePath {
  const resolved = resolveWorkspacePath(cwd, inputPath)
  if (!resolved.isInsideWorkspace) {
    throw new Error(`Path escapes workspace: ${inputPath}`)
  }
  return resolved
}
