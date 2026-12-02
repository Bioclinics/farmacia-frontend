import React, { useEffect, useMemo, useState } from 'react'
import { auditLogsApi } from '../../services/api/auditLogs'
import type { AuditLogDetail, AuditLogListItem } from '../../services/api/auditLogs'
import { usersApi } from '../../services/api/users'
import { productsApi } from '../../services/api/products'
import { Card } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Badge } from '../../components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select'
import { showError } from '../../lib/sweet-alert'
import { Eye, Loader2, RefreshCcw } from 'lucide-react'

interface PaginationState {
  page: number
  limit: number
  total: number
}

interface MinimalUserOption {
  id: number
  name: string
  username: string
}

const LIMIT = 20

// Etiquetas legibles para las claves más comunes de los datos auditados.
const FIELD_LABELS: Record<string, string> = {
  items: 'Productos',
  quantity: 'Cantidad',
  saleMode: 'Modo de venta',
  subtotal: 'Subtotal',
  idProduct: 'ID producto',
  unitPrice: 'Precio unitario',
  amountPaid: 'Monto recibido',
  changeGiven: 'Vuelto',
  total: 'Total',
  idUser: 'ID usuario',
  idStaff: 'Vendedor',
  notes: 'Notas',
  name: 'Nombre',
  email: 'Email',
  username: 'Usuario',
  idRole: 'Rol',
  price: 'Precio',
  stock: 'Stock',
  minStock: 'Stock mínimo',
  idType: 'Tipo de producto',
  idBrand: 'Marca',
  idLaboratory: 'Laboratorio',
  isActive: 'Activo',
  isFractionable: 'Fraccionable',
  unitsPerPackage: 'Unidades por caja',
  unitsPerBox: 'Unidades por caja',
  unitCost: 'Costo unitario',
  sku: 'SKU',
  barcode: 'Código de barras',
  lotCode: 'N° de lote',
  expirationDate: 'Fecha de caducidad',
  reason: 'Motivo',
  isAdjustment: 'Es ajuste',
}

const SALE_MODE_LABELS: Record<string, string> = {
  PACKAGE: 'Caja',
  UNIT: 'Unidad',
}

const ACTION_STYLE: Record<string, string> = {
  CREATE: 'bg-emerald-100 text-emerald-700',
  UPDATE: 'bg-amber-100 text-amber-700',
  DELETE: 'bg-red-100 text-red-700',
}

const humanizeKey = (key: string): string =>
  FIELD_LABELS[key] ??
  key
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())

const formatLeaf = (key: string, value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (key === 'saleMode' && typeof value === 'string') return SALE_MODE_LABELS[value] ?? value
  return String(value)
}

// Evita mostrar claves duplicadas tipo idProduct / id_product (mismo dato).
const dedupeEntries = (obj: Record<string, unknown>): [string, unknown][] => {
  const seen = new Set<string>()
  return Object.entries(obj).filter(([k]) => {
    const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (seen.has(norm)) return false
    seen.add(norm)
    return true
  })
}

type ProductMap = Record<number, string>

const MONEY_KEYS = new Set([
  'subtotal',
  'total',
  'amountpaid',
  'changegiven',
  'price',
  'unitprice',
  'unitcost',
])
const normKey = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '')
const money = (v: unknown) => `Bs ${Number(v ?? 0).toFixed(2)}`
const isNumericLike = (v: unknown) =>
  typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)))

// Valor "hoja" con formato amigable (badges, dinero, nombre de producto).
const LeafValue: React.FC<{ keyName: string; value: unknown; products: ProductMap }> = ({
  keyName,
  value,
  products,
}) => {
  const nk = normKey(keyName)
  if (typeof value === 'boolean') {
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
          value ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'
        }`}
      >
        {value ? 'Sí' : 'No'}
      </span>
    )
  }
  if (nk === 'idproduct' && isNumericLike(value)) {
    const name = products[Number(value)]
    return <span className="font-medium">{name ?? `Producto #${value}`}</span>
  }
  if (keyName === 'saleMode') {
    return (
      <span className="inline-flex rounded-full border border-border px-2 py-0.5 text-xs">
        {SALE_MODE_LABELS[String(value)] ?? String(value)}
      </span>
    )
  }
  if (MONEY_KEYS.has(nk) && isNumericLike(value)) {
    return <span className="font-semibold text-primary">{money(value)}</span>
  }
  return <span className="break-words text-right font-medium">{formatLeaf(keyName, value)}</span>
}

