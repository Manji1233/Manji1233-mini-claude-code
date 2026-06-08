import { describe, expect, it } from 'vitest'
import { ask, PermissionManager } from '../src/permissions/policy.js'

describe('PermissionManager', () => {
  it('denies ask decisions in non-interactive mode', async () => {
    const manager = new PermissionManager(undefined, true)
    await expect(
      manager.ensureAllowed('bash', ask('execute', 'npm test', 'Runs a command')),
    ).rejects.toThrow(/Permission required/)
  })
})
