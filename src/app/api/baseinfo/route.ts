import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, filterSensitiveFields } from '@/lib/rbac'
import { auditWrite } from '@/lib/audit'
import { BaseInfoSearchSchema, BaseInfoCreateSchema } from '@/lib/validators/baseinfo'
import { serializeBigInt, parseBigIntFields } from '@/lib/utils/bigint'
import { API_RESPONSES } from '@/lib/constants'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth('viewer')(request)
    const { searchParams } = new URL(request.url)

    const searchData = BaseInfoSearchSchema.parse({
      page: searchParams.get('page'),
      pageSize: searchParams.get('pageSize'),
      sortBy: searchParams.get('sortBy'),
      sortDir: searchParams.get('sortDir'),
      uin: searchParams.get('uin') || undefined,
      nickName: searchParams.get('nickName') || undefined,
      experience: searchParams.get('experience'),
      money: searchParams.get('money')
    })

    const where: any = {}

    // Note: Removed viewer role restriction to allow all users to see all records
    // if (user.role === 'viewer') {
    //   where.Uin = parseInt(user.uin)
    // }

    if (searchData.uin) {
      where.Uin = parseInt(searchData.uin)
    }

    if (searchData.nickName) {
      where.NickName = { contains: searchData.nickName }
    }

    if (searchData.experience !== undefined) {
      where.Experience = searchData.experience
    }

    if (searchData.money !== undefined && user.role === 'admin') {
      where.Money = searchData.money
    }

    console.log('API Query Debug Info:', {
      user: { role: user.role, uin: user.uin },
      searchData,
      where,
      queryUrl: request.url
    })

    const [records, total] = await Promise.all([
      db.baseinfo.findMany({
        where,
        orderBy: { [searchData.sortBy]: searchData.sortDir },
        skip: (searchData.page - 1) * searchData.pageSize,
        take: searchData.pageSize
      }),
      db.baseinfo.count({ where })
    ])

    const serializedRecords = serializeBigInt(records)
    const filteredRecords = filterSensitiveFields(serializedRecords, user.role)

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: {
        records: filteredRecords,
        pagination: {
          page: searchData.page,
          pageSize: searchData.pageSize,
          total,
          totalPages: Math.ceil(total / searchData.pageSize)
        }
      }
    })
  } catch (error) {
    console.error('玩家资料查询失败:', error)

    if (error instanceof Error) {
      if (error.message === '未授权访问') {
        return NextResponse.json(API_RESPONSES.UNAUTHORIZED, { status: 401 })
      }
      if (error.message === '权限不足') {
        return NextResponse.json(API_RESPONSES.FORBIDDEN, { status: 403 })
      }
    }

    return NextResponse.json({
      ...API_RESPONSES.VALIDATION_ERROR,
      message: error instanceof Error ? error.message : '查询失败'
    }, { status: 422 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth('editor')(request)
    const body = await request.json()

    const createData = BaseInfoCreateSchema.parse(body)

    const existingRecord = await db.baseinfo.findUnique({
      where: { Uin: createData.Uin }
    })

    if (existingRecord) {
      return NextResponse.json({
        ...API_RESPONSES.CONFLICT,
        message: `UIN ${createData.Uin} 已存在`
      }, { status: 409 })
    }

    const parsedData = parseBigIntFields(createData, ['id'])

    const newRecord = await auditWrite(
      async () => {
        return await db.baseinfo.create({
          data: {
            ...parsedData,
            RegTime: Math.floor(Date.now() / 1000)
          }
        })
      },
      {
        operationType: 'CREATE',
        tableName: 'baseinfo',
        recordId: createData.Uin.toString(),
        reason: createData.reason,
        afterData: parsedData,
        user
      }
    )

    const serializedRecord = serializeBigInt(newRecord)
    const filteredRecord = filterSensitiveFields(serializedRecord, user.role)

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: filteredRecord
    }, { status: 201 })
  } catch (error) {
    console.error('玩家资料创建失败:', error)

    if (error instanceof Error) {
      if (error.message === '未授权访问') {
        return NextResponse.json(API_RESPONSES.UNAUTHORIZED, { status: 401 })
      }
      if (error.message === '权限不足') {
        return NextResponse.json(API_RESPONSES.FORBIDDEN, { status: 403 })
      }
    }

    return NextResponse.json({
      ...API_RESPONSES.VALIDATION_ERROR,
      message: error instanceof Error ? error.message : '创建失败'
    }, { status: 422 })
  }
}