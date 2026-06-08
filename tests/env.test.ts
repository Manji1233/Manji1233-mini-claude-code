import { describe, expect, it } from 'vitest'
import { ProcessEnvStore } from '../src/runtime/processEnv.js'

describe('ProcessEnvStore', () => {
  it('sets and unsets temporary overlay values without mutating base env', () => {
    const base: NodeJS.ProcessEnv = { EXISTING: 'yes' }
    const store = new ProcessEnvStore(base)

    store.set('FOO', 'bar')
    expect(store.get('FOO')).toBe('bar')
    expect(base.FOO).toBeUndefined()
    expect(store.toProcessEnv().FOO).toBe('bar')

    store.unset('EXISTING')
    expect(store.get('EXISTING')).toBeUndefined()
    expect(base.EXISTING).toBe('yes')
    expect(store.toProcessEnv().EXISTING).toBeUndefined()
  })

  it('redacts sensitive values when listing', () => {
    const store = new ProcessEnvStore({ API_KEY: 'abcdef123456' })
    expect(store.list(true).API_KEY).toBe('abcd...3456')
  })
})
