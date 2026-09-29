import client from './client'
import type {
  ProductsFilter,
  CreateProductDto,
  UpdateProductDto,
  CreateProductTypeDto,
  NamePayload,
} from '../../types/api'

export const productsApi = {
  list: (params?: ProductsFilter) => client.get('/products', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/products/${id}`).then(r => r.data),
  create: (payload: CreateProductDto) => client.post('/products', payload).then(r => r.data),
  update: (id: string | number, payload: UpdateProductDto) => client.put(`/products/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/products/${id}`).then(r => r.data),
  activate: (id: string | number) => client.patch(`/products/${id}/activate`).then(r => r.data),
  deactivate: (id: string | number) => client.patch(`/products/${id}/deactivate`).then(r => r.data),
}

export const productTypesApi = {
  list: (params?: Record<string, unknown>) => client.get('/product-types', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/product-types/${id}`).then(r => r.data),
  create: (payload: CreateProductTypeDto) => client.post('/product-types', payload).then(r => r.data),
  update: (id: string | number, payload: CreateProductTypeDto) => client.put(`/product-types/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/product-types/${id}`).then(r => r.data),
  listSubtypes: (typeId: string | number, params?: Record<string, unknown>) => client.get(`/product-types/${typeId}/subtypes`, { params }).then(r => r.data),
}

export const brandsApi = {
  list: (params?: Record<string, unknown>) => client.get('/brands', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/brands/${id}`).then(r => r.data),
  create: (payload: NamePayload) => client.post('/brands', payload).then(r => r.data),
  update: (id: string | number, payload: NamePayload) => client.put(`/brands/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/brands/${id}`).then(r => r.data),
}
