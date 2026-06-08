import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { assertInsideWorkspace, resolveWorkspacePath } from '../src/fs/pathSafety.js'

describe('path safety', () => {
  const cwd = path.resolve('workspace')

  it('allows paths inside workspace', () => {
    const resolved = resolveWorkspacePath(cwd, 'src/index.ts')
    expect(resolved.isInsideWorkspace).toBe(true)
    expect(resolved.relativePath).toBe(path.join('src', 'index.ts'))
  })

  it('rejects traversal outside workspace', () => {
    expect(() => assertInsideWorkspace(cwd, '../outside.txt')).toThrow(/escapes workspace/)
  })
})
