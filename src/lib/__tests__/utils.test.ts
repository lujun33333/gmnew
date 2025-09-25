import { describe, it, expect } from '@jest/globals'
import { serializeBigInt } from '../utils/bigint'

describe('Utils Tests', () => {
  describe('serializeBigInt', () => {
    it('应该将BigInt转换为字符串', () => {
      const input = {
        id: BigInt('123'),
        name: 'test'
      }

      const result = serializeBigInt(input)

      expect(result).toEqual({
        id: '123',
        name: 'test'
      })
    })

    it('应该处理null和undefined', () => {
      expect(serializeBigInt(null as any)).toBe(null)
      expect(serializeBigInt(undefined as any)).toBe(undefined)
    })
  })
})