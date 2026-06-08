import Anthropic from '@anthropic-ai/sdk'

export function createAnthropicClient(): Anthropic {
  const options: Record<string, string> = {}
  // Prefer authToken when present. Sending both apiKey and authToken can be
  // rejected by Anthropic-compatible gateways and the official API.
  if (process.env.ANTHROPIC_AUTH_TOKEN) options.authToken = process.env.ANTHROPIC_AUTH_TOKEN
  else if (process.env.ANTHROPIC_API_KEY) options.apiKey = process.env.ANTHROPIC_API_KEY
  if (process.env.ANTHROPIC_BASE_URL) options.baseURL = process.env.ANTHROPIC_BASE_URL
  return new Anthropic(options as ConstructorParameters<typeof Anthropic>[0])
}
