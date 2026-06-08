import { z } from 'zod'
import { ask, deny } from '../permissions/policy.js'
import { DEFAULT_HTTP_TIMEOUT_MS, MAX_HTTP_BODY_PREVIEW_CHARS, MAX_HTTP_RESPONSE_BYTES } from '../runtime/limits.js'
import { safeJsonStringify } from '../utils/json.js'
import { redactRecord } from '../utils/redact.js'
import { truncateText } from '../utils/truncate.js'
import type { LocalTool } from './types.js'

const Input = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD']).default('GET'),
  url: z.string().url(),
  headers: z.record(z.string(), z.string()).optional(),
  query: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  body: z.string().optional(),
  timeoutMs: z.number().int().positive().max(120_000).optional(),
})

type Input = z.infer<typeof Input>

export const httpRequestTool: LocalTool<Input> = {
  definition: {
    name: 'http_request',
    description: 'Call a generic external HTTP API. Use this instead of bash curl/wget when calling APIs so permissions, redaction, timeout, and response truncation can be enforced.',
    input_schema: {
      type: 'object',
      properties: {
        method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'], description: 'HTTP method.' },
        url: { type: 'string', description: 'Absolute HTTP or HTTPS URL.' },
        headers: { type: 'object', description: 'Optional request headers. Sensitive headers are redacted in logs/UI.' },
        query: { type: 'object', description: 'Optional query parameters.' },
        body: { type: 'string', description: 'Optional raw request body.' },
        timeoutMs: { type: 'integer', description: 'Optional timeout in milliseconds.' },
      },
      required: ['url'],
      additionalProperties: false,
    },
  },
  parse: input => Input.parse(input),
  classifyPermission(input) {
    const target = buildUrl(input).toString()
    const blockReason = blockedHostReason(new URL(target).hostname)
    if (blockReason) return deny(`${input.method} ${target}`, blockReason)
    return ask('network', `${input.method} ${target}`, 'This sends a request to an external HTTP service.')
  },
  async execute(input, context) {
    const url = buildUrl(input)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), input.timeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS)
    try {
      const response = await fetch(url, {
        method: input.method,
        headers: input.headers,
        body: input.body,
        redirect: 'follow',
        signal: controller.signal,
      })
      const text = await limitedRead(response)
      const preview = truncateText(text, MAX_HTTP_BODY_PREVIEW_CHARS)
      await context.audit.log({
        tool: 'http_request',
        method: input.method,
        url: url.toString(),
        headers: input.headers ? redactRecord(input.headers) : undefined,
        status: response.status,
      })
      return {
        isError: response.status >= 400,
        content: safeJsonStringify({
          status: response.status,
          statusText: response.statusText,
          headers: redactRecord(Object.fromEntries(response.headers.entries())),
          bodyPreview: preview.text,
          truncated: preview.truncated,
        }),
      }
    } finally {
      clearTimeout(timeout)
    }
  },
}

function buildUrl(input: Input): URL {
  const url = new URL(input.url)
  for (const [key, value] of Object.entries(input.query ?? {})) {
    url.searchParams.set(key, String(value))
  }
  return url
}

function blockedHostReason(hostname: string): string | undefined {
  const h = hostname.toLowerCase()
  if (['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(h)) return `Blocked local address: ${hostname}`
  if (h === '169.254.169.254') return 'Blocked cloud metadata address.'
  if (/^10\./.test(h)) return `Blocked private network address: ${hostname}`
  if (/^192\.168\./.test(h)) return `Blocked private network address: ${hostname}`
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return `Blocked private network address: ${hostname}`
  return undefined
}

async function limitedRead(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    total += value.byteLength
    if (total > MAX_HTTP_RESPONSE_BYTES) {
      chunks.push(value.slice(0, Math.max(0, value.byteLength - (total - MAX_HTTP_RESPONSE_BYTES))))
      break
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}
