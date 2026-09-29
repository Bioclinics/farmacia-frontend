import client from './client'

export const dashboardApi = {
  getKpis: (params?: Record<string, unknown>) => client.get('/dashboard/kpis', { params }).then(res => res.data),
  getAlerts: (params?: Record<string, unknown>) => client.get('/dashboard/alerts', { params }).then(res => res.data),
  getSalesTrend: (params?: Record<string, unknown>) => client.get('/dashboard/sales-trend', { params }).then(res => res.data),
  getTopProducts: (params?: Record<string, unknown>) => client.get('/dashboard/top-products', { params }).then(res => res.data),
  getInventoryMovements: (params?: Record<string, unknown>) => client.get('/dashboard/inventory-movements', { params }).then(res => res.data),
  getExpirationAlerts: (params?: Record<string, unknown>) => client.get('/dashboard/expiration-alerts', { params }).then(res => res.data),
}
