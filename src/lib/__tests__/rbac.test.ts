import { describe, it, expect, jest, beforeEach } from '@jest/globals'
import {
  hasPermission,
  canAccessRecord,
  filterSensitiveFields,
  type UserSession
} from '../rbac'

describe('RBAC Utils', () => {
  describe('hasPermission', () => {
    it('管理员应该有所有权限', () => {
      expect(hasPermission('admin', 'viewer')).toBe(true)
      expect(hasPermission('admin', 'editor')).toBe(true)
      expect(hasPermission('admin', 'admin')).toBe(true)
    })

    it('编辑者应该有查看和编辑权限', () => {
      expect(hasPermission('editor', 'viewer')).toBe(true)
      expect(hasPermission('editor', 'editor')).toBe(true)
      expect(hasPermission('editor', 'admin')).toBe(false)
    })

    it('查看者只应该有查看权限', () => {
      expect(hasPermission('viewer', 'viewer')).toBe(true)
      expect(hasPermission('viewer', 'editor')).toBe(false)
      expect(hasPermission('viewer', 'admin')).toBe(false)
    })

    it('应该处理无效角色', () => {
      expect(hasPermission('invalid', 'viewer')).toBe(false)
      expect(hasPermission('viewer', 'invalid')).toBe(false)
    })
  })

  describe('canAccessRecord', () => {
    const adminUser: UserSession = {
      userId: 'admin-001',
      role: 'admin'
    }

    const editorUser: UserSession = {
      userId: 'editor-001',
      role: 'editor'
    }

    const viewerUser: UserSession = {
      userId: 'viewer-001',
      role: 'viewer',
      uin: '123456789'
    }

    it('管理员应该能访问所有记录', () => {
      expect(canAccessRecord(adminUser, '123456789')).toBe(true)
      expect(canAccessRecord(adminUser, '987654321')).toBe(true)
    })

    it('编辑者应该能访问所有记录', () => {
      expect(canAccessRecord(editorUser, '123456789')).toBe(true)
      expect(canAccessRecord(editorUser, '987654321')).toBe(true)
    })

    it('查看者只能访问自己的记录', () => {
      expect(canAccessRecord(viewerUser, '123456789')).toBe(true)
      expect(canAccessRecord(viewerUser, '987654321')).toBe(false)
    })
  })

  describe('filterSensitiveFields', () => {
    const testData = {
      id: '1',
      uin: '123456789',
      nickName: '测试用户',
      level: 50,
      money: 10000,
      gender: 1,
      speclEffect: 2,
      secPwdStatus: 1,
      regTime: '2023-01-01T00:00:00Z',
      version: 1
    }

    const testArray = [testData, { ...testData, id: '2', uin: '987654321' }]

    it('管理员应该看到所有字段', () => {
      const result = filterSensitiveFields(testData, 'admin')
      expect(result).toEqual(testData)
    })

    it('非管理员不应该看到敏感字段', () => {
      const result = filterSensitiveFields(testData, 'editor')

      expect(result.money).toBeUndefined()
      expect(result.speclEffect).toBeUndefined()
      expect(result.secPwdStatus).toBeUndefined()
      expect(result.nickName).toBe('测试用户')
      expect(result.level).toBe(50)
    })

    it('应该处理数组数据', () => {
      const result = filterSensitiveFields(testArray, 'viewer')

      expect(result).toHaveLength(2)
      expect(result[0].money).toBeUndefined()
      expect(result[0].speclEffect).toBeUndefined()
      expect(result[0].secPwdStatus).toBeUndefined()
      expect(result[0].nickName).toBe('测试用户')
      expect(result[1].nickName).toBe('测试用户')
    })

    it('管理员处理数组应该保留所有字段', () => {
      const result = filterSensitiveFields(testArray, 'admin')

      expect(result).toHaveLength(2)
      expect(result[0]).toEqual(testArray[0])
      expect(result[1]).toEqual(testArray[1])
    })
  })
})