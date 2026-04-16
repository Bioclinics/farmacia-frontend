import client from './client'

export const productsApi = {
  list: (params?: any) => client.get('/products', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/products/${id}`).then(r => r.data),
  create: (payload: any) => client.post('/products', payload).then(r => r.data),
  update: (id: string | number, payload: any) => client.put(`/products/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/products/${id}`).then(r => r.data),
  activate: (id: string | number) => client.patch(`/products/${id}/activate`).then(r => r.data),
  deactivate: (id: string | number) => client.patch(`/products/${id}/deactivate`).then(r => r.data),
}

export const productTypesApi = {
  list: (params?: any) => client.get('/product-types', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/product-types/${id}`).then(r => r.data),
  create: (payload: any) => client.post('/product-types', payload).then(r => r.data),
  update: (id: string | number, payload: any) => client.put(`/product-types/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/product-types/${id}`).then(r => r.data),
  listSubtypes: (typeId: string | number, params?: any) => client.get(`/product-types/${typeId}/subtypes`, { params }).then(r => r.data),
}

export const brandsApi = {
  list: (params?: any) => client.get('/brands', { params }).then(r => r.data),
  get: (id: string | number) => client.get(`/brands/${id}`).then(r => r.data),
  create: (payload: any) => client.post('/brands', payload).then(r => r.data),
  update: (id: string | number, payload: any) => client.put(`/brands/${id}`, payload).then(r => r.data),
  remove: (id: string | number) => client.delete(`/brands/${id}`).then(r => r.data),
}

