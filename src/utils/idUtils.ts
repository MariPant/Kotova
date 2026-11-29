/** Unique id with a readable prefix, e.g. "sh-3f9a2c1b". */
export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}
