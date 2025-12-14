import client from './client'

export type AuditLogFilters = {
  page?: number
  limit?: number
  startDate?: string
  endDate?: string
  userId?: number
  roleId?: number
  action?: string
  tableName?: string
  recordId?: number
}

export type AuditLogUser = {
  id: number
  name: string
  username: string
  roleId: number
  roleName: string
}

export type AuditLogListItem = {
  id: number
  createdAt: string
  action: string
  tableName: string
  recordId: number | null
  description: string | null
  ipAddress: string | null
  user: AuditLogUser | null
}

export type AuditLogDetail = AuditLogListItem & {
  oldData: Record<string, unknown> | null
  newData: Record<string, unknown> | null
}

type AuditLogListResponse = {
  data: AuditLogListItem[]
  pagination: {
    page: number
    limit: number
    total: number
  }
}

export const auditLogsApi = {
  list: (params?: AuditLogFilters): Promise<AuditLogListResponse> =>
    client.get('/audit-logs', { params }).then(res => res.data),
  get: (id: number): Promise<{ auditLog: AuditLogDetail }> =>
    client.get(`/audit-logs/${id}`).then(res => res.data),
}

export default auditLogsApi
