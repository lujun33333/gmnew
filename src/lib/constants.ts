export const GENDER_LABELS = {
  0: '男性',
  1: '女性'
} as const

export const SECPWD_STATUS_LABELS = {
  0: '关闭',
  1: '开启'
} as const

export const SPECL_EFFECT_LABELS = {
  0: '关闭',
  1: '开启'
} as const

export const PAGINATION_LIMITS = {
  MIN_PAGE_SIZE: 1,
  MAX_PAGE_SIZE: 100,
  DEFAULT_PAGE_SIZE: 100
} as const

export const FIELD_LIMITS = {
  UIN: { MIN: 1, MAX: 20 },
  NICKNAME: { MIN: 1, MAX: 50 },
  LEVEL: { MIN: 0, MAX: 999 },
  MONEY: { MIN: 0, MAX: 2147483647 },
  REASON: { MIN: 1, MAX: 200 }
} as const

export const DEFAULT_VALUES = {
  LEVEL: 1,
  MONEY: 30,
  GENDER: 0,
  SECPWD_STATUS: 0,
  SPECL_EFFECT: 0
} as const

export const SENSITIVE_FIELDS = ['money', 'speclEffect', 'secPwdStatus'] as const
export const READONLY_FIELDS = ['id', 'uin', 'regTime', 'version'] as const

export const ROLES = {
  VIEWER: 'viewer',
  EDITOR: 'editor',
  ADMIN: 'admin'
} as const

export const OPERATION_TYPES = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE'
} as const

export const API_RESPONSES = {
  SUCCESS: { code: 0, message: '操作成功' },
  UNAUTHORIZED: { code: 401, message: '未授权访问' },
  FORBIDDEN: { code: 403, message: '权限不足' },
  NOT_FOUND: { code: 404, message: '记录不存在' },
  VALIDATION_ERROR: { code: 422, message: '数据验证失败' },
  CONFLICT: { code: 409, message: '数据冲突' },
  INTERNAL_ERROR: { code: 500, message: '服务器内部错误' }
} as const