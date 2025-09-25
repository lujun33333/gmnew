import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals'
import { NextRequest } from 'next/server'
import { GET, POST } from '../route'

jest.mock('@/lib/db', () => ({
  db: {
    baseinfo: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn()
    }
  }
}))

jest.mock('@/lib/rbac', () => ({
  requireAuth: jest.fn(() => async (request: NextRequest) => ({
    userId: 'test-user',
    role: 'admin',
    uin: '123456789'
  })),
  filterSensitiveFields: jest.fn((data, role) => data),
  canAccessRecord: jest.fn(() => true)
}))

jest.mock('@/lib/audit', () => ({
  auditWrite: jest.fn(async (operation) => await operation())
}))

const mockDb = require('@/lib/db').db
const mockRequireAuth = require('@/lib/rbac').requireAuth
const mockAuditWrite = require('@/lib/audit').auditWrite

describe('/api/baseinfo', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET', () => {
    it('应该返回BaseInfo记录列表', async () => {
      const mockRecords = [
        {
          id: '1',
          uin: '123456789',
          nickName: '测试用户',
          level: 50,
          money: 10000,
          gender: 1,
          regTime: '2023-01-01T00:00:00Z',
          version: 1
        }
      ]

      mockDb.baseinfo.findMany.mockResolvedValue(mockRecords)
      mockDb.baseinfo.count.mockResolvedValue(1)

      const request = new NextRequest('http://localhost:3000/api/baseinfo?page=1&pageSize=10')
      const response = await GET(request)
      const result = await response.json()

      expect(response.status).toBe(200)
      expect(result.code).toBe(0)
      expect(result.data.records).toEqual(mockRecords)
      expect(result.data.pagination).toEqual({
        page: 1,
        pageSize: 10,
        total: 1,
        totalPages: 1
      })
    })

    it('应该应用搜索过滤器', async () => {
      mockDb.baseinfo.findMany.mockResolvedValue([])
      mockDb.baseinfo.count.mockResolvedValue(0)

      const request = new NextRequest(
        'http://localhost:3000/api/baseinfo?uin=123&nickName=test&level=50'
      )
      await GET(request)

      expect(mockDb.baseinfo.findMany).toHaveBeenCalledWith({
        where: {
          uin: { contains: '123' },
          nickName: { contains: 'test' },
          level: 50
        },
        orderBy: { id: 'desc' },
        skip: 0,
        take: 100
      })
    })

    it('查看者只能访问自己的记录', async () => {
      mockRequireAuth.mockImplementation(() => async (request: NextRequest) => ({
        userId: 'viewer-001',
        role: 'viewer',
        uin: '123456789'
      }))

      mockDb.baseinfo.findMany.mockResolvedValue([])
      mockDb.baseinfo.count.mockResolvedValue(0)

      const request = new NextRequest('http://localhost:3000/api/baseinfo')
      await GET(request)

      expect(mockDb.baseinfo.findMany).toHaveBeenCalledWith({
        where: { uin: '123456789' },
        orderBy: { id: 'desc' },
        skip: 0,
        take: 100
      })
    })

    it('应该处理认证失败', async () => {
      mockRequireAuth.mockImplementation(() => async (request: NextRequest) => {
        throw new Error('未授权访问')
      })

      const request = new NextRequest('http://localhost:3000/api/baseinfo')
      const response = await GET(request)

      expect(response.status).toBe(401)
    })
  })

  describe('POST', () => {
    it('应该创建新的BaseInfo记录', async () => {
      const newRecord = {
        id: '1',
        uin: '123456789',
        nickName: '新用户',
        level: 1,
        money: 30,
        gender: 0,
        regTime: new Date(),
        version: 1
      }

      mockDb.baseinfo.findUnique.mockResolvedValue(null) // UIN不存在
      mockDb.baseinfo.create.mockResolvedValue(newRecord)

      mockRequireAuth.mockImplementation(() => async (request: NextRequest) => ({
        userId: 'editor-001',
        role: 'editor'
      }))

      const request = new NextRequest('http://localhost:3000/api/baseinfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uin: '123456789',
          nickName: '新用户',
          reason: '创建新用户'
        })
      })

      const response = await POST(request)
      const result = await response.json()

      expect(response.status).toBe(201)
      expect(result.code).toBe(0)
      expect(result.data).toEqual(newRecord)
      expect(mockAuditWrite).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({
          operationType: 'CREATE',
          tableName: 'baseinfo',
          recordId: '123456789',
          reason: '创建新用户'
        })
      )
    })

    it('应该拒绝重复的UIN', async () => {
      mockDb.baseinfo.findUnique.mockResolvedValue({ uin: '123456789' })

      const request = new NextRequest('http://localhost:3000/api/baseinfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uin: '123456789',
          nickName: '新用户',
          reason: '创建新用户'
        })
      })

      const response = await POST(request)

      expect(response.status).toBe(409)
    })

    it('应该验证必需字段', async () => {
      const request = new NextRequest('http://localhost:3000/api/baseinfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickName: '新用户'
          // 缺少uin和reason
        })
      })

      const response = await POST(request)

      expect(response.status).toBe(422)
    })

    it('应该要求编辑者权限', async () => {
      mockRequireAuth.mockImplementation(() => async (request: NextRequest) => {
        throw new Error('权限不足')
      })

      const request = new NextRequest('http://localhost:3000/api/baseinfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uin: '123456789',
          nickName: '新用户',
          reason: '创建新用户'
        })
      })

      const response = await POST(request)

      expect(response.status).toBe(403)
    })
  })
})