import React, { useState, useEffect, useContext, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../../context/AuthContext'
import { canSell } from '../../constants/roles'
import { salesApi } from '../../services/api/sales'
import { productsApi } from '../../services/api/products'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Badge } from '../../components/ui/badge'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '../../components/ui/select'
import { showError, showLoading, closeLoading, showSuccess } from '../../lib/sweet-alert'
import { generateReceiptPdf } from '../../lib/receipt'
import { Plus, Trash2, ShoppingCart, AlertCircle, Search } from 'lucide-react'
import { productTypesApi } from '../../services/api/products'

const getErrorMessage = (error: any): string => {
  const payloadMessage = error?.response?.data?.message
  const payloadError = error?.response?.data?.error
  const message = payloadMessage ?? payloadError ?? error?.message

  if (Array.isArray(message)) {
    return message.filter(Boolean).map(String).join('. ')
  }

  if (message && typeof message === 'object') {
    if (typeof message.message === 'string') return message.message
    try {
      return JSON.stringify(message)
    } catch {
      return 'Error interno del servidor'
    }
  }

  return typeof message === 'string' && message.trim().length > 0
    ? message
    : 'Error registrando venta'
}

const CreateSale: React.FC = () => {
  const [items, setItems] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [query, setQuery] = useState<string>('')
  const [types, setTypes] = useState<any[]>([])
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [loading, setLoading] = useState(false)
  const [amountReceived, setAmountReceived] = useState<string>('')
  const lastAddRef = useRef<Record<string, number>>({})
  const [addingIds, setAddingIds] = useState<Record<string, boolean>>({})

  useEffect(() => {
    productsApi.list({ limit: 500 }).then(d => {
      if (d && Array.isArray(d.data)) setProducts(d.data)
      else if (Array.isArray(d)) setProducts(d)
      else if (d?.items && Array.isArray(d.items)) setProducts(d.items)
      else setProducts([])
    }).catch(() => setProducts([]))
    // load product types for filter
    productTypesApi.list().then(d => {
      if (Array.isArray(d)) setTypes(d)
      else if (d?.data && Array.isArray(d.data)) setTypes(d.data)
      else setTypes([])
    }).catch(() => setTypes([]))
  }, [])

  const navigate = useNavigate()
  const { user } = useContext(AuthContext)

  useEffect(() => {
    if (user && !canSell(user.idRole)) {
      navigate('/ventas')
    }
  }, [user])

  // Helpers to work with pill/medicine products and pricing on the UI only
  const getProductForItem = (it: any) =>
    products.find(p => (p.id_product ?? p.id) === (it.productId ?? it.id_product ?? it.idProduct))

  // Admite venta por unidad suelta si está marcado fraccionable y la caja trae >1 unidad.
  const isPillMedicineProduct = (product: any | undefined) => {
    if (!product) return false
    const upp = Number(product.units_per_package ?? product.unitsPerPackage ?? 1)
    const fractionable = product.is_fractionable ?? product.isFractionable ?? false
    return Boolean(fractionable) && upp > 1
  }

  const getUnitsPerPackage = (product: any | undefined) => {
    const raw = Number(product?.units_per_package ?? product?.unitsPerPackage ?? 1)
    return !Number.isFinite(raw) || raw <= 0 ? 1 : raw
  }

  const getEffectiveUnitPrice = (it: any): number => {
    const product = getProductForItem(it)
    const fallbackBase = Number(it.price ?? 0)
    if (!product) {
      return Number.isFinite(fallbackBase) ? Number(fallbackBase.toFixed(2)) : 0
    }

    const basePrice = Number(product.price ?? it.price ?? 0)
    const safeBase = Number.isFinite(basePrice) ? basePrice : 0

    if (!isPillMedicineProduct(product)) {
      return Number(Number(safeBase).toFixed(2))
    }

    const mode = it.saleMode === 'UNIT' || it.saleMode === 'PACKAGE' ? it.saleMode : 'PACKAGE'
    const unitsPerPackage = getUnitsPerPackage(product)

    if (mode === 'UNIT') {
      const unit = unitsPerPackage > 0 ? safeBase / unitsPerPackage : safeBase
      return Number(unit.toFixed(2))
    }

    return Number(safeBase.toFixed(2))
  }

  const addItem = (p: any) => {
    const id = p.id_product ?? p.id
    const price = p.price ?? p.unit_price ?? p.cost ?? 0
    const stock = Number(p.stock ?? 0)
    const isActive = typeof (p.is_active ?? p.isActive) === 'boolean' ? (p.is_active ?? p.isActive) : true
    if (!isActive) {
      showError('Producto desactivado', 'Este producto no está disponible para la venta')
      return
    }
    if (stock <= 0) {
      showError('Producto no disponible', 'Este producto no tiene stock disponible')
      return
    }
    // Si no queda ni una caja completa, la venta por caja es imposible: hay que
    // decidirlo aquí y no al cobrar. Si el producto es fraccionable, las unidades
    // sueltas sí se pueden despachar; si no lo es, no hay nada que vender.
    const unitsPerPackage = getUnitsPerPackage(p)
    const sellsLooseUnits = isPillMedicineProduct(p)
    if (stock < unitsPerPackage && !sellsLooseUnits) {
      showError(
        'Producto no disponible',
        `Quedan ${stock} unidades y este producto solo se vende por caja de ${unitsPerPackage}. ` +
          'Registra una entrada de inventario para poder venderlo.',
      )
      return
    }
    // Prevent accidental double clicks or duplicate rapid calls
    const now = Date.now()
    const key = String(id)
    const last = lastAddRef.current[key] || 0
    if (now - last < 250) {
      console.debug('[createSale] addItem ignored (debounce)', { id, now, last })
      return
    }
    lastAddRef.current[key] = now

    // Mark this product as temporarily adding to disable its button in the UI
    setAddingIds(prev => ({ ...prev, [key]: true }))
    setTimeout(() => setAddingIds(prev => { const copy = { ...prev }; delete copy[key]; return copy }), 350)

    console.debug('[createSale] addItem called', { id, now })

    setItems(prev => {
      const existingIndex = prev.findIndex(it => (it.id_product ?? it.productId ?? it.idProduct) === id)
      if (existingIndex >= 0) {
        // Already in cart: do not increment here. Quantity should be adjusted from the cart controls.
        showError('Producto en carrito', 'Este producto ya está en el carrito. Ajusta la cantidad desde el panel del carrito.')
        return prev
      }
      // Arranca por caja salvo que no quede una caja completa: en ese caso el
      // producto es fraccionable (lo garantiza la comprobación de arriba) y lo
      // que sí se puede despachar son unidades sueltas.
      const saleMode = stock >= unitsPerPackage ? 'PACKAGE' : 'UNIT'
      return [...prev, { productId: id, idProduct: id, id_product: id, quantity: 1, price, unit_price: price, saleMode }]
    })
  }

  const removeItem = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx))
  }

  const updateItemQuantity = (idx: number, qty: number) => {
    setItems(prev => {
      const newItems = [...prev]
      const target = newItems[idx]
      const prod = products.find(p => (p.id_product ?? p.id) === (target.productId ?? target.idProduct ?? target.id_product))
      const isActive = typeof (prod?.is_active ?? prod?.isActive) === 'boolean' ? (prod?.is_active ?? prod?.isActive) : true
      const maxStock = Number(prod?.stock ?? 0)
      const upp = getUnitsPerPackage(prod)
      const mode = target.saleMode === 'UNIT' ? 'UNIT' : 'PACKAGE'
      const maxAllowed = mode === 'UNIT' ? maxStock : Math.floor(maxStock / upp)
      let desired = Number(qty)
      if (Number.isNaN(desired) || desired < 1) desired = 1
      if (!isActive) {
        showError('Producto desactivado', 'Este producto fue desactivado y se ha removido del carrito')
        return newItems.filter((_, i) => i !== idx)
      }
      if (maxAllowed <= 0) {
        showError('Producto no disponible', 'Este producto no tiene stock suficiente')
        desired = 1
      }
      if (desired > maxAllowed) {
        showError(
          'Stock insuficiente',
          mode === 'UNIT' ? `Máximo ${maxAllowed} unidades disponibles` : `Máximo ${maxAllowed} caja(s) disponibles`,
        )
        desired = Math.max(1, maxAllowed)
      }
      newItems[idx].quantity = desired
      return newItems
    })
  }

  const submit = async () => {
    if (items.length === 0) return
    setLoading(true)
    showLoading()
    try {
      for (const it of items) {
        const prod = products.find(p => (p.id_product ?? p.id) === (it.id_product ?? it.productId ?? it.idProduct))
        const available = Number(prod?.stock ?? 0)
        const isActive = typeof (prod?.is_active ?? prod?.isActive) === 'boolean' ? (prod?.is_active ?? prod?.isActive) : true
        if (!isActive) throw new Error(`El producto ${prod?.name ?? it.id_product} está desactivado`)
        if (available <= 0) throw new Error(`El producto ${prod?.name ?? it.id_product} no está disponible`)
        const upp = getUnitsPerPackage(prod)
        const baseUnits = it.saleMode === 'UNIT' ? Number(it.quantity ?? 0) : Number(it.quantity ?? 0) * upp
        if (baseUnits > available) throw new Error(`Cantidad solicitada para ${prod?.name ?? it.id_product} supera el stock disponible (${available} u)`)
      }
      const total = items.reduce((s, it) => {
        const unitPrice = getEffectiveUnitPrice(it)
        return s + unitPrice * Number(it.quantity || 0)
      }, 0)
      let userId: any = null
      try {
        const u = localStorage.getItem('bioclinics_user')
        if (u) {
          const parsed = JSON.parse(u)
          userId = parsed?.id || parsed?.id_user || parsed?.userId || null
        }
      } catch {}

      const receivedNum = amountReceived.trim() !== '' ? Number(amountReceived) : null
      if (receivedNum !== null && (!Number.isFinite(receivedNum) || receivedNum < total)) {
        closeLoading()
        setLoading(false)
        showError('Monto insuficiente', `El monto recibido debe ser mayor o igual a Bs ${total.toFixed(2)}`)
        return
      }

      const payload = {
        idUser: userId,
        total,
        amountPaid: receivedNum ?? undefined,
        items: items.map(it => ({
          id_product: it.id_product,
          idProduct: it.id_product,
          quantity: it.quantity,
          saleMode: (it.saleMode === 'UNIT' ? 'UNIT' : 'PACKAGE') as 'PACKAGE' | 'UNIT',
          unit_price: getEffectiveUnitPrice(it),
          subtotal: getEffectiveUnitPrice(it) * it.quantity
        }))
      }

      const res = await salesApi.create(payload)
      // Genera el recibo en PDF automáticamente.
      try {
        const sale = res?.sale ?? res
        generateReceiptPdf({
          saleId: sale?.id ?? '—',
          date: sale?.created_at ?? new Date().toISOString(),
          seller: user?.username,
          items: items.map((it) => {
            const prod = getProductForItem(it)
            const up = getEffectiveUnitPrice(it)
            return {
              name: prod?.name ?? `#${it.id_product}`,
              quantity: Number(it.quantity),
              unitPrice: up,
              subtotal: up * Number(it.quantity),
            }
          }),
          total,
          amountPaid: sale?.amountPaid ?? receivedNum ?? undefined,
          changeGiven: sale?.changeGiven ?? (receivedNum !== null ? receivedNum - total : undefined),
        })
      } catch {
        /* el recibo es opcional, no interrumpe la venta */
      }
      closeLoading()
      setItems([])
      setAmountReceived('')
      showSuccess('Venta registrada con éxito')
    } catch (err: any) {
      closeLoading()
      setLoading(false)
      showError('Error', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const total = items.reduce((s, it) => {
    const unitPrice = getEffectiveUnitPrice(it)
    return s + unitPrice * Number(it.quantity || 0)
  }, 0)

  const hasReceived = amountReceived.trim() !== ''
  const received = hasReceived ? Number(amountReceived) : 0
  const change = received - total
  const insufficient = hasReceived && (!Number.isFinite(received) || received < total)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground flex items-center gap-2">
          <ShoppingCart className="w-8 h-8 text-primary" />
          Nueva Venta
        </h2>
        <p className="text-foreground/60 text-sm mt-1">Selecciona productos y registra la venta</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Productos disponibles */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/2">
              <CardTitle className="text-lg">Productos disponibles</CardTitle>
              <CardDescription>{products.length} productos en catálogo</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {products.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-foreground/50">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  <p>No hay productos disponibles</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex items-center gap-2 bg-popover p-2 rounded w-full max-w-md">
                      <Search className="w-4 h-4 text-foreground/60" />
                      <Input placeholder="Buscar por nombre..." value={query} onChange={e => setQuery(e.target.value)} />
                    </div>
                    <div>
                      <Select value={typeFilter} onValueChange={val => setTypeFilter(val)}>
                        <SelectTrigger className="w-48">
                          <SelectValue placeholder="Filtrar por tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos</SelectItem>
                          {types.map((t:any) => (
                            <SelectItem key={t.id_type ?? t.id} value={String(t.id_type ?? t.id)}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-auto pr-2">
                  {products
                    .filter((p: any) => {
                      const q = query.toLowerCase()
                      const matchesQuery = !query
                        || (p.name || '').toLowerCase().includes(q)
                        || (p.sku || '').toLowerCase().includes(q)
                        || (p.barcode || '').toLowerCase().includes(q)
                      const matchesType = typeFilter === 'all' || String(p.id_type ?? p.idType ?? p.typeId ?? p.id_product_type ?? p.id) === String(typeFilter)
                      return matchesQuery && matchesType
                    })
                    .map((p: any) => {
                    const stock = Number(p.stock ?? 0)
                    const isActive = typeof (p.is_active ?? p.isActive) === 'boolean' ? (p.is_active ?? p.isActive) : true
                    // Un producto con unidades sueltas pero sin una caja completa
                    // solo se puede despachar si admite venta fraccionada.
                    const unitsPerPackage = getUnitsPerPackage(p)
                    const onlyPartialBox = stock > 0 && stock < unitsPerPackage && !isPillMedicineProduct(p)
                    const unavailable = stock <= 0 || !isActive || onlyPartialBox
                    const inCart = items.some(it => (it.id_product ?? it.productId ?? it.idProduct) === (p.id_product ?? p.id))
                    return (
                      <div
                        key={p.id_product ?? p.id}
                        className={`flex items-center justify-between border rounded-lg p-3 transition-all hover:shadow-md ${
                          unavailable ? 'bg-destructive/5 border-destructive/30' : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <div className="flex-1">
                          <div className="font-medium text-sm text-foreground">{p.name}</div>
                          <div className={`text-xs mt-1 ${unavailable ? 'text-destructive font-medium' : 'text-foreground/60'}`}>
                            {!isActive
                              ? 'Desactivado'
                              : stock <= 0
                                ? 'Sin stock'
                                : onlyPartialBox
                                  ? `Stock: ${stock} — caja incompleta (${unitsPerPackage} u)`
                                  : `Stock: ${p.stock ?? '-'}`}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="text-primary font-semibold text-sm">Bs {Number(p.price || 0).toFixed(2)}</div>
                          <Button
                            disabled={unavailable || loading || Boolean(addingIds[String(p.id_product ?? p.id)]) || inCart}
                            size="sm"
                            variant={!isActive ? 'secondary' : (unavailable ? 'outline' : 'default')}
                            className="h-8 text-xs"
                            onClick={() => addItem(p)}
                          >
                            {!isActive ? 'No disponible' : (onlyPartialBox ? 'Caja incompleta' : (unavailable ? 'Agotado' : (
                              inCart ? 'En carrito' : (
                                <>
                                  <Plus className="w-3 h-3 mr-1" />
                                  Agregar
                                </>
                              )
                            )))}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
                  </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Carrito de venta */}
        <div>
          <Card className="sticky top-6">
            <CardHeader className="bg-gradient-to-r from-primary to-primary/90 text-white rounded-t-lg">
              <CardTitle className="text-lg">Carrito de venta</CardTitle>
              <CardDescription className="text-white/80">{`${items.length} item${items.length !== 1 ? 's' : ''}`}</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {items.length === 0 ? (
                <div className="text-center py-8 text-foreground/50">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No hay items en el carrito</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-auto">
                  {items.map((it, idx) => {
                    const product = products.find(p => (p.id_product ?? p.id) === (it.productId ?? it.id_product ?? it.idProduct))
                    const productName = product?.name ?? it.productId
                    const subtotal = getEffectiveUnitPrice(it) * Number(it.quantity)

                    const unitsPerPackage = getUnitsPerPackage(product)
                    const isPillMedicine = isPillMedicineProduct(product)
                    const saleMode = it.saleMode === 'UNIT' || it.saleMode === 'PACKAGE' ? it.saleMode : 'PACKAGE'

                    const setSaleMode = (mode: 'PACKAGE' | 'UNIT') => {
                      setItems(prev => {
                        const copy = [...prev]
                        if (!copy[idx]) return prev
                        copy[idx] = { ...copy[idx], saleMode: mode }
                        return copy
                      })
                    }

                    return (
                      <div key={idx} className="border border-border rounded-lg p-3 bg-secondary/30">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <div className="font-medium text-sm text-foreground">{productName}</div>
                            <Badge variant="outline" className="mt-1 text-xs">
                              Bs {getEffectiveUnitPrice(it).toFixed(2)} c/u
                            </Badge>
                            {isPillMedicine && (
                              <div className="mt-2 flex flex-col gap-1 text-[11px] text-foreground/80">
                                <span className="font-medium">Modo de venta:</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSaleMode('PACKAGE')}
                                    className={`px-2 py-1 rounded-full border leading-none transition-colors ${
                                      saleMode === 'PACKAGE'
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'bg-background text-foreground border-border'
                                    }`}
                                  >
                                    Paquete ({unitsPerPackage} unid.)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSaleMode('UNIT')}
                                    className={`px-2 py-1 rounded-full border leading-none transition-colors ${
                                      saleMode === 'UNIT'
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'bg-background text-foreground border-border'
                                    }`}
                                  >
                                    Unidad (1 unid.)
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:text-destructive"
                            onClick={() => removeItem(idx)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="1"
                            value={it.quantity}
                            onChange={e => updateItemQuantity(idx, parseInt(e.target.value) || 1)}
                            className="w-16 h-8 text-center"
                            disabled={loading}
                          />
                          <div className="text-sm text-foreground/70">=</div>
                          <div className="text-sm font-semibold text-primary">Bs {subtotal.toFixed(2)}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Total, pago y vuelto */}
              <div className="mt-6 pt-4 border-t border-border">
                <div className="mb-3">
                  <p className="text-sm text-foreground/70">Total a cobrar</p>
                  <p className="text-3xl font-bold text-primary">Bs {total.toFixed(2)}</p>
                </div>

                {/* Calculadora de vuelto — ayuda al vendedor */}
                <div className="mb-4 space-y-2">
                  <label className="text-sm text-foreground/70">Monto recibido (Bs)</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="Ej: 100"
                    value={amountReceived}
                    onChange={e => setAmountReceived(e.target.value)}
                    disabled={loading || items.length === 0}
                    className="h-10"
                  />
                  <div className="flex gap-2 flex-wrap">
                    {[20, 50, 100, 200].map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAmountReceived(String(v))}
                        className="px-2 py-1 text-xs rounded border border-border hover:bg-secondary/40"
                      >
                        Bs {v}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAmountReceived(total.toFixed(2))}
                      className="px-2 py-1 text-xs rounded border border-border hover:bg-secondary/40"
                    >
                      Exacto
                    </button>
                  </div>
                  {hasReceived && (
                    <div
                      className={`flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold ${
                        insufficient ? 'bg-destructive/10 text-destructive' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <span>Vuelto</span>
                      <span>{insufficient ? 'Monto insuficiente' : `Bs ${change.toFixed(2)}`}</span>
                    </div>
                  )}
                </div>

                <Button
                  onClick={submit}
                  disabled={loading || items.length === 0 || insufficient}
                  className="w-full h-10 bg-primary hover:bg-primary/90 text-white"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                      Registrando...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Registrar venta
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default CreateSale