// Vista tipo recibo para los productos de una venta.
const SaleItemsView: React.FC<{ items: Record<string, unknown>[]; products: ProductMap }> = ({
  items,
  products,
}) => (
  <div className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/60 bg-background">
    {items.map((it, i) => {
      const pid = Number(it.idProduct ?? it.id_product)
      const name = products[pid] ?? `Producto #${pid}`
      const qty = Number(it.quantity ?? 0)
      const mode = it.saleMode === 'UNIT' ? 'Unidad' : 'Caja'
      const unit = Number(it.unitPrice ?? it.unit_price ?? 0)
      const subtotal = Number(it.subtotal ?? 0)
      return (
        <div key={i} className="flex items-center justify-between gap-3 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {qty}
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{name}</div>
              <div className="text-xs text-muted-foreground">
                {mode} · {money(unit)} c/u
              </div>
            </div>
          </div>
          <div className="shrink-0 text-sm font-semibold text-primary">{money(subtotal)}</div>
        </div>
      )
    })}
  </div>
)

const DataObject: React.FC<{ obj: Record<string, unknown>; products: ProductMap }> = ({
  obj,
  products,
}) => (
  <div className="space-y-2">
    {dedupeEntries(obj).map(([key, value]) => {
      const isObjectArray =
        Array.isArray(value) &&
        value.length > 0 &&
        value.every((x) => x && typeof x === 'object' && !Array.isArray(x))

      if (isObjectArray && normKey(key) === 'items') {
        const arr = value as Record<string, unknown>[]
        return (
          <div key={key} className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {humanizeKey(key)} ({arr.length})
            </div>
            <SaleItemsView items={arr} products={products} />
          </div>
        )
      }

      if (isObjectArray) {
        const arr = value as Record<string, unknown>[]
        return (
          <div key={key} className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {humanizeKey(key)} ({arr.length})
            </div>
            <div className="space-y-1.5">
              {arr.map((item, i) => (
                <div key={i} className="rounded-md border border-border/60 bg-background/70 p-2">
                  <DataObject obj={item} products={products} />
                </div>
              ))}
            </div>
          </div>
        )
      }

      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return (
          <div key={key} className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground">{humanizeKey(key)}</div>
            <div className="border-l border-border/60 pl-3">
              <DataObject obj={value as Record<string, unknown>} products={products} />
            </div>
          </div>
        )
      }

      if (Array.isArray(value)) {
        return (
          <div key={key} className="flex items-start justify-between gap-3 text-sm">
            <span className="shrink-0 text-muted-foreground">{humanizeKey(key)}</span>
            <span className="break-words text-right font-medium">
              {value.map((v) => formatLeaf(key, v)).join(', ') || '—'}
            </span>
          </div>
        )
      }

      return (
        <div key={key} className="flex items-start justify-between gap-3 text-sm">
          <span className="shrink-0 text-muted-foreground">{humanizeKey(key)}</span>
          <LeafValue keyName={key} value={value} products={products} />
        </div>
      )
    })}
  </div>
)

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogListItem[]>([])
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, limit: LIMIT, total: 0 })
  const [loading, setLoading] = useState(false)

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const ALL_VALUE = 'all'

  const [userId, setUserId] = useState('')
  const [roleId, setRoleId] = useState('')
  const [action, setAction] = useState('')
  const [tableName, setTableName] = useState('')
  const [recordId, setRecordId] = useState('')

  const [usersOptions, setUsersOptions] = useState<MinimalUserOption[]>([])
  const [productsMap, setProductsMap] = useState<ProductMap>({})

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState<AuditLogDetail | null>(null)

  const totalPages = useMemo(() => {
    if (!pagination.total) return 1
    return Math.max(1, Math.ceil(pagination.total / pagination.limit))
  }, [pagination])

  const fetchUsers = async () => {
    try {
      const response = await usersApi.list()
      const dataArray = Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : []
      const mapped = dataArray.map((user: any) => ({
        id: Number(user.id ?? user.id_user ?? 0),
        name: user.name ?? '',
        username: user.username ?? '',
      })) as MinimalUserOption[]
      setUsersOptions(mapped.filter(item => item.id))
    } catch (error) {
      console.error(error)
      setUsersOptions([])
      showError('Error', 'No se pudo cargar la lista de usuarios para los filtros')
    }
  }

  const fetchProductsMap = async () => {
    try {
      // 500 es el máximo que admite el backend (PaginationDto: @Max(500));
      // pedir más devolvía 400 Bad Request y dejaba el mapa de nombres vacío.
      const res = await productsApi.list({ limit: 500 })
      const arr = (res?.data ?? (Array.isArray(res) ? res : [])) as any[]
      const map: ProductMap = {}
      arr.forEach((p) => {
        const id = Number(p.id_product ?? p.id)
        if (id) map[id] = p.name
      })
      setProductsMap(map)
    } catch {
      setProductsMap({})
    }
  }

  const fetchLogs = async (pageOverride?: number) => {
    setLoading(true)
    try {
      const params: Record<string, any> = {
        page: pageOverride ?? pagination.page,
        limit: LIMIT,
      }
      if (startDate) params.startDate = startDate
      if (endDate) params.endDate = endDate
      if (userId) params.userId = Number(userId)
      if (roleId) params.roleId = Number(roleId)
      if (action.trim()) params.action = action.trim()
      if (tableName.trim()) params.tableName = tableName.trim()
      if (recordId) params.recordId = Number(recordId)

      const result = await auditLogsApi.list(params)
      const list = Array.isArray(result.data) ? result.data : []
      setLogs(list)
      const total = result.pagination?.total ?? list.length
      const pageValue = result.pagination?.page ?? params.page
      const limitValue = result.pagination?.limit ?? LIMIT
      setPagination({ page: pageValue, limit: limitValue, total })
    } catch (error) {
      console.error(error)
      setLogs([])
      setPagination(prev => ({ ...prev, total: 0 }))
      showError('Error', 'No se pudieron cargar los logs de auditoría')
    } finally {
      setLoading(false)
    }
  }

  const resetFilters = () => {
    setStartDate('')
    setEndDate('')
    setUserId('')
    setRoleId('')
    setAction('')
    setTableName('')
    setRecordId('')
    setPagination(prev => ({ ...prev, page: 1 }))
    fetchLogs(1)
  }

  const openDetail = async (id: number) => {
    setDetailOpen(true)
    setDetail(null)
    setDetailLoading(true)
    try {
      const response = await auditLogsApi.get(id)
      setDetail(response.auditLog)
    } catch (error) {
      console.error(error)
      showError('Error', 'No se pudo cargar el detalle del log')
    } finally {
      setDetailLoading(false)
    }
  }

  const handlePageChange = (direction: 'prev' | 'next') => {
    const nextPage = direction === 'prev' ? pagination.page - 1 : pagination.page + 1
    if (nextPage < 1 || nextPage > totalPages) return
    setPagination(prev => ({ ...prev, page: nextPage }))
    fetchLogs(nextPage)
  }

  useEffect(() => {
    fetchUsers()
    fetchProductsMap()
    fetchLogs(1)
  }, [])

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchLogs()
    }, 400)
    return () => clearTimeout(delay)
  }, [startDate, endDate, userId, roleId, action, tableName, recordId])

  const formatDateTime = (iso: string) => {
    const parsed = new Date(iso)
    return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleString()
  }

  const renderJsonBlock = (data: Record<string, unknown> | null, emptyLabel: string) => {
    if (!data || Object.keys(data).length === 0) {
      return <p className="text-sm text-muted-foreground">{emptyLabel}</p>
    }
    return (
      <div className="bg-muted/40 rounded-md p-3 max-h-72 overflow-y-auto">
        <DataObject obj={data} products={productsMap} />
      </div>
    )
  }

  const appliedUserLabel = useMemo(() => {
    if (!userId) return 'Usuario'
    const option = usersOptions.find(user => String(user.id) === userId)
    if (!option) return 'Usuario'
    return `${option.name || option.username}`
  }, [userId, usersOptions])

  const roleLabel = useMemo(() => {
    if (!roleId) return 'Rol'
    return Number(roleId) === 2 ? 'Admin' : Number(roleId) === 3 ? 'Staff' : 'Rol'
  }, [roleId])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Logs de auditoría</h1>
          <p className="text-muted-foreground mt-1">Revisa las acciones realizadas en el sistema</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={resetFilters}>
          <RefreshCcw className="w-4 h-4" />
          Limpiar filtros
        </Button>
      </div>

      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium">Desde</label>
            <Input type="date" value={startDate} onChange={event => { setStartDate(event.target.value); setPagination(prev => ({ ...prev, page: 1 })); }} />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Hasta</label>
            <Input type="date" value={endDate} onChange={event => { setEndDate(event.target.value); setPagination(prev => ({ ...prev, page: 1 })); }} />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Usuario</label>
            <Select value={userId || ALL_VALUE} onValueChange={value => {
              const normalized = value === ALL_VALUE ? '' : value
              setUserId(normalized)
              setPagination(prev => ({ ...prev, page: 1 }))
            }}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Usuario">{appliedUserLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                {usersOptions.map(option => (
                  <SelectItem key={option.id} value={String(option.id)}>
                    {option.name ? `${option.name} (${option.username})` : option.username}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Rol</label>
            <Select value={roleId || ALL_VALUE} onValueChange={value => {
              const normalized = value === ALL_VALUE ? '' : value
              setRoleId(normalized)
              setPagination(prev => ({ ...prev, page: 1 }))
            }}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Rol">{roleLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>Todos</SelectItem>
                <SelectItem value="2">Admin</SelectItem>
                <SelectItem value="3">Staff</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Acción</label>
            <Input value={action} onChange={event => { setAction(event.target.value); setPagination(prev => ({ ...prev, page: 1 })); }} placeholder="CREATE, UPDATE..." />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Tabla / Módulo</label>
            <Input value={tableName} onChange={event => { setTableName(event.target.value); setPagination(prev => ({ ...prev, page: 1 })); }} placeholder="users, products..." />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">ID de registro</label>
            <Input type="number" value={recordId} onChange={event => { setRecordId(event.target.value); setPagination(prev => ({ ...prev, page: 1 })); }} placeholder="Ej: 42" />
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-12 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin mx-auto" />
            <p className="text-muted-foreground">Cargando logs...</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha y hora</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Acción</TableHead>
                  <TableHead>Módulo</TableHead>
                  <TableHead>ID registro</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      No se encontraron registros con los filtros actuales
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap">{formatDateTime(log.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{log.user?.name || log.user?.username || 'Desconocido'}</span>
                          {log.user?.username && log.user?.name && (
                            <span className="text-xs text-muted-foreground">@{log.user.username}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase">
                          {log.user?.roleName || 'Sin rol'}
                        </Badge>
                      </TableCell>
                      <TableCell>{log.action}</TableCell>
                      <TableCell className="uppercase">{log.tableName}</TableCell>
                      <TableCell>{log.recordId ?? '—'}</TableCell>
                      <TableCell className="max-w-sm truncate" title={log.description ?? ''}>
                        {log.description ?? '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" className="gap-2" onClick={() => openDetail(log.id)}>
                          <Eye className="w-4 h-4" />
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Página {pagination.page} de {totalPages} &bull; {pagination.total} registros
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => handlePageChange('prev')} disabled={pagination.page <= 1}>
                  Anterior
                </Button>
                <Button variant="outline" size="sm" onClick={() => handlePageChange('next')} disabled={pagination.page >= totalPages}>
                  Siguiente
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Detalle del log</DialogTitle>
          </DialogHeader>
          {detailLoading ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin mx-auto" />
              <p className="text-muted-foreground">Cargando detalle...</p>
            </div>
          ) : detail ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-3">
                  <h3 className="text-sm font-semibold text-muted-foreground">Información general</h3>
                  <dl className="mt-2 space-y-1 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Fecha</dt>
                      <dd>{formatDateTime(detail.createdAt)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Acción</dt>
                      <dd>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            ACTION_STYLE[detail.action] ?? 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {detail.action}
                        </span>
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Tabla</dt>
                      <dd className="uppercase">{detail.tableName}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">ID registro</dt>
                      <dd>{detail.recordId ?? '—'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">IP</dt>
                      <dd>{detail.ipAddress ?? '—'}</dd>
                    </div>
                  </dl>
                </Card>
                <Card className="p-3">
                  <h3 className="text-sm font-semibold text-muted-foreground">Usuario</h3>
                  <dl className="mt-2 space-y-1 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Nombre</dt>
                      <dd>{detail.user?.name || detail.user?.username || 'Desconocido'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Usuario</dt>
                      <dd>{detail.user?.username ?? '—'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Rol</dt>
                      <dd>{detail.user?.roleName ?? 'Sin rol'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">ID</dt>
                      <dd>{detail.user?.id ?? '—'}</dd>
                    </div>
                  </dl>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-3 space-y-3">
                  <h3 className="text-sm font-semibold">Datos anteriores</h3>
                  {renderJsonBlock(detail.oldData, 'Sin datos anteriores')}
                </Card>
                <Card className="p-3 space-y-3">
                  <h3 className="text-sm font-semibold">Datos nuevos</h3>
                  {renderJsonBlock(detail.newData, 'Sin datos nuevos')}
                </Card>
              </div>

              {detail.description && (
                <Card className="p-3">
                  <h3 className="text-sm font-semibold">Descripción</h3>
                  <p className="text-sm text-muted-foreground mt-1">{detail.description}</p>
                </Card>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">No se encontró información del log seleccionado.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AuditLogs
