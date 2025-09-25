import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth, filterSensitiveFields, canAccessRecord } from '@/lib/rbac'
import { auditWrite } from '@/lib/audit'
import { BaseInfoUpdateSchema, UinSchema } from '@/lib/validators/baseinfo'
import { serializeBigInt, parseBigIntFields } from '@/lib/utils/bigint'
import { API_RESPONSES } from '@/lib/constants'

interface Params {
  params: {
    uin: string
  }
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth('viewer')(request)
    const uin = UinSchema.parse(params.uin)

    if (!canAccessRecord(user, uin)) {
      return NextResponse.json(API_RESPONSES.FORBIDDEN, { status: 403 })
    }

    const record = await db.baseinfo.findUnique({
      where: { uin }
    })

    if (!record) {
      return NextResponse.json(API_RESPONSES.NOT_FOUND, { status: 404 })
    }

    const serializedRecord = serializeBigInt(record)
    const filteredRecord = filterSensitiveFields(serializedRecord, user.role)

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: filteredRecord
    })
  } catch (error) {
    console.error('BaseInfo获取失败:', error)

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
      message: error instanceof Error ? error.message : '获取失败'
    }, { status: 422 })
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth('editor')(request)
    const uin = UinSchema.parse(params.uin)
    const body = await request.json()

    if (!canAccessRecord(user, uin)) {
      return NextResponse.json(API_RESPONSES.FORBIDDEN, { status: 403 })
    }

    const updateData = BaseInfoUpdateSchema.parse(body)

    const existingRecord = await db.baseinfo.findUnique({
      where: { uin }
    })

    if (!existingRecord) {
      return NextResponse.json(API_RESPONSES.NOT_FOUND, { status: 404 })
    }

    if (existingRecord.version !== updateData.version) {
      return NextResponse.json({
        ...API_RESPONSES.CONFLICT,
        message: '记录已被其他用户修改，请刷新后重试'
      }, { status: 409 })
    }

    const updateFields = Object.fromEntries(
      Object.entries(updateData).filter(([key, value]) =>
        key !== 'reason' && key !== 'version' && value !== undefined
      )
    )

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json({
        ...API_RESPONSES.VALIDATION_ERROR,
        message: '没有需要更新的字段'
      }, { status: 422 })
    }

    const parsedUpdateData = parseBigIntFields(updateFields, ['id'])

    const updatedRecord = await auditWrite(
      async () => {
        return await db.baseinfo.update({
          where: { uin },
          data: {
            ...parsedUpdateData,
            version: { increment: 1 }
          }
        })
      },
      {
        operationType: 'UPDATE',
        tableName: 'baseinfo',
        recordId: uin,
        reason: updateData.reason,
        beforeData: existingRecord,
        afterData: { ...existingRecord, ...parsedUpdateData, version: existingRecord.version + 1 },
        user
      }
    )

    const serializedRecord = serializeBigInt(updatedRecord)
    const filteredRecord = filterSensitiveFields(serializedRecord, user.role)

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: filteredRecord
    })
  } catch (error) {
    console.error('BaseInfo更新失败:', error)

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
      message: error instanceof Error ? error.message : '更新失败'
    }, { status: 422 })
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth('admin')(request)
    const uin = UinSchema.parse(params.uin)

    const body = await request.json()
    const { reason } = body

    if (!reason || reason.trim().length === 0) {
      return NextResponse.json({
        ...API_RESPONSES.VALIDATION_ERROR,
        message: '删除原因不能为空'
      }, { status: 422 })
    }

    const existingRecord = await db.baseinfo.findUnique({
      where: { uin }
    })

    if (!existingRecord) {
      return NextResponse.json(API_RESPONSES.NOT_FOUND, { status: 404 })
    }

    await auditWrite(
      async () => {
        return await db.baseinfo.delete({
          where: { uin }
        })
      },
      {
        operationType: 'DELETE',
        tableName: 'baseinfo',
        recordId: uin,
        reason,
        beforeData: existingRecord,
        user
      }
    )

    return NextResponse.json(API_RESPONSES.SUCCESS)
  } catch (error) {
    console.error('BaseInfo删除失败:', error)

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
      message: error instanceof Error ? error.message : '删除失败'
    }, { status: 422 })
  }
}