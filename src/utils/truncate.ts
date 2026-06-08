export type TruncatedText = {
  text: string
  truncated: boolean
  originalLength: number
}

export function truncateText(input: string, maxChars: number): TruncatedText {
  if (input.length <= maxChars) {
    return { text: input, truncated: false, originalLength: input.length }
  }

  return {
    text: input.slice(0, maxChars) + `\n\n[truncated: ${input.length - maxChars} chars omitted]`,
    truncated: true,
    originalLength: input.length,
  }
}
