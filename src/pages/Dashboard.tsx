import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { DashboardProvider, useDashboard } from '../context/DashboardContext'
import { NumberTicker } from '../components/ui/number-ticker'
import { Loader2, RefreshCw, TrendingUp, AlertTriangle, CalendarClock } from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts'

type TrendMetric = 'count' | 'amount'

const formatCurrency = (value: number): string => {
  return `Bs ${value.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const TopRow: React.FC = () => {
  const navigate = useNavigate()
  const { loading, range, setRange, refreshing, refresh, lastUpdated } = useDashboard()

  const todayLabel = useMemo(() => {
    const d = new Date()
    return d.toLocaleDateString('es-BO')
  }, [])

  const rangeLabel = useMemo(() => {
    if (range === 'today') return 'Hoy'
    if (range === '7d') return 'Últimos 7 días'
    return 'Este mes'
  }, [range])

  return (
    <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border pb-4 mb-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" className="bg-primary text-white" onClick={() => navigate('/ventas/crear')}>
            Nueva venta
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/entradas')}>
            Registrar entrada
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/productos')}>
            Crear producto
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/ventas')}>
            Ver reportes
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 justify-between md:justify-end">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Rango:</span>
            <div className="flex rounded-full bg-muted p-1 text-xs">
              <button
                type="button"
                className={`px-3 py-1 rounded-full ${range === 'today' ? 'bg-primary text-white' : 'text-muted-foreground'}`}
                onClick={() => setRange('today')}
              >
                Hoy
              </button>
              <button
                type="button"
                className={`px-3 py-1 rounded-full ${range === '7d' ? 'bg-primary text-white' : 'text-muted-foreground'}`}
                onClick={() => setRange('7d')}
              >
                7 días
              </button>
              <button
                type="button"
                className={`px-3 py-1 rounded-full ${range === 'month' ? 'bg-primary text-white' : 'text-muted-foreground'}`}
                onClick={() => setRange('month')}
              >
                Mes
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{rangeLabel}</span>
            <span className="hidden xs:inline">·</span>
            <span className="hidden xs:inline">{todayLabel}</span>
          </div>
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8"
            onClick={refresh}
            disabled={loading || refreshing}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
          {lastUpdated && (
            <span className="text-[11px] text-muted-foreground">
              Actualizado: {lastUpdated.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>
      <div className="mt-3">
        <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary" />
          Panel de control
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Resumen de ventas, inventario y movimientos de hoy.
        </p>
      </div>
    </div>
  )
}

const KpiRow: React.FC = () => {
  const { kpis, loading } = useDashboard()

  if (loading || !kpis) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-24 rounded-xl bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  const lowStockStatus = kpis.lowStockProducts === 0 && kpis.outOfStockProducts === 0
    ? 'ok'
    : kpis.outOfStockProducts > 0
      ? 'critical'
      : 'warning'

  const kpiCardClass = (status: 'ok' | 'warning' | 'critical' | 'neutral') => {
    if (status === 'ok') return 'border-l-4 border-emerald-500 bg-emerald-50/40'
    if (status === 'warning') return 'border-l-4 border-amber-500 bg-amber-50/40'
    if (status === 'critical') return 'border-l-4 border-red-500 bg-red-50/40'
    return 'border-l-4 border-primary/70'
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
      <Card className={kpiCardClass(kpis.salesToday > 0 ? 'ok' : 'warning')}>
        <CardHeader>
          <CardTitle className="text-sm">Ventas de hoy</CardTitle>
          <CardDescription>Transacciones registradas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold"><NumberTicker value={kpis.salesToday} /></div>
        </CardContent>
      </Card>

      <Card className={kpiCardClass(kpis.revenueToday > 0 ? 'ok' : 'warning')}>
        <CardHeader>
          <CardTitle className="text-sm">Ingresos de hoy</CardTitle>
          <CardDescription>Total facturado</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold"><NumberTicker value={kpis.revenueToday} prefix="Bs " decimals={2} /></div>
        </CardContent>
      </Card>

      <Card className={kpiCardClass('neutral')}>
        <CardHeader>
          <CardTitle className="text-sm">Ventas del mes</CardTitle>
          <CardDescription>Número de ventas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold"><NumberTicker value={kpis.salesThisMonth} /></div>
        </CardContent>
      </Card>

      <Card className={kpiCardClass('neutral')}>
        <CardHeader>
          <CardTitle className="text-sm">Ticket promedio</CardTitle>
          <CardDescription>Hoy</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold"><NumberTicker value={kpis.averageTicketToday} prefix="Bs " decimals={2} /></div>
        </CardContent>
      </Card>

      <Card className={kpiCardClass('neutral')}>
        <CardHeader>
          <CardTitle className="text-sm">Productos en catálogo</CardTitle>
          <CardDescription>Activos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold"><NumberTicker value={kpis.catalogProducts} /></div>
        </CardContent>
      </Card>

      <Card className={kpiCardClass(lowStockStatus)}>
        <CardHeader>
          <CardTitle className="text-sm">Productos con bajo stock</CardTitle>
          <CardDescription>
            {kpis.outOfStockProducts > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                <AlertTriangle className="w-3 h-3" /> {kpis.outOfStockProducts} sin stock
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold"><NumberTicker value={kpis.lowStockProducts} /></div>
        </CardContent>
      </Card>
    </div>
  )
}

const InventoryAlertsAndTrend: React.FC = () => {
  const { alerts, trend, loading } = useDashboard()
  const [metric, setMetric] = useState<TrendMetric>('count')

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Alertas de inventario</CardTitle>
          <CardDescription>Productos en nivel crítico o bajo</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && alerts.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-12 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay alertas de inventario en este momento.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-auto pr-1">
              {alerts.map((alert) => (
                <div
                  key={alert.productId}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                    alert.severity === 'critical'
                      ? 'border-red-300 bg-red-50'
                      : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-medium truncate max-w-[180px]" title={alert.name}>
                      {alert.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Stock: {alert.stock} · Mínimo: {alert.minStock}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 items-end">
                    <Badge
                      variant="secondary"
                      className={
                        alert.severity === 'critical'
                          ? 'bg-red-500 text-white hover:bg-red-600'
                          : 'bg-amber-500 text-white hover:bg-amber-600'
                      }
                    >
                      {alert.severity === 'critical' ? 'Crítico' : 'Advertencia'}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-[11px]"
                      onClick={() => window.open('/productos', '_self')}
                    >
                      Ver producto
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Ventas por día</CardTitle>
            <CardDescription>Serie temporal de ventas recientes</CardDescription>
          </div>
          <div className="inline-flex rounded-full bg-muted p-1 text-xs">
            <button
              type="button"
              className={`px-3 py-1 rounded-full ${metric === 'count' ? 'bg-primary text-white' : 'text-muted-foreground'}`}
              onClick={() => setMetric('count')}
            >
              Cantidad
            </button>
            <button
              type="button"
              className={`px-3 py-1 rounded-full ${metric === 'amount' ? 'bg-primary text-white' : 'text-muted-foreground'}`}
              onClick={() => setMetric('amount')}
            >
              Monto
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {loading && trend.length === 0 ? (
            <div className="h-48 rounded-xl bg-muted animate-pulse" />
          ) : trend.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay datos de ventas para el rango seleccionado.</p>
          ) : (
            <div className="w-full h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2e4999" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2e4999" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="date" fontSize={11} tickMargin={6} />
                  <YAxis
                    fontSize={11}
                    tickFormatter={(v: number) => (metric === 'amount' ? `Bs ${v}` : v.toString())}
                  />
                  <Tooltip
                    formatter={(value: any) =>
                      metric === 'amount' ? formatCurrency(Number(value)) : value
                    }
                    labelFormatter={(label: any) => `Fecha: ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey={metric === 'amount' ? 'totalAmount' : 'salesCount'}
                    stroke="#2e4999"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorSales)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

