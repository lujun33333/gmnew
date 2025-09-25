import { describe, it, expect } from '@jest/globals'
import {
  BaseInfoSearchSchema,
  BaseInfoUpdateSchema,
  BaseInfoCreateSchema,
  UinSchema,
  validateFieldAccess,
  getUpdatableFields
} from '../validators/baseinfo'

describe('BaseInfo Validators', () => {
  describe('BaseInfoSearchSchema', () => {
    it('应该正确解析有效的搜索参数', () => {
      const validData = {
        page: '1',
        pageSize: '50',
        sortBy: 'id',
        sortDir: 'desc',
        uin: '123456',
        nickName: '测试用户',
        level: '10',
        money: '1000'
      }

      const result = BaseInfoSearchSchema.parse(validData)

      expect(result).toEqual({
        page: 1,
        pageSize: 50,
        sortBy: 'id',
        sortDir: 'desc',
        uin: '123456',
        nickName: '测试用户',
        level: 10,
        money: 1000
      })
    })

    it('应该应用默认值', () => {
      const result = BaseInfoSearchSchema.parse({})

      expect(result.page).toBe(1)
      expect(result.pageSize).toBe(100)
      expect(result.sortBy).toBe('id')
      expect(result.sortDir).toBe('desc')
    })

    it('应该限制pageSize最大值', () => {
      const result = BaseInfoSearchSchema.parse({ pageSize: '200' })
      expect(result.pageSize).toBe(100)
    })

    it('应该拒绝无效的排序字段', () => {
      expect(() => BaseInfoSearchSchema.parse({ sortBy: 'invalid' }))
        .toThrow()
    })
  })

  describe('BaseInfoUpdateSchema', () => {
    it('应该正确验证更新数据', () => {
      const validData = {
        nickName: '新昵称',
        level: 20,
        money: 5000,
        gender: 1 as const,
        secPwdStatus: 1 as const,
        speclEffect: 2 as const,
        reason: '更新用户信息',
        version: 1
      }

      const result = BaseInfoUpdateSchema.parse(validData)
      expect(result).toEqual(validData)
    })

    it('应该要求提供原因', () => {
      expect(() => BaseInfoUpdateSchema.parse({
        nickName: '新昵称',
        version: 1
      })).toThrow()
    })

    it('应该验证等级范围', () => {
      expect(() => BaseInfoUpdateSchema.parse({
        level: -1,
        reason: '测试',
        version: 1
      })).toThrow()

      expect(() => BaseInfoUpdateSchema.parse({
        level: 1000,
        reason: '测试',
        version: 1
      })).toThrow()
    })

    it('应该验证金币范围', () => {
      expect(() => BaseInfoUpdateSchema.parse({
        money: -1,
        reason: '测试',
        version: 1
      })).toThrow()

      expect(() => BaseInfoUpdateSchema.parse({
        money: 2147483648,
        reason: '测试',
        version: 1
      })).toThrow()
    })

    it('应该验证性别值', () => {
      expect(() => BaseInfoUpdateSchema.parse({
        gender: 2,
        reason: '测试',
        version: 1
      })).toThrow()
    })
  })

  describe('BaseInfoCreateSchema', () => {
    it('应该正确验证创建数据', () => {
      const validData = {
        uin: '123456789',
        nickName: '新用户',
        reason: '创建新用户'
      }

      const result = BaseInfoCreateSchema.parse(validData)

      expect(result.uin).toBe('123456789')
      expect(result.nickName).toBe('新用户')
      expect(result.reason).toBe('创建新用户')
      expect(result.level).toBe(1)
      expect(result.money).toBe(30)
      expect(result.gender).toBe(0)
      expect(result.secPwdStatus).toBe(0)
      expect(result.speclEffect).toBe(0)
    })

    it('应该要求UIN和昵称', () => {
      expect(() => BaseInfoCreateSchema.parse({
        nickName: '新用户',
        reason: '创建新用户'
      })).toThrow()

      expect(() => BaseInfoCreateSchema.parse({
        uin: '123456789',
        reason: '创建新用户'
      })).toThrow()
    })
  })

  describe('UinSchema', () => {
    it('应该验证有效的UIN', () => {
      expect(UinSchema.parse('123456789')).toBe('123456789')
    })

    it('应该拒绝空UIN', () => {
      expect(() => UinSchema.parse('')).toThrow()
    })

    it('应该拒绝过长的UIN', () => {
      expect(() => UinSchema.parse('a'.repeat(21))).toThrow()
    })
  })

  describe('validateFieldAccess', () => {
    it('管理员应该能访问所有字段', () => {
      expect(validateFieldAccess('money', 'admin')).toBe(true)
      expect(validateFieldAccess('speclEffect', 'admin')).toBe(true)
      expect(validateFieldAccess('secPwdStatus', 'admin')).toBe(true)
      expect(validateFieldAccess('nickName', 'admin')).toBe(true)
    })

    it('非管理员不应该能访问敏感字段', () => {
      expect(validateFieldAccess('money', 'editor')).toBe(false)
      expect(validateFieldAccess('speclEffect', 'viewer')).toBe(false)
      expect(validateFieldAccess('secPwdStatus', 'editor')).toBe(false)
    })

    it('非管理员应该能访问普通字段', () => {
      expect(validateFieldAccess('nickName', 'editor')).toBe(true)
      expect(validateFieldAccess('level', 'viewer')).toBe(true)
      expect(validateFieldAccess('gender', 'editor')).toBe(true)
    })
  })

  describe('getUpdatableFields', () => {
    it('管理员应该能更新所有字段', () => {
      const fields = getUpdatableFields('admin')
      expect(fields).toContain('nickName')
      expect(fields).toContain('level')
      expect(fields).toContain('gender')
      expect(fields).toContain('money')
      expect(fields).toContain('speclEffect')
      expect(fields).toContain('secPwdStatus')
    })

    it('编辑者应该能更新基础字段', () => {
      const fields = getUpdatableFields('editor')
      expect(fields).toContain('nickName')
      expect(fields).toContain('level')
      expect(fields).toContain('gender')
      expect(fields).not.toContain('money')
      expect(fields).not.toContain('speclEffect')
      expect(fields).not.toContain('secPwdStatus')
    })

    it('查看者不应该能更新任何字段', () => {
      const fields = getUpdatableFields('viewer')
      expect(fields).toEqual([])
    })
  })
})