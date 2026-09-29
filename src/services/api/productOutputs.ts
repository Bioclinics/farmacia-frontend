import client from './client'
import type { DateRangeFilter } from '../../types/api'

export const productOutputsApi = {
  list: (params?: DateRangeFilter) => client.get('/product-outputs', { params }).then(r => r.data),
  findBySale: (saleId: number | string) => client.get('/product-outputs', { params: { saleId } }).then(r => r.data),
}
