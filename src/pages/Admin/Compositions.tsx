import React, { useEffect, useMemo, useState } from 'react'
import { compositionsApi } from '../../services/api/compositions'
import { productTypesApi } from '../../services/api/products'
import { laboratoriesApi } from '../../services/api/laboratories'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Badge } from '../../components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select'
import { confirmDelete, showError, showSuccess } from '../../lib/sweet-alert'
import { Loader2, Plus, Edit2, Trash2, Search, FlaskConical, Eye } from 'lucide-react'

interface CompositionItem {
  id: number
  id_composition?: number
  name: string
  description: string | null
  productsCount: number
}

interface CompositionProductItem {
  product_id: number
  product_name: string
  product_price: number
  product_stock: number
  concentration: string
}

const Compositions: React.FC = () => {
  const [items, setItems] = useState<CompositionItem[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [total, setTotal] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<CompositionItem | null>(null)
  const [formName, setFormName] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formLoading, setFormLoading] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailItems, setDetailItems] = useState<CompositionProductItem[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailComposition, setDetailComposition] = useState<CompositionItem | null>(null)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [reportCompositions, setReportCompositions] = useState<CompositionItem[]>([])
  const [reportProductsData, setReportProductsData] = useState<any[]>([])
  const [reportProductsLoading, setReportProductsLoading] = useState(false)
  const [reportProductsFilter, setReportProductsFilter] = useState<string>('all')
  const [reportLaboratories, setReportLaboratories] = useState<any[]>([])
  const [reportLaboratoriesLoading, setReportLaboratoriesLoading] = useState(false)
  const [reportLaboratoryFilter, setReportLaboratoryFilter] = useState<string>('all')
  const [reportTypes, setReportTypes] = useState<any[]>([])
  const [reportTypesLoading, setReportTypesLoading] = useState(false)
  const [reportTypeFilter, setReportTypeFilter] = useState<string>('all')
  const [reportSubtypes, setReportSubtypes] = useState<any[]>([])
  const [reportSubtypesLoading, setReportSubtypesLoading] = useState(false)
  const [reportSubtypeFilter, setReportSubtypeFilter] = useState<string>('all')
  const [reportSalesData, setReportSalesData] = useState<any[]>([])
  const [reportSalesLoading, setReportSalesLoading] = useState(false)
  const [salesFilterComposition, setSalesFilterComposition] = useState<string>('all')
  const [salesStartDate, setSalesStartDate] = useState('')
  const [salesEndDate, setSalesEndDate] = useState('')
  const [reportCombinedData, setReportCombinedData] = useState<any[]>([])
  const [reportCombinedLoading, setReportCombinedLoading] = useState(false)
  const [combinedFilterComposition, setCombinedFilterComposition] = useState<string>('all')
  const [combinedIncludeInactive, setCombinedIncludeInactive] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 400)
    return () => window.clearTimeout(timer)
  }, [search])

  const pages = useMemo(() => {
    if (limit <= 0) return 1
    return total > 0 ? Math.ceil(total / limit) : 1
  }, [limit, total])

  const loadCompositions = async (pageValue = page, limitValue = limit, searchValue = debouncedSearch) => {
    setLoading(true)
    try {
      const params: any = { page: pageValue, limit: limitValue }
      if (searchValue) params.search = searchValue
      const response = await compositionsApi.list(params)
      const data = Array.isArray(response?.data) ? response.data : []
      const pagination = response?.pagination ?? { page: pageValue, limit: limitValue, total: data.length }
      const formatted = data.map((item: any) => ({
        id: item.id ?? item.id_composition ?? item.idComposition ?? item.id,
        id_composition: item.id_composition ?? item.id ?? item.idComposition,
        name: item.name,
        description: item.description ?? null,
        productsCount: Number(item.productsCount ?? item.productCount ?? item.products?.length ?? 0),
      }))
      setItems(formatted)
      setTotal(Number(pagination.total ?? formatted.length ?? 0))
      setPage(Number(pagination.page ?? pageValue))
      setLimit(Number(pagination.limit ?? limitValue))
    } catch (error) {
      console.error(error)
      showError('Error', 'No se pudieron cargar los principios activos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCompositions(1, limit, debouncedSearch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  useEffect(() => {
    loadCompositions(page, limit, debouncedSearch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit])

  const openNew = () => {
    setEditing(null)
    setFormName('')
    setFormDescription('')
    setShowForm(true)
  }

  const openEdit = (item: CompositionItem) => {
    setEditing(item)
    setFormName(item.name)
    setFormDescription(item.description ?? '')
    setShowForm(true)
  }

  const handleSubmit = async () => {
    const trimmedName = formName.trim()
    if (!trimmedName) {
      showError('Campo requerido', 'El nombre del principio activo es obligatorio')
      return
    }

    const payload = {
      name: trimmedName,
      description: formDescription?.trim() ? formDescription.trim() : undefined,
    }

    setFormLoading(true)
    try {
      if (editing) {
        const id = editing.id_composition ?? editing.id
        await compositionsApi.update(id!, payload)
        showSuccess('Principio activo actualizado')
      } else {
        await compositionsApi.create(payload)
        showSuccess('Principio activo creado')
      }
      setShowForm(false)
      loadCompositions(page, limit, debouncedSearch)
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || 'Error guardando el principio activo'
      showError('Error', message)
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async (item: CompositionItem) => {
    const result = await confirmDelete('¿Eliminar principio activo?')
    if (!result.isConfirmed) return

    try {
      const id = item.id_composition ?? item.id
      await compositionsApi.remove(id!)
      showSuccess('Principio activo eliminado')
      loadCompositions(page, limit, debouncedSearch)
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || 'Error eliminando el principio activo'
      showError('Error', message)
    }
  }

  const openDetail = async (item: CompositionItem) => {
    setDetailComposition(item)
    setDetailLoading(true)
    setDetailItems([])
    setDetailOpen(true)
    try {
      const data = await compositionsApi.getProducts(item.id_composition ?? item.id)
      if (Array.isArray(data)) {
        setDetailItems(data)
      } else {
        setDetailItems([])
      }
    } catch (error) {
      console.error(error)
      showError('Error', 'No se pudieron cargar los productos relacionados')
      setDetailItems([])
    } finally {
      setDetailLoading(false)
    }
  }

  const loadReportCompositions = async () => {
    try {
      const response = await compositionsApi.list({ page: 1, limit: 200 })
      const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
      const mapped: Array<{ id: number; name: string; description: string | null; productsCount: number }> = data.map((item: any) => ({
        id: Number(item.id ?? item.id_composition ?? item.idComposition ?? 0),
        name: String(item.name ?? ''),
        description: item.description ? String(item.description) : null,
        productsCount: Number(item.productsCount ?? 0),
      }))
      setReportCompositions(mapped.filter(option => option.id > 0))
    } catch (error) {
      console.error(error)
    }
  }

  const loadReportLaboratories = async () => {
    setReportLaboratoriesLoading(true)
    try {
      const data = await laboratoriesApi.list({ limit: 200 })
      if (Array.isArray(data)) {
        setReportLaboratories(data)
      } else if (Array.isArray((data as any)?.data)) {
        setReportLaboratories((data as any).data)
      } else if (Array.isArray((data as any)?.items)) {
        setReportLaboratories((data as any).items)
      } else {
        setReportLaboratories([])
      }
    } catch (error) {
      console.error(error)
      setReportLaboratories([])
    } finally {
      setReportLaboratoriesLoading(false)
    }
  }

  const loadReportTypes = async () => {
    setReportTypesLoading(true)
    try {
      const data = await productTypesApi.list({ page: 1, limit: 200 })
      if (Array.isArray(data)) {
        setReportTypes(data)
      } else if (Array.isArray((data as any)?.data)) {
        setReportTypes((data as any).data)
      } else if (Array.isArray((data as any)?.items)) {
        setReportTypes((data as any).items)
      } else {
        setReportTypes([])
      }
    } catch (error) {
      console.error(error)
      setReportTypes([])
    } finally {
      setReportTypesLoading(false)
    }
  }

  const loadReportProducts = async () => {
    setReportProductsLoading(true)
    try {
      const params: any = {}
      if (reportProductsFilter !== 'all') {
        const compositionId = Number(reportProductsFilter)
        if (Number.isFinite(compositionId) && compositionId > 0) {
          params.compositionIds = [compositionId]
        }
      }
      if (reportLaboratoryFilter !== 'all') {
        const laboratoryId = Number(reportLaboratoryFilter)
        if (Number.isFinite(laboratoryId) && laboratoryId > 0) {
          params.laboratoryIds = [laboratoryId]
        }
      }
      if (reportTypeFilter !== 'all') {
        const typeId = Number(reportTypeFilter)
        if (Number.isFinite(typeId) && typeId > 0) {
          params.productTypeIds = [typeId]
        }
      }
      if (reportSubtypeFilter !== 'all') {
        const subtypeId = Number(reportSubtypeFilter)
        if (Number.isFinite(subtypeId) && subtypeId > 0) {
          params.productSubtypeIds = [subtypeId]
        }
      }
      const data = await compositionsApi.reports.products(params)
      setReportProductsData(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error(error)
      showError('Error', 'No se pudo generar el reporte de productos')
    } finally {
      setReportProductsLoading(false)
    }
  }

  const handleReportTypeFilterChange = (value: string) => {
    setReportTypeFilter(value)
    setReportSubtypeFilter('all')
    setReportSubtypes([])
  }

  const resetReportProductFilters = () => {
    setReportProductsFilter('all')
    setReportLaboratoryFilter('all')
    setReportTypeFilter('all')
    setReportSubtypeFilter('all')
    setReportSubtypes([])
  }

  const loadReportSales = async () => {
    setReportSalesLoading(true)
    try {
      const params: any = {}
      if (salesFilterComposition !== 'all') params.compositionIds = salesFilterComposition
      if (salesStartDate) params.startDate = salesStartDate
      if (salesEndDate) params.endDate = salesEndDate
      const data = await compositionsApi.reports.sales(params)
      setReportSalesData(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error(error)
      showError('Error', 'No se pudo generar el reporte de ventas')
    } finally {
      setReportSalesLoading(false)
    }
  }

  const loadReportCombined = async () => {
    setReportCombinedLoading(true)
    try {
      const params: any = { includeInactiveProducts: combinedIncludeInactive }
      if (combinedFilterComposition !== 'all') params.compositionIds = combinedFilterComposition
      const data = await compositionsApi.reports.combined(params)
      setReportCombinedData(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error(error)
      showError('Error', 'No se pudo generar el reporte de productos combinados')
    } finally {
      setReportCombinedLoading(false)
    }
  }

  const resetSalesFilters = () => {
    setSalesStartDate('')
    setSalesEndDate('')
    setSalesFilterComposition('all')
    loadReportSales()
  }

  useEffect(() => {
    loadReportCompositions()
    loadReportProducts()
    loadReportSales()
    loadReportCombined()
    loadReportLaboratories()
    loadReportTypes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    loadReportProducts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportProductsFilter, reportLaboratoryFilter, reportTypeFilter, reportSubtypeFilter])

  useEffect(() => {
    if (reportTypeFilter === 'all') {
      setReportSubtypes([])
      setReportSubtypeFilter('all')
      setReportSubtypesLoading(false)
      return
    }
    const parsedTypeId = Number(reportTypeFilter)
    if (!Number.isFinite(parsedTypeId) || parsedTypeId <= 0) {
      setReportSubtypes([])
      setReportSubtypeFilter('all')
      setReportSubtypesLoading(false)
      return
    }

    let active = true
    setReportSubtypesLoading(true)
    productTypesApi
      .listSubtypes(parsedTypeId, { limit: 200 })
      .then(response => {
        if (!active) return
        const data = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : Array.isArray((response as any)?.items)
              ? (response as any).items
              : []
        setReportSubtypes(data)
        const exists = data.some((item: any) => String(item.id_subtype ?? item.id) === reportSubtypeFilter)
        if (!exists) {
          setReportSubtypeFilter('all')
        }
      })
      .catch(error => {
        if (!active) return
        console.error(error)
        setReportSubtypes([])
        setReportSubtypeFilter('all')
      })
      .finally(() => {
        if (active) {
          setReportSubtypesLoading(false)
        }
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportTypeFilter])

  useEffect(() => {
    loadReportCombined()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combinedFilterComposition, combinedIncludeInactive])

  return (
    <div className="space-y-6 animate-fade-in">
      <Card className="border-l-4 border-l-primary/70 shadow-md">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center">
              <FlaskConical className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl">Principios activos</CardTitle>
              <CardDescription>Gestiona los principios activos y sus asociaciones con productos.</CardDescription>
            </div>
          </div>
          <Button onClick={openNew} className="gap-2">
            <Plus className="w-4 h-4" />
            Nuevo principio activo
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-foreground/50" />
              <Input
                placeholder="Buscar por nombre"
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="w-64"
              />
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Total:</span>
              <Badge variant="secondary">{total}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Listado</CardTitle>
          <CardDescription>Revisa y administra los principios activos registrados.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-primary/5">
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-center">Productos asociados</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Cargando principios activos...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                      No se encontraron principios activos
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map(item => (
                    <TableRow key={item.id} className="hover:bg-primary/5">
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="max-w-md">
                        {item.description ? (
                          <p className="text-sm text-foreground/80 line-clamp-2">{item.description}</p>
                        ) : (
                          <span className="text-xs text-muted-foreground">Sin descripción</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={item.productsCount > 0 ? 'default' : 'secondary'}>
                          {item.productsCount}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <Button size="sm" variant="outline" className="gap-2" onClick={() => openDetail(item)}>
                            <Eye className="w-4 h-4" />
                            Ver productos
                          </Button>
                          <Button size="sm" variant="outline" className="gap-2" onClick={() => openEdit(item)}>
                            <Edit2 className="w-4 h-4" />
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="gap-2"
                            onClick={() => handleDelete(item)}
                          >
                            <Trash2 className="w-4 h-4" />
                            Eliminar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              Mostrando página {page} de {pages}
            </div>
            <div className="flex items-center gap-3">
              <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(prev => Math.max(1, prev - 1))}>
                Anterior
              </Button>
              <div className="px-3 py-1 bg-primary/10 rounded-md text-sm font-medium">
                {page} / {pages}
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= pages}
                onClick={() => setPage(prev => Math.min(pages, prev + 1))}
              >
                Siguiente
              </Button>
              <Select value={String(limit)} onValueChange={value => { setLimit(Number(value)); setPage(1) }}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Reportes de principios activos</CardTitle>
          <CardDescription>Analiza la relación de los principios activos con productos, ventas y combinaciones.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4 rounded-lg border border-primary/20 bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Productos por principio activo</h3>
                <p className="text-xs text-muted-foreground">Listado de productos asociados al principio activo seleccionado.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={reportProductsFilter} onValueChange={setReportProductsFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Todos los principios activos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los principios activos</SelectItem>
                    {reportCompositions.map(comp => (
                      <SelectItem key={comp.id} value={String(comp.id)}>
                        {comp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={reportLaboratoryFilter}
                  onValueChange={setReportLaboratoryFilter}
                  disabled={reportLaboratoriesLoading}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Todos los laboratorios" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los laboratorios</SelectItem>
                    {reportLaboratories.map(lab => {
                      const rawId = lab.id ?? lab.id_laboratory ?? lab.idLaboratory
                      if (!rawId) return null
                      const value = String(rawId)
                      return (
                        <SelectItem key={`lab-${value}`} value={value}>
                          {lab.name ?? 'Sin nombre'}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
                <Select
                  value={reportTypeFilter}
                  onValueChange={handleReportTypeFilterChange}
                  disabled={reportTypesLoading}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Todos los tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    {reportTypes.map(type => {
                      const rawId = type.id ?? type.id_type ?? type.idType
                      if (!rawId) return null
                      const value = String(rawId)
                      return (
                        <SelectItem key={`type-${value}`} value={value}>
                          {type.name ?? 'Sin nombre'}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
                <Select
                  value={reportSubtypeFilter}
                  onValueChange={setReportSubtypeFilter}
                  disabled={reportTypeFilter === 'all' || reportSubtypesLoading}
                >
                  <SelectTrigger className="w-52">
                    <SelectValue placeholder="Todos los subtipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los subtipos</SelectItem>
                    {reportSubtypes.map(subtype => {
                      const rawId = subtype.id ?? subtype.id_subtype ?? subtype.idSubtype
                      if (!rawId) return null
                      const value = String(rawId)
                      return (
                        <SelectItem key={`subtype-${value}`} value={value}>
                          {subtype.name ?? 'Sin nombre'}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="sm" onClick={resetReportProductFilters} className="text-xs">
                  Limpiar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadReportProducts}
                  disabled={reportProductsLoading}
                  className="gap-2"
                >
                  {reportProductsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Actualizar
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              {reportProductsLoading ? (
                <div className="py-6 text-center text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generando reporte...</span>
                </div>
              ) : reportProductsData.length === 0 ? (
                <div className="py-6 text-center text-muted-foreground">No se encontraron productos para los criterios seleccionados.</div>
              ) : (
                reportProductsData.map((comp: any) => (
                  <div key={comp.id ?? comp.id_composition ?? comp.name} className="rounded-md border border-primary/20 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm">{comp.name}</p>
                        {comp.description ? (
                          <p className="text-xs text-muted-foreground line-clamp-2">{comp.description}</p>
                        ) : null}
                      </div>
                      <Badge variant="secondary">{comp.productsCount ?? 0} productos</Badge>
                    </div>
                    {Array.isArray(comp.products) && comp.products.length > 0 ? (
                      <div className="space-y-2">
                        {comp.products.map((product: any) => (
                          <div key={`${comp.id}-${product.productId}`} className="flex flex-wrap items-center justify-between gap-3 rounded border border-primary/10 bg-primary/5 px-3 py-2">
                            <div>
                              <p className="text-sm font-medium">{product.productName}</p>
                              <p className="text-xs text-muted-foreground">
                                {[product.concentration, product.brandName, product.typeName, product.subtypeName]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </p>
                              {product.laboratoryName ? (
                                <p className="text-xs text-muted-foreground">Laboratorio: {product.laboratoryName}</p>
                              ) : null}
                            </div>
                            <div className="text-xs text-muted-foreground text-right">
                              <p>Stock: {product.stock ?? 0}</p>
                              <p>Precio: Bs {Number(product.price ?? 0).toFixed(2)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">No hay productos asociados.</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-secondary/20 bg-background p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Ventas por principio activo</h3>
                <p className="text-xs text-muted-foreground">Totales de ventas y cantidades por principio activo.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={salesFilterComposition} onValueChange={setSalesFilterComposition}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Principio activo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los principios activos</SelectItem>
                    {reportCompositions.map(comp => (
                      <SelectItem key={`sales-${comp.id}`} value={String(comp.id)}>
                        {comp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input type="date" value={salesStartDate} onChange={event => setSalesStartDate(event.target.value)} />
                <Input type="date" value={salesEndDate} onChange={event => setSalesEndDate(event.target.value)} />
                <Button variant="ghost" size="sm" onClick={resetSalesFilters} className="text-xs">
                  Limpiar
                </Button>
                <Button size="sm" onClick={loadReportSales} disabled={reportSalesLoading} className="gap-2">
                  {reportSalesLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Consultar
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              {reportSalesLoading ? (
                <div className="py-6 text-center text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generando reporte...</span>
                </div>
              ) : reportSalesData.length === 0 ? (
                <div className="py-6 text-center text-muted-foreground">No se encontraron ventas para los criterios seleccionados.</div>
              ) : (
                reportSalesData.map((item: any) => (
                  <div key={`sales-row-${item.compositionId}`} className="rounded-md border border-secondary/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">{item.compositionName}</p>
                        <p className="text-xs text-muted-foreground">Transacciones: {item.salesCount ?? 0}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-secondary">Bs {Number(item.totalSales ?? 0).toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">{Number(item.totalQuantity ?? 0)} unidades</p>
                      </div>
                    </div>
                    {Array.isArray(item.products) && item.products.length > 0 ? (
                      <div className="space-y-1 text-xs text-muted-foreground">
                        {item.products.map((product: any) => (
                          <div key={`sales-product-${item.compositionId}-${product.productId}`} className="flex items-center justify-between gap-3">
                            <span>{product.productName}</span>
                            <span>{Number(product.totalQuantity ?? 0)} unid • Bs {Number(product.totalSales ?? 0).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-muted-foreground/20 bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Productos combinados</h3>
                <p className="text-xs text-muted-foreground">Productos con más de un principio activo asociado.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Select value={combinedFilterComposition} onValueChange={setCombinedFilterComposition}>
                  <SelectTrigger className="w-52">
                    <SelectValue placeholder="Principio activo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {reportCompositions.map(comp => (
                      <SelectItem key={`combined-${comp.id}`} value={String(comp.id)}>
                        {comp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={combinedIncludeInactive}
                    onChange={event => setCombinedIncludeInactive(event.target.checked)}
                  />
                  Incluir inactivos
                </label>
                <Button size="sm" variant="outline" onClick={loadReportCombined} disabled={reportCombinedLoading} className="gap-2">
                  {reportCombinedLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Actualizar
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              {reportCombinedLoading ? (
                <div className="py-6 text-center text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generando reporte...</span>
                </div>
              ) : reportCombinedData.length === 0 ? (
                <div className="py-6 text-center text-muted-foreground">No se encontraron productos combinados.</div>
              ) : (
                reportCombinedData.map((product: any) => (
                  <div key={`combined-row-${product.productId}`} className="rounded-md border border-muted-foreground/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">{product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Bs {Number(product.price ?? 0).toFixed(2)} • Stock {product.stock ?? 0}
                        </p>
                      </div>
                      <Badge variant={product.isActive ? 'default' : 'secondary'}>
                        {product.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(product.compositions ?? []).map((comp: any) => (
                        <Badge key={`comp-${product.productId}-${comp.id}`} variant="outline">
                          {comp.name} • {comp.concentration}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar principio activo' : 'Nuevo principio activo'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Actualiza los datos del principio activo seleccionado.' : 'Registra un nuevo principio activo.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre *</label>
              <Input
                value={formName}
                onChange={event => setFormName(event.target.value)}
                placeholder="Ej. Amoxicilina"
                disabled={formLoading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Descripción</label>
              <textarea
                value={formDescription}
                onChange={event => setFormDescription(event.target.value)}
                placeholder="Notas adicionales, usos, etc."
                className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                disabled={formLoading}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowForm(false)} disabled={formLoading}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={formLoading} className="gap-2">
              {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Productos asociados {detailComposition ? `- ${detailComposition.name}` : ''}
            </DialogTitle>
            <DialogDescription>
              Consulta los productos vinculados y su concentración específica.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[420px] overflow-y-auto">
            {detailLoading ? (
              <div className="py-10 text-center text-muted-foreground flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Cargando productos...</span>
              </div>
            ) : detailItems.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">Este principio activo no tiene productos asociados.</div>
            ) : (
              <div className="space-y-3">
                {detailItems.map(item => (
                  <div key={`${item.product_id}-${item.concentration}`} className="border rounded-lg p-4 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{item.product_name}</p>
                      <p className="text-xs text-muted-foreground">Concentración: {item.concentration}</p>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <p>Precio: Bs {Number(item.product_price ?? 0).toFixed(2)}</p>
                      <p>Stock: {item.product_stock}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default Compositions
