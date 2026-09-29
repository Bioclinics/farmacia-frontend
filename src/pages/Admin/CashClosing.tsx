import React, { useEffect, useState } from 'react'
import { salesApi } from '../../services/api/sales'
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
import { downloadCsv } from '../../lib/export-csv'
import { Wallet, Download, Loader2 } from 'lucide-react'

interface CashRow {
  userId: number
  userName: string
  username: string
  salesCount: number
  totalSales: number
  totalReceived: number
  totalChange: number
  voidedCount: number
}

interface CashClosing {
  date: string
  perUser: CashRow[]
  totals: { salesCount: number; totalSales: number; voidedCount: number }
}

const todayStr = () => new Date().toISOString().slice(0, 10)
const money = (n: number) => `Bs ${Number(n ?? 0).toFixed(2)}`

const CashClosing: React.FC = () => {
  const [date, setDate] = useState(todayStr())
  const [data, setData] = useState<CashClosing | null>(null)
  const [loading, setLoading] = useState(false)

  const load = async (d: string) => {
    setLoading(true)
    try {
      const res = await salesApi.cashClosing(d)
      setData(res)
    } catch (err) {
      showApiError('Error', err, 'No se pudo cargar el cierre de caja')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(date)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  const exportCsv = () => {
    if (!data) return
    downloadCsv(
      `cierre-caja-${data.date}.csv`,
      ['Vendedor', 'Usuario', 'Ventas', 'Total ventas', 'Recibido', 'Vuelto', 'Anuladas'],
      data.perUser.map((r) => [
        r.userName,
        r.username,
        r.salesCount,
        r.totalSales.toFixed(2),
        r.totalReceived.toFixed(2),
        r.totalChange.toFixed(2),
        r.voidedCount,
      ]),
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Wallet className="w-7 h-7 text-primary" />
            Cierre de caja
          </h1>
          <p className="text-muted-foreground mt-1">Cuadre diario de ventas y efectivo por vendedor</p>
        </div>
        <div className="flex items-center gap-2">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
          <Button variant="outline" onClick={exportCsv} disabled={!data || data.perUser.length === 0} className="gap-2">
            <Download className="w-4 h-4" />
            CSV
          </Button>
        </div>
      </div>

      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-l-4 border-primary">
            <CardHeader><CardTitle className="text-sm">Ventas del día</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{data.totals.salesCount}</div></CardContent>
          </Card>
          <Card className="border-l-4 border-emerald-500">
            <CardHeader><CardTitle className="text-sm">Total recaudado</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{money(data.totals.totalSales)}</div></CardContent>
          </Card>
          <Card className="border-l-4 border-amber-500">
            <CardHeader><CardTitle className="text-sm">Ventas anuladas</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{data.totals.voidedCount}</div></CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Detalle por vendedor</CardTitle>
          <CardDescription>{date}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="p-8 text-center"><Loader2 className="w-7 h-7 animate-spin mx-auto" /></div>
          ) : !data || data.perUser.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay ventas registradas para esta fecha.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendedor</TableHead>
                  <TableHead className="text-center">Ventas</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Recibido</TableHead>
                  <TableHead className="text-right">Vuelto</TableHead>
                  <TableHead className="text-center">Anuladas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.perUser.map((r) => (
                  <TableRow key={r.userId ?? r.username}>
                    <TableCell className="font-medium">
                      {r.userName}
                      <span className="text-xs text-muted-foreground"> (@{r.username})</span>
                    </TableCell>
                    <TableCell className="text-center">{r.salesCount}</TableCell>
                    <TableCell className="text-right font-semibold text-primary">{money(r.totalSales)}</TableCell>
                    <TableCell className="text-right">{money(r.totalReceived)}</TableCell>
                    <TableCell className="text-right">{money(r.totalChange)}</TableCell>
                    <TableCell className="text-center">{r.voidedCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default CashClosing
