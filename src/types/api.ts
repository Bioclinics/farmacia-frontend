// ==========================================================
// Tipos compartidos de la API (entidades y DTOs de request).
// Reflejan las respuestas/JSON del backend NestJS.
// ==========================================================

/** Respuesta paginada estándar (usada por /products). */
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  pages: number
}

// ---------- Entidades ----------

export interface Brand {
  id_brand: number
  name: string
}

export interface Laboratory {
  id_laboratory: number
  name: string
  is_active?: boolean
  is_deleted?: boolean
}

export interface ProductType {
  id_type: number
  name: string
  description?: string | null
  is_active?: boolean
  is_deleted?: boolean
}

export interface Product {
  id_product: number
  name: string
  id_type: number
  id_brand: number
  price: number
  stock: number
  min_stock: number
  is_active: boolean
  is_deleted: boolean
  sku?: string | null
  barcode?: string | null
  units_per_package?: number
  is_fractionable?: boolean
  productType?: ProductType
  brand?: Brand
  created_at?: string
  updated_at?: string
}

export interface Role {
  id: number
  name: string
}

export interface User {
  id: number
  idRole: number
  name: string
  email: string | null
  username: string
  isActive: boolean
  isDeleted?: boolean
  role?: Role
}

export interface Sale {
  id: number
  idUser: number
  notes: string | null
  total: number
  user?: User
  created_at: string
}

export interface ProductOutput {
  id_output: number
  id_sale: number | null
  id_product: number
  quantity: number
  unit_price: number
  subtotal: number
  is_adjustment: boolean
  reason?: string | null
  created_at: string
}

export interface ProductInput {
  id: number
  idProduct: number
  idLaboratory?: number | null
  quantity: number
  unitsPerBox: number
  unitCost?: number | null
  subtotal?: number | null
  isAdjustment: boolean
  reason?: string | null
  createdAt: string
}

// ---------- DTOs de request ----------

export interface ProductsFilter {
  page?: number
  limit?: number
  name?: string
  type?: number
  brand?: number
  isActive?: boolean
}

export interface CreateProductDto {
  name: string
  idType: number
  idBrand: number
  price: number
  stock?: number
  minStock?: number
  isActive?: boolean
  sku?: string
  barcode?: string
  unitsPerPackage?: number
  isFractionable?: boolean
}

export type UpdateProductDto = Partial<CreateProductDto>

export interface NamePayload {
  name: string
}

export interface CreateProductTypeDto {
  name: string
  description?: string
}

export interface CreateUserDto {
  name: string
  email: string
  username: string
  password: string
  idRole: number
}

export interface UpdateUserDto {
  name?: string
  email?: string
  username?: string
  password?: string
  idRole?: number
  isActive?: boolean
}

/** Ítem de venta. El backend toma el precio del catálogo; `unit_price`/`subtotal` se ignoran. */
export interface SaleItemInput {
  id_product: number
  idProduct?: number
  quantity: number
  saleMode?: 'PACKAGE' | 'UNIT'
  unit_price?: number
  subtotal?: number
}

/** El backend deriva el vendedor del JWT y el total del catálogo; `idUser`/`total` se ignoran. */
export interface CreateSaleDto {
  items: SaleItemInput[]
  notes?: string
  idUser?: number
  total?: number
  /** Monto entregado por el cliente; el backend calcula y guarda el vuelto. */
  amountPaid?: number
}

// ---------- Lotes y caducidad ----------

export type LotStatus = 'expired' | 'critical' | 'warning' | 'ok'

export interface ProductLot {
  id: number
  idProduct: number
  idLaboratory: number | null
  lotCode: string | null
  quantity: number
  expirationDate: string
  createdAt: string
  daysToExpire: number
  status: LotStatus
  isPriority: boolean
  product: { id_product: number; name: string } | null
  laboratory: { id_laboratory: number; name: string } | null
}

export interface CreateLotDto {
  idProduct: number
  idLaboratory?: number
  lotCode?: string
  quantity: number
  expirationDate: string
}

// ---------- Reportes / estadísticas ----------

export interface ReportProductStat {
  productId: number
  name: string
  quantity: number
  amount: number
}

export interface ReportSummary {
  period: { from: string; to: string; days: number }
  previousPeriod: { from: string; to: string }
  totals: {
    salesCount: number
    revenue: number
    avgTicket: number
    unitsSold: number
    cogs: number
    grossProfit: number
    margin: number
    received: number
    changeGiven: number
  }
  comparison: { prevRevenue: number; prevSalesCount: number; growth: number }
  byDay: { date: string; salesCount: number; amount: number }[]
  byHour: { hour: number; salesCount: number; amount: number }[]
  topProducts: ReportProductStat[]
  bottomProducts: ReportProductStat[]
  byCategory: { category: string; quantity: number; amount: number }[]
  byBrand: { brand: string; quantity: number; amount: number }[]
  byUser: { userName: string; salesCount: number; amount: number }[]
}

export interface ExpirationAlert {
  lotId: number
  productId: number
  productName: string
  lotCode: string | null
  quantity: number
  expirationDate: string
  daysToExpire: number
  severity: 'expired' | 'critical' | 'warning'
}

export interface CreateEntryDto {
  idProduct: number
  idLaboratory?: number
  quantity: number
  unitsPerBox: number
  unitCost?: number
  subtotal?: number
  isAdjustment?: boolean
  reason?: string
  lotCode?: string
  expirationDate?: string
}

export interface CreateExitDto {
  id_product: number
  quantity: number
  unit_price: number
  subtotal?: number
  is_adjustment?: boolean
  reason?: string
}

export interface CreateAdjustmentDto {
  id_product: number
  quantity: number
  unit_price: number
  reason: string
}

/** Filtros de listados con rango de fechas (ventas, inventario, salidas). */
export interface DateRangeFilter {
  startDate?: string
  endDate?: string
  productId?: number
  laboratoryId?: number
  userId?: number
  date?: string
  page?: number
  limit?: number
  [key: string]: unknown
}
