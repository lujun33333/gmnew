export function serializeBigInt<T extends Record<string, any>>(obj: T): T {
  if (obj === null || obj === undefined) return obj

  if (Array.isArray(obj)) {
    return obj.map(item => serializeBigInt(item)) as unknown as T
  }

  if (typeof obj === 'object') {
    const result: Record<string, any> = {}
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'bigint') {
        result[key] = value.toString()
      } else if (typeof value === 'object' && value !== null) {
        result[key] = serializeBigInt(value)
      } else {
        result[key] = value
      }
    }
    return result as T
  }

  return obj
}

export function parseBigIntFields<T extends Record<string, any>>(
  obj: T,
  bigintFields: (keyof T)[]
): T {
  if (!obj || typeof obj !== 'object') return obj

  const result = { ...obj }

  for (const field of bigintFields) {
    if (field in result && result[field] !== null && result[field] !== undefined) {
      const value = result[field]
      if (typeof value === 'string' || typeof value === 'number') {
        try {
          result[field] = BigInt(value) as T[keyof T]
        } catch (error) {
          throw new Error(`无法将字段 ${String(field)} 的值 "${value}" 转换为 BigInt`)
        }
      }
    }
  }

  return result
}