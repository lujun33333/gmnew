import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/rbac'
import { getAuditHistory } from '@/lib/audit'
import { UinSchema } from '@/lib/validators/baseinfo'
import { API_RESPONSES } from '@/lib/constants'

interface Params {
  params: {
    recordId: string
  }
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth('editor')(request)
    const recordId = UinSchema.parse(params.recordId)

    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 100)

    const audits = await getAuditHistory(recordId, limit)

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: audits
    })
  } catch (error) {
    console.error('审计记录获取失败:', error)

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