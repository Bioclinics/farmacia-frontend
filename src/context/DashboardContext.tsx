import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { dashboardApi } from '../services/api/dashboard'

export type DashboardRange = 'today' | '7d' | 'month'

export interface DashboardKpis {
  salesToday: number
  revenueToday: number
  salesThisMonth: number
  averageTicketToday: number
  catalogProducts: number
  lowStockProducts: number
  outOfStockProducts: number
  inputsToday: number
  outputsToday: number
}

export interface DashboardInventoryAlert {
  productId: number
  name: string
  stock: number
  minStock: number
  severity: 'warning' | 'critical'
}

export interface DashboardTrendPoint {
  date: string
  salesCount: number
  totalAmount: number
}

export interface DashboardTopProduct {
  productId: number
  name: string
  quantity: number
  amount: number
}

export interface DashboardTopActive {
  compositionId: number
  name: string
  quantity: number
}

export interface DashboardInventoryMovement {
  type: 'input' | 'output'
  productId: number
  name: string
  quantity: number
  createdAt: string
}

interface DashboardState {
  kpis: DashboardKpis | null
  alerts: DashboardInventoryAlert[]
  trend: DashboardTrendPoint[]
  topProducts: DashboardTopProduct[]
  topActives: DashboardTopActive[]
  movements: DashboardInventoryMovement[]
  loading: boolean
  refreshing: boolean
  error: string | null
  lastUpdated: Date | null
  range: DashboardRange
  setRange: (range: DashboardRange) => void
  refresh: () => void
}

const DashboardContext = createContext<DashboardState | undefined>(undefined)

const formatDateKey = (date: Date): string => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const getRangeDates = (range: DashboardRange): { start: string; end: string } => {
  const today = new Date()
  const end = formatDateKey(today)
  const startDate = new Date(today)

  if (range === '7d') {
    startDate.setDate(today.getDate() - 6)
    return { start: formatDateKey(startDate), end }
  }

  if (range === 'month') {
    const first = new Date(today.getFullYear(), today.getMonth(), 1)
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    return { start: formatDateKey(first), end: formatDateKey(last) }
  }

  // today
  return { start: end, end }
}

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [kpis, setKpis] = useState<DashboardKpis | null>(null)
  const [alerts, setAlerts] = useState<DashboardInventoryAlert[]>([])
  const [trend, setTrend] = useState<DashboardTrendPoint[]>([])
  const [topProducts, setTopProducts] = useState<DashboardTopProduct[]>([])
  const [topActives, setTopActives] = useState<DashboardTopActive[]>([])
  const [movements, setMovements] = useState<DashboardInventoryMovement[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [range, setRange] = useState<DashboardRange>('today')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const loadAll = useCallback(async () => {
    try {
      setError(null)
      const { start, end } = getRangeDates(range)
      const today = formatDateKey(new Date())

      const [kpisResp, alertsResp, trendResp, topProductsResp, topActivesResp, movementsResp] = await Promise.all([
        dashboardApi.getKpis({ date: today }),
        dashboardApi.getAlerts({ limit: 30 }),
        dashboardApi.getSalesTrend({ startDate: start, endDate: end }),
        dashboardApi.getTopProducts({ startDate: start, endDate: end, limit: 5 }),
        dashboardApi.getTopActives({ startDate: start, endDate: end, limit: 5 }),
        dashboardApi.getInventoryMovements({ date: today, limit: 15 }),
      ])

      setKpis(kpisResp)
      setAlerts(alertsResp || [])
      setTrend(trendResp || [])
      setTopProducts(topProductsResp || [])
      setTopActives(topActivesResp || [])
      setMovements(movementsResp || [])
      setLastUpdated(new Date())
    } catch (err) {
      if ((err as any)?.name === 'CanceledError') return
      console.error('[Dashboard] load error', err)
      setError('No se pudieron cargar los datos del dashboard.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [range])

  useEffect(() => {
    setLoading(true)
    loadAll()

    const interval = setInterval(() => {
      setRefreshing(true)
      loadAll()
    }, 60000)

    return () => {
      clearInterval(interval)
    }
  }, [loadAll])

  const handleRefresh = useCallback(() => {
    setRefreshing(true)
    loadAll()
  }, [loadAll])

  const value = useMemo<DashboardState>(
    () => ({
      kpis,
      alerts,
      trend,
      topProducts,
      topActives,
      movements,
      loading,
      refreshing,
      error,
      lastUpdated,
      range,
      setRange,
      refresh: handleRefresh,
    }),
    [
      alerts,
      error,
      handleRefresh,
      kpis,
      lastUpdated,
      loading,
      movements,
      range,
      refreshing,
      topActives,
      topProducts,
      trend,
    ],
  )

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

export const useDashboard = (): DashboardState => {
  const ctx = useContext(DashboardContext)
  if (!ctx) {
    throw new Error('useDashboard debe usarse dentro de DashboardProvider')
  }
  return ctx
}
