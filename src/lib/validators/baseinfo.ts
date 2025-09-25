import { z } from 'zod'

export const BaseInfoSearchSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(100),
  sortBy: z.enum(['Uin', 'Experience', 'RegTime']).default('Uin'),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
  uin: z.string().optional(),
  nickName: z.string().optional(),
  experience: z.string().nullable().transform((val) => !val || val === '' ? undefined : parseInt(val)).optional(),
  money: z.string().nullable().transform((val) => !val || val === '' ? undefined : parseInt(val)).optional()
})

export const BaseInfoUpdateSchema = z.object({
  NickName: z.string().min(1).max(50).optional(),
  Experience: z.number().int().min(0).optional(),
  Money: z.number().int().min(0).max(2147483647).optional(),
  Gender: z.number().int().min(0).max(1).optional(),
  SecPwdStatus: z.number().int().min(0).max(2).optional(),
  SpeclEffect: z.number().int().min(0).max(5).optional(),
  reason: z.string().min(1).max(200),
  version: z.number().int().min(0)
})

export const BaseInfoCreateSchema = z.object({
  Uin: z.number().int().min(1),
  NickName: z.string().min(1).max(50),
  Experience: z.number().int().min(0).default(0),
  Money: z.number().int().min(0).max(2147483647).default(30),
  Gender: z.number().int().min(0).max(1).default(0),
  SecPwdStatus: z.number().int().min(0).max(2).default(0).nullable(),
  SpeclEffect: z.number().int().min(0).max(5).default(0).nullable(),
  reason: z.string().min(1).max(200)
})

export const UinSchema = z.number().int().min(1)

export function validateFieldAccess(field: string, userRole: string): boolean {
  const SENSITIVE_FIELDS = ['Money', 'SpeclEffect', 'SecPwdStatus']

  if (SENSITIVE_FIELDS.includes(field) && userRole !== 'admin') {
    return false
  }

  return true
}

export function getUpdatableFields(userRole: string): string[] {
  const BASE_FIELDS = ['NickName', 'Experience', 'Gender']
  const ADMIN_FIELDS = ['Money', 'SpeclEffect', 'SecPwdStatus']

  if (userRole === 'admin') {
    return [...BASE_FIELDS, ...ADMIN_FIELDS]
  }

  if (userRole === 'editor') {
    return BASE_FIELDS
  }

  return []
}

export type BaseInfoSearch = z.infer<typeof BaseInfoSearchSchema>
export type BaseInfoUpdate = z.infer<typeof BaseInfoUpdateSchema>
export type BaseInfoCreate = z.infer<typeof BaseInfoCreateSchema>