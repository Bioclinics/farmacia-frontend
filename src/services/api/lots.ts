import client from './client'
import type { ProductLot, CreateLotDto } from '../../types/api'

export const lotsApi = {
  list: (params?: { productId?: number; onlyActive?: boolean }): Promise<ProductLot[]> =>
    client.get('/lots', { params }).then(r => r.data),
  get: (id: number): Promise<ProductLot> => client.get(`/lots/${id}`).then(r => r.data),
  create: (payload: CreateLotDto) => client.post('/lots', payload).then(r => r.data),
  update: (id: number, payload: Partial<CreateLotDto>) => client.patch(`/lots/${id}`, payload).then(r => r.data),
  remove: (id: number) => client.delete(`/lots/${id}`).then(r => r.data),
}

export default lotsApi
