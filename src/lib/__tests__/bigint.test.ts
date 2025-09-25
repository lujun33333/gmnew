import { describe, it, expect } from '@jest/globals'
import { serializeBigInt, parseBigIntFields } from '../utils/bigint'

describe('BigInt Utils', () => {
  describe('serializeBigInt', () => {
    it('应该将BigInt转换为字符串', () => {
      const input = {
        id: BigInt('9223372036854775807'),
        name: 'test',
        count: 100
      }

      const result = serializeBigInt(input)

      expect(result).toEqual({
        id: '9223372036854775807',
        name: 'test',
        count: 100
      })
    })

    it('应该处理嵌套对象', () => {
      const input = {
        user: {
          id: BigInt('123456789'),
          profile: {
            uin: BigInt('987654321'),
            level: 50
          }
        },
        timestamp: BigInt('1640995200000')
      }

      const result = serializeBigInt(input)

      expect(result).toEqual({
        user: {
          id: '123456789',
          profile: {
            uin: '987654321',
            level: 50
          }
        },
        timestamp: '1640995200000'
      })
    })

    it('应该处理数组', () => {
      const input = [
        { id: BigInt('1'), name: 'first' },
        { id: BigInt('2'), name: 'second' }
      ]

      const result = serializeBigInt(input)

      expect(result).toEqual([
        { id: '1', name: 'first' },
        { id: '2', name: 'second' }
      ])
    })

    it('应该处理null和undefined', () => {
      expect(serializeBigInt(null)).toBe(null)
      expect(serializeBigInt(undefined)).toBe(undefined)
    })

    it('应该处理非对象值', () => {
      expect(serializeBigInt('string')).toBe('string')
      expect(serializeBigInt(123)).toBe(123)
      expect(serializeBigInt(true)).toBe(true)
    })
  })

  describe('parseBigIntFields', () => {
    it('应该将指定字段转换为BigInt', () => {
      const input = {
        id: '9223372036854775807',
        uin: '123456789',
        name: 'test',
        level: 50
      }

      const result = parseBigIntFields(input, ['id', 'uin'])

      expect(result.id).toBe(BigInt('9223372036854775807'))
      expect(result.uin).toBe(BigInt('123456789'))
      expect(result.name).toBe('test')
      expect(result.level).toBe(50)
    })

    it('应该处理数字类型的输入', () => {
      const input = {
        id: 123456789,
        name: 'test'
      }

      const result = parseBigIntFields(input, ['id'])

      expect(result.id).toBe(BigInt(123456789))
      expect(result.name).toBe('test')
    })

    it('应该跳过null和undefined值', () => {
      const input = {
        id: null,
        uin: undefined,
        name: 'test'
      }

      const result = parseBigIntFields(input, ['id', 'uin'])

      expect(result.id).toBe(null)
      expect(result.uin).toBe(undefined)
      expect(result.name).toBe('test')
    })

    it('应该抛出无效值的错误', () => {
      const input = {
        id: 'invalid',
        name: 'test'
      }

      expect(() => parseBigIntFields(input, ['id']))
        .toThrow('无法将字段 id 的值 "invalid" 转换为 BigInt')
    })

    it('应该处理不存在的字段', () => {
      const input = {
        name: 'test'
      }

      const result = parseBigIntFields(input, ['id'])

      expect(result).toEqual({ name: 'test' })
    })

    it('应该处理空对象', () => {
      const result = parseBigIntFields({}, ['id'])
      expect(result).toEqual({})
    })

    it('应该处理非对象输入', () => {
      expect(parseBigIntFields(null, ['id'])).toBe(null)
      expect(parseBigIntFields(undefined, ['id'])).toBe(undefined)
      expect(parseBigIntFields('string', ['id'])).toBe('string')
    })
  })
})