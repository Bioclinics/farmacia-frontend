import client from './client'
import type { CreateSaleDto, DateRangeFilter } from '../../types/api'

export const salesApi = {
  create: (payload: CreateSaleDto) => client.post('/sales', payload).then(r => r.data),
  list: (params?: DateRangeFilter) => client.get('/sales', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/sales/${id}`).then(r => r.data),
  report: (params?: DateRangeFilter) => client.get('/sales/report', { params }).then(r => r.data),
  void: (id: string | number) => client.post(`/sales/${id}/void`).then(r => r.data),
  cashClosing: (date?: string) =>
    client.get('/sales/cash-closing', { params: date ? { date } : undefined }).then(r => r.data),
}
