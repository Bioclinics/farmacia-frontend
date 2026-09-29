import client from './client'
import type { ReportSummary } from '../../types/api'

export const reportsApi = {
  summary: (params?: { startDate?: string; endDate?: string }): Promise<ReportSummary> =>
    client.get('/reports/summary', { params }).then((r) => r.data),
}

export default reportsApi