const ExpirationAlertsCard: React.FC = () => {
  const { expirationAlerts, loading } = useDashboard()

  const styleFor = (severity: 'expired' | 'critical' | 'warning') => {
    if (severity === 'expired') return 'border-red-400 bg-red-100'
    if (severity === 'critical') return 'border-orange-300 bg-orange-50'
    return 'border-yellow-300 bg-yellow-50'
  }
  const labelFor = (severity: 'expired' | 'critical' | 'warning') => {
    if (severity === 'expired') return 'Vencido'
    if (severity === 'critical') return 'Prioridad de venta'
    return 'Por vencer'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-primary" />
          Caducidad de lotes
        </CardTitle>
        <CardDescription>
          Amarillo: vence en ≤3 meses · Naranja: prioridad de venta (≤1 mes) · Rojo: vencido
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading && expirationAlerts.length === 0 ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-12 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : expirationAlerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay lotes próximos a caducar. 👍</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-auto pr-1">
            {expirationAlerts.map((a) => (
              <div
                key={a.lotId}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${styleFor(a.severity)}`}
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-medium truncate" title={a.productName}>{a.productName}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {a.lotCode ? `Lote ${a.lotCode} · ` : ''}Cad: {a.expirationDate}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Badge variant="outline" className="text-[11px]">
                    {labelFor(a.severity)}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {a.daysToExpire < 0 ? 'vencido' : `${a.daysToExpire} días`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const BottomRow: React.FC = () => {
  const { topProducts, movements, loading } = useDashboard()

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card className="xl:col-span-1">
        <CardHeader>
          <CardTitle>Top 5 productos vendidos</CardTitle>
          <CardDescription>Por cantidad</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && topProducts.length === 0 ? (
            <div className="h-48 rounded-xl bg-muted animate-pulse" />
          ) : topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no hay datos de productos vendidos.</p>
          ) : (
            <div className="w-full h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[...topProducts].sort((a, b) => b.quantity - a.quantity)}
                  layout="vertical"
                  margin={{ left: 50, right: 16, top: 10, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                  <XAxis type="number" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    fontSize={11}
                    width={120}
                    tickFormatter={(val: string) => (val.length > 18 ? `${val.slice(0, 18)}…` : val)}
                  />
                  <Tooltip
                    formatter={(value: any, key: any) =>
                      key === 'amount' ? formatCurrency(Number(value)) : value
                    }
                  />
                  <Bar dataKey="quantity" fill="#2e4999" radius={[4, 4, 4, 4]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="xl:col-span-1">
        <CardHeader>
          <CardTitle>Movimientos de inventario hoy</CardTitle>
          <CardDescription>Entradas y salidas registradas</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && movements.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="h-10 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : movements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay movimientos de inventario hoy.</p>
          ) : (
            <div className="max-h-64 overflow-auto pr-1 text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-muted-foreground border-b">
                    <th className="py-1 pr-2">Hora</th>
                    <th className="py-1 pr-2">Tipo</th>
                    <th className="py-1 pr-2">Producto</th>
                    <th className="py-1 text-right">Cant.</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m, idx) => (
                    <tr key={`${m.productId}-${idx}`} className="border-b last:border-0">
                      <td className="py-1 pr-2 whitespace-nowrap">{m.createdAt.slice(11, 16)}</td>
                      <td className="py-1 pr-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            m.type === 'input'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {m.type === 'input' ? 'Entrada' : 'Salida'}
                        </span>
                      </td>
                      <td className="py-1 pr-2 max-w-[160px] truncate" title={m.name}>
                        {m.name}
                      </td>
                      <td className="py-1 text-right font-medium">{m.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

const DashboardContent: React.FC = () => {
  const { loading, error } = useDashboard()

  if (loading && !error) {
    return (
      <div className="py-10 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <TopRow />
      <KpiRow />
      <InventoryAlertsAndTrend />
      <ExpirationAlertsCard />
      <BottomRow />
    </div>
  )
}

const Dashboard: React.FC = () => {
  return (
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  )
}

export default Dashboard
