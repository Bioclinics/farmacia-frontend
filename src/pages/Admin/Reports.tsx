import React, { useEffect, useMemo, useState } from 'react'
import { reportsApi } from '../../services/api/reports'
import type { ReportSummary } from '../../types/api'
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import { showApiError } from '../../lib/sweet-alert'
import { generateReportPdf } from '../../lib/reports-pdf'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { BarChart3, Download, Loader2, TrendingUp, TrendingDown } from 'lucide-react'

const fmtDate = (d: Date) => d.toISOString().slice(0, 10)
const money = (n: number) =>
  `Bs ${Number(n ?? 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

type Preset = 'today' | '7d' | 'month' | 'custom'

const Reports: React.FC = () => {
  const [preset, setPreset] = useState<Preset>('7d')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [data, setData] = useState<ReportSummary | null>(null)
  const [loading, setLoading] = useState(false)

  const range = useMemo(() => {
    const today = new Date()
    if (preset === 'today') return { start: fmtDate(today), end: fmtDate(today) }
    if (preset === '7d') {
      const s = new Date(today)
      s.setDate(today.getDate() - 6)
      return { start: fmtDate(s), end: fmtDate(today) }
    }
    if (preset === 'month') {
      const s = new Date(today.getFullYear(), today.getMonth(), 1)
      const e = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      return { start: fmtDate(s), end: fmtDate(e) }
    }
    return { start: startDate, end: endDate }
  }, [preset, startDate, endDate])

  useEffect(() => {
    if (preset === 'custom' && (!range.start || !range.end)) return
    let active = true
    setLoading(true)
    reportsApi
      .summary({ startDate: range.start, endDate: range.end })
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => showApiError('Error', err, 'No se pudo cargar el reporte'))
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [range.start, range.end, preset])

  const presetBtn = (key: Preset, label: string) => (
    <button
      type="button"
      onClick={() => setPreset(key)}
      className={`px-3 py-1.5 rounded-full text-sm ${preset === key ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}
    >
      {label}
    </button>
  )

  const totals = data?.totals
  const kpi = (title: string, value: string, cls: string) => (
    <Card className={`border-l-4 ${cls}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  )

  const statTable = (
    title: string,
    icon: React.ReactNode,
    rows: { name: string; quantity: number; amount: number }[],
    col1: string,
  ) => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">{icon}{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{col1}</TableHead>
              <TableHead className="text-right">Cant.</TableHead>
              <TableHead className="text-right">Ingreso</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground py-6">Sin datos</TableCell>
              </TableRow>
            ) : (
              rows.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-right">{r.quantity}</TableCell>
                  <TableCell className="text-right">{money(r.amount)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-primary" />
            Reportes y estadísticas
          </h1>
          <p className="text-muted-foreground mt-1">Ingresos, productos más y menos vendidos, por categoría y vendedor.</p>
        </div>
        <Button
          onClick={() => data && generateReportPdf(data)}
          disabled={!data || loading}
          className="gap-2"
        >
          <Download className="w-4 h-4" />
          Descargar PDF
        </Button>
      </div>

      {/* Selector de período */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          {presetBtn('today', 'Día')}
          {presetBtn('7d', 'Semana')}
          {presetBtn('month', 'Mes')}
          {presetBtn('custom', 'Rango')}
          {preset === 'custom' && (
            <div className="flex items-center gap-2 ml-2">
              <Input type="date" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} className="w-40" />
              <span className="text-muted-foreground">a</span>
              <Input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} className="w-40" />
            </div>
          )}
          {data && (
            <span className="text-xs text-muted-foreground ml-auto">
              {data.period.from} a {data.period.to}
            </span>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="py-12 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>
      ) : !data ? (
        <p className="text-sm text-muted-foreground">Selecciona un período.</p>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            <Card className="border-l-4 border-emerald-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Ingresos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{money(totals!.revenue)}</div>
                <div className={`text-xs mt-1 ${data.comparison.growth >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {data.comparison.growth >= 0 ? '▲' : '▼'} {Math.abs(data.comparison.growth)}% vs período anterior
                </div>
              </CardContent>
            </Card>
            {kpi('Ganancia bruta', money(totals!.grossProfit), 'border-green-600')}
            {kpi('Margen', `${totals!.margin}%`, 'border-teal-500')}
            {kpi('N° de ventas', String(totals!.salesCount), 'border-primary')}
            {kpi('Ticket promedio', money(totals!.avgTicket), 'border-secondary')}
            {kpi('Unidades vendidas', String(totals!.unitsSold), 'border-amber-500')}
          </div>

          {/* Ingresos por día */}
          <Card>
            <CardHeader>
              <CardTitle>Ingresos por día</CardTitle>
              <CardDescription>Total facturado por jornada en el período</CardDescription>
            </CardHeader>
            <CardContent>
              {data.byDay.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay ventas en el período.</p>
              ) : (
                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byDay} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="date" fontSize={11} tickMargin={6} />
                      <YAxis fontSize={11} tickFormatter={(v: number) => `Bs ${v}`} />
                      <Tooltip formatter={(v: number) => money(Number(v))} labelFormatter={(l) => `Fecha: ${l}`} />
                      <Bar dataKey="amount" fill="#2e4999" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Ingresos por hora */}
          <Card>
            <CardHeader>
              <CardTitle>Ingresos por hora</CardTitle>
              <CardDescription>Horas pico de venta en el período</CardDescription>
            </CardHeader>
            <CardContent>
              {data.byHour.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay ventas en el período.</p>
              ) : (
                <div className="w-full h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byHour} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="hour" fontSize={11} tickFormatter={(h: number) => `${h}h`} />
                      <YAxis fontSize={11} tickFormatter={(v: number) => `Bs ${v}`} />
                      <Tooltip formatter={(v: number) => money(Number(v))} labelFormatter={(l) => `${l}:00 h`} />
                      <Bar dataKey="amount" fill="#3d61cc" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tablas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {statTable('Más vendidos', <TrendingUp className="w-4 h-4 text-emerald-600" />, data.topProducts, 'Producto')}
            {statTable('Menos vendidos', <TrendingDown className="w-4 h-4 text-amber-600" />, data.bottomProducts, 'Producto')}
            {statTable('Por categoría', <BarChart3 className="w-4 h-4 text-primary" />, data.byCategory.map((c) => ({ name: c.category, quantity: c.quantity, amount: c.amount })), 'Categoría')}
            {statTable('Por marca', <BarChart3 className="w-4 h-4 text-emerald-700" />, data.byBrand.map((b) => ({ name: b.brand, quantity: b.quantity, amount: b.amount })), 'Marca')}
            {statTable('Por vendedor', <BarChart3 className="w-4 h-4 text-secondary" />, data.byUser.map((u) => ({ name: u.userName, quantity: u.salesCount, amount: u.amount })), 'Vendedor')}
          </div>
        </>
      )}
    </div>
  )
}

export default Reports
