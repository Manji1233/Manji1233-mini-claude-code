import { describe, expect, it } from 'vitest'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { editFileTool } from '../src/tools/editFile.js'
import { ProcessEnvStore } from '../src/runtime/processEnv.js'
import { PermissionManager } from '../src/permissions/policy.js'
import { AuditLogger } from '../src/storage/auditLog.js'

async function tempWorkspace(): Promise<string> {
  return await fs.mkdtemp(path.join(os.tmpdir(), 'mini-cc-'))
}

describe('edit_file tool', () => {
  it('replaces a unique exact string', async () => {
    const cwd = await tempWorkspace()
    await fs.writeFile(path.join(cwd, 'a.txt'), 'hello world', 'utf8')
    const context = { cwd, env: new ProcessEnvStore({}), permissions: new PermissionManager(undefined, true), audit: new AuditLogger(cwd) }
    const result = await editFileTool.execute({ path: 'a.txt', oldText: 'world', newText: 'mini' }, context)
    expect(result.isError).toBeUndefined()
    await expect(fs.readFile(path.join(cwd, 'a.txt'), 'utf8')).resolves.toBe('hello mini')
  })

  it('errors on ambiguous replacements unless replaceAll is true', async () => {
    const cwd = await tempWorkspace()
    await fs.writeFile(path.join(cwd, 'a.txt'), 'x x', 'utf8')
    const context = { cwd, env: new ProcessEnvStore({}), permissions: new PermissionManager(undefined, true), audit: new AuditLogger(cwd) }
    const result = await editFileTool.execute({ path: 'a.txt', oldText: 'x', newText: 'y' }, context)
    expect(result.isError).toBe(true)
  })
})
