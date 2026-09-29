import React, { useEffect, useState } from 'react'
import { lotsApi } from '../../services/api/lots'
import { productsApi } from '../../services/api/products'
import { inventoryApi } from '../../services/api/inventory'
import type { ProductLot, LotStatus } from '../../types/api'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '../../components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Card } from '../../components/ui/card'
import { Badge } from '../../components/ui/badge'
import { confirmDelete, showError, showApiError, showSuccess } from '../../lib/sweet-alert'
import { Plus, Trash2, CalendarClock, Loader2, Search } from 'lucide-react'

interface Option {
  id: number
  name: string
}

const STATUS_STYLES: Record<LotStatus, { label: string; cls: string }> = {
  expired: { label: 'Vencido', cls: 'bg-red-100 text-red-700 border-red-300' },
  critical: { label: 'Prioridad (≤1 mes)', cls: 'bg-orange-100 text-orange-700 border-orange-300' },
  warning: { label: 'Por vencer (≤3 meses)', cls: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
  ok: { label: 'Vigente', cls: 'bg-emerald-100 text-emerald-700 border-emerald-300' },
}

const Lots: React.FC = () => {
  const [items, setItems] = useState<ProductLot[]>([])
  const [products, setProducts] = useState<Option[]>([])
  const [labs, setLabs] = useState<Option[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | LotStatus>('all')

  const [idProduct, setIdProduct] = useState<string>('')
  const [idLaboratory, setIdLaboratory] = useState<string>('')
  const [lotCode, setLotCode] = useState('')
  const [quantity, setQuantity] = useState<string>('')
  const [expirationDate, setExpirationDate] = useState('')

  const fetchLots = async () => {
    setLoading(true)
    try {
      const data = await lotsApi.list()
      setItems(Array.isArray(data) ? data : [])
    } catch {
      setItems([])
      showError('Error', 'No se pudieron cargar los lotes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLots()
    productsApi
      .list({ limit: 500 })
      .then((d) => {
        const arr = d?.data ?? (Array.isArray(d) ? d : [])
        setProducts(arr.map((p: { id_product: number; name: string }) => ({ id: p.id_product, name: p.name })))
      })
      .catch(() => setProducts([]))
    inventoryApi
      .listLaboratories()
      .then((d) => {
        const arr = Array.isArray(d) ? d : (d?.data ?? d?.laboratories ?? [])
        setLabs(arr.map((l: { id_laboratory: number; name: string }) => ({ id: l.id_laboratory, name: l.name })))
      })
      .catch(() => setLabs([]))
  }, [])

  const openNew = () => {
    setIdProduct('')
    setIdLaboratory('')
    setLotCode('')
    setQuantity('')
    setExpirationDate('')
    setShowForm(true)
  }

  const submit = async () => {
    if (!idProduct) {
      showError('Campo requerido', 'Selecciona un producto')
      return
    }
    if (!expirationDate) {
      showError('Campo requerido', 'La fecha de caducidad es obligatoria')
      return
    }
    try {
      await lotsApi.create({
        idProduct: Number(idProduct),
        idLaboratory: idLaboratory ? Number(idLaboratory) : undefined,
        lotCode: lotCode.trim() || undefined,
        quantity: Number(quantity) || 0,
        expirationDate,
      })
      showSuccess('Lote registrado')
      setShowForm(false)
      fetchLots()
    } catch (err) {
      showApiError('Error', err, 'Error registrando el lote')
    }
  }

  const onDelete = async (lot: ProductLot) => {
    const result = await confirmDelete('¿Eliminar este lote?')
    if (!result.isConfirmed) return
    try {
      await lotsApi.remove(lot.id)
      showSuccess('Lote eliminado')
      fetchLots()
    } catch (err) {
      showApiError('Error', err, 'Error eliminando el lote')
    }
  }

  const STATUS_OPTIONS: { key: 'all' | LotStatus; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'expired', label: 'Vencidos' },
    { key: 'critical', label: 'Prioridad (≤1 mes)' },
    { key: 'warning', label: 'Por vencer (≤3 meses)' },
    { key: 'ok', label: 'Vigentes' },
  ]

  const filtered = items.filter((lot) => {
    const matchesStatus = statusFilter === 'all' || lot.status === statusFilter
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q ||
      (lot.product?.name ?? '').toLowerCase().includes(q) ||
      (lot.lotCode ?? '').toLowerCase().includes(q)
    return matchesStatus && matchesQuery
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <CalendarClock className="w-7 h-7 text-primary" />
            Lotes y caducidad
          </h1>
          <p className="text-muted-foreground mt-1">
            Registra lotes con su fecha de caducidad. Amarillo a 3 meses, prioridad de venta a 1 mes.
          </p>
        </div>
        <Button onClick={openNew} size="lg" className="gap-2">
          <Plus className="w-4 h-4" />
          Nuevo lote
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 max-w-sm w-full">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por producto o N° de lote"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => setStatusFilter(o.key)}
                className={`px-3 py-1.5 rounded-full text-xs ${statusFilter === o.key ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto" />
            <p className="mt-4 text-muted-foreground">Cargando...</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Lote</TableHead>
                <TableHead className="text-center">Cantidad</TableHead>
                <TableHead className="text-center">Caducidad</TableHead>
                <TableHead className="text-center">Días</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No hay lotes que coincidan con el filtro
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((lot) => {
                  const style = STATUS_STYLES[lot.status]
                  return (
                    <TableRow key={lot.id}>
                      <TableCell className="font-medium">{lot.product?.name ?? `#${lot.idProduct}`}</TableCell>
                      <TableCell>{lot.lotCode ?? '—'}</TableCell>
                      <TableCell className="text-center">{lot.quantity}</TableCell>
                      <TableCell className="text-center">{lot.expirationDate}</TableCell>
                      <TableCell className="text-center">
                        {lot.daysToExpire < 0 ? `vencido` : `${lot.daysToExpire}`}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`px-2 py-1 text-xs ${style.cls}`}>
                          {style.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="destructive" onClick={() => onDelete(lot)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nuevo lote</DialogTitle>
            <DialogDescription>La fecha de caducidad es obligatoria.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Producto *</label>
              <select
                value={idProduct}
                onChange={(e) => setIdProduct(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm bg-background"
              >
                <option value="">Selecciona un producto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Laboratorio</label>
              <select
                value={idLaboratory}
                onChange={(e) => setIdLaboratory(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm bg-background"
              >
                <option value="">(Opcional)</option>
                {labs.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">Código de lote</label>
                <Input value={lotCode} onChange={(e) => setLotCode(e.target.value)} placeholder="L-2026-001" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Cantidad</label>
                <Input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Fecha de caducidad *</label>
              <Input type="date" value={expirationDate} onChange={(e) => setExpirationDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button onClick={submit} className="gap-2">Guardar lote</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default Lots
