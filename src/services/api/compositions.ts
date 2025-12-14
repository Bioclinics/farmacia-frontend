import client from './client'

export const compositionsApi = {
  list: (params?: any) => client.get('/compositions', { params }).then(r => r.data),
  create: (payload: any) => client.post('/compositions', payload).then(r => r.data),
  update: (id: number | string, payload: any) => client.put(`/compositions/${id}`, payload).then(r => r.data),
  remove: (id: number | string) => client.delete(`/compositions/${id}`).then(r => r.data),
  getProducts: (id: number | string) => client.get(`/compositions/${id}/products`).then(r => r.data),
  searchProducts: (term: string) => client.get('/compositions/search/products', { params: { term } }).then(r => r.data),
  getProductCompositions: (productId: number | string) => client.get(`/products/${productId}/compositions`).then(r => r.data),
  assignProductCompositions: (productId: number | string, payload: any) => client.post(`/products/${productId}/compositions`, payload).then(r => r.data),
  replaceProductCompositions: (productId: number | string, payload: any) => client.put(`/products/${productId}/compositions`, payload).then(r => r.data),
  updateProductComposition: (productId: number | string, compositionId: number | string, payload: any) =>
    client.patch(`/products/${productId}/compositions/${compositionId}`, payload).then(r => r.data),
  removeProductComposition: (productId: number | string, compositionId: number | string) =>
    client.delete(`/products/${productId}/compositions/${compositionId}`).then(r => r.data),
  reports: {
    products: (params?: any) => client.get('/compositions/reports/products', { params }).then(r => r.data),
    sales: (params?: any) => client.get('/compositions/reports/sales', { params }).then(r => r.data),
    combined: (params?: any) => client.get('/compositions/reports/combined-products', { params }).then(r => r.data),
  },
}
