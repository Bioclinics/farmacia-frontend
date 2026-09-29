import client from './client'
import type { NamePayload } from '../../types/api'

export const laboratoriesApi = {
  list: (params?: Record<string, unknown>) => client.get('/laboratories', { params }).then(r => {
    const arr = Array.isArray(r.data) ? r.data : (r.data?.laboratories || r.data?.items || [])
    return arr
  }),
  get: (id: string | number) => client.get(`/laboratories/${id}`).then(r => r.data),
  create: (payload: NamePayload) => client.post('/laboratories', payload).then(r => r.data),
  update: (id: string | number, payload: NamePayload) => client.put(`/laboratories/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/laboratories/${id}`).then(r => r.data),
}
