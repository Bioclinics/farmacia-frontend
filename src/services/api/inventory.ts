import client from './client'
import type {
  CreateEntryDto,
  CreateExitDto,
  CreateAdjustmentDto,
  DateRangeFilter,
} from '../../types/api'

export const inventoryApi = {
  entries: (params?: DateRangeFilter) => client.get('/product-inputs', { params }).then(r => r.data),
  createEntry: (payload: CreateEntryDto) => client.post('/product-inputs', payload).then(r => r.data),
  listLaboratories: (params?: Record<string, unknown>) => client.get('/laboratories', { params }).then(r => r.data),
  exits: (params?: DateRangeFilter) => client.get('/product-outputs', { params }).then(r => r.data),
  createExit: (payload: CreateExitDto) => client.post('/product-outputs', payload).then(r => r.data),
  createAdjustment: (payload: CreateAdjustmentDto) => client.post('/product-outputs/adjustment', payload).then(r => r.data),
}
