import { describe, expect, it } from 'vitest'
import { httpRequestTool } from '../src/tools/http.js'
import { ProcessEnvStore } from '../src/runtime/processEnv.js'
import { PermissionManager } from '../src/permissions/policy.js'
import { AuditLogger } from '../src/storage/auditLog.js'

const context = {
  cwd: process.cwd(),
  env: new ProcessEnvStore({}),
  permissions: new PermissionManager(undefined, true),
  audit: new AuditLogger(process.cwd()),
}

describe('http_request tool', () => {
  it('denies localhost requests', async () => {
    const classification = await httpRequestTool.classifyPermission({ method: 'GET', url: 'http://localhost:3000' }, context)
    expect(classification.decision).toBe('deny')
  })

  it('asks before external requests', async () => {
    const classification = await httpRequestTool.classifyPermission({ method: 'GET', url: 'https://example.com' }, context)
    expect(classification.decision).toBe('ask')
  })
})
