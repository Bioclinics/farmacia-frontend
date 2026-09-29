# Frontend — farmacia-frontend

> Contexto independiente para el desarrollo de la SPA de Bioclinics.
> Lee primero el `CLAUDE.md` raíz para el contexto global del proyecto.

## Stack

- **React 19** con TypeScript (strict, target ES2022)
- **Vite 7** — build tool y dev server
- **React Router 7** — routing declarativo con guards
- **Tailwind CSS 4** — utility-first, paleta personalizada
- **shadcn/ui** (New York style) — componentes headless sobre Radix UI
- **Axios** — cliente HTTP con interceptor JWT
- **React Context API** — estado global (sin Redux ni Zustand)
- **Recharts** — gráficos del dashboard
- **SweetAlert2** — confirmaciones y alertas
- **Lucide React** — iconografía

## Estructura de Carpetas

```
src/
├── components/
│   ├── layout/
│   │   └── Layout.tsx          # Sidebar colapsable + navegación por rol
│   └── ui/                     # Componentes shadcn/ui (no editar directamente)
├── constants/
│   └── roles.ts                # IDs de rol
├── context/
│   ├── AuthContext.tsx          # Estado de autenticación
│   └── DashboardContext.tsx     # KPIs, alertas, rango temporal
├── lib/
│   ├── utils.ts                # cn() helper para classnames
│   └── sweet-alert.ts          # Wrappers de SweetAlert2
├── pages/
│   ├── Auth/
│   ├── Admin/
│   ├── Inventory/
│   ├── Products/
│   ├── Sales/
│   └── Dashboard.tsx
├── routes/
│   └── AppRouter.tsx           # Rutas con guards de rol
└── services/
    └── api/
        ├── client.ts           # Instancia Axios con interceptor
        ├── auth.ts
        ├── products.ts
        ├── inventory.ts
        ├── sales.ts
        ├── dashboard.ts
        └── auditLogs.ts
```

## Convenciones Obligatorias

### Páginas (pages/)

Una página por feature, en su carpeta de dominio correspondiente.

- Estado local con `useState` — no elevar estado innecesariamente
- Llamadas HTTP directamente al service correspondiente (nunca `client.ts` directamente)
- Confirmaciones destructivas siempre con SweetAlert2
- Formularios en `Dialog` de shadcn/ui (no páginas separadas)
- Paginación manejada localmente con estado `page` y `total`

```typescript
// Patrón de página con listado paginado
const [items, setItems] = useState<Product[]>([]);
const [total, setTotal] = useState(0);
const [page, setPage] = useState(1);
const [loading, setLoading] = useState(false);

const fetchItems = async () => {
  setLoading(true);
  try {
    const res = await getProducts({ page, limit: 10 });
    setItems(res.data);
    setTotal(res.total);
  } catch {
    // manejar error
  } finally {
    setLoading(false);
  }
};
```

### Servicios (services/api/)

Un archivo por dominio. Nunca lógica de presentación aquí.

```typescript
// Patrón de service
import client from './client';

export const getProducts = (params: ProductsFilter) =>
  client.get<PaginatedResponse<Product>>('/products', { params }).then(r => r.data);

export const createProduct = (body: CreateProductDto) =>
  client.post<Product>('/products', body).then(r => r.data);
```

- Tipar siempre request y response
- Retornar `r.data` directamente (no el `AxiosResponse` completo)
- Parámetros de filtro como objeto plano en `params`

### Componentes UI (components/ui/)

- Solo componentes de shadcn/ui generados — **no modificar manualmente**
- Para extender: crear un wrapper en `components/` con nombre descriptivo
- Componentes custom propios van en `components/` (no en `components/ui/`)

### Contextos

**AuthContext** — solo para datos de sesión:
- `user`: objeto usuario con `idRole` como número
- `token`: JWT string
- `login(user, token)`: persiste en `localStorage` con claves `bioclinics_user` y `bioclinics_token`
- `logout()`: limpia localStorage y redirige a `/login`
- `ready`: boolean para saber si el contexto ya cargó

**DashboardContext** — solo para el dashboard:
- KPIs, alertas de stock, tendencias, top productos
- Range: `'today' | '7d' | 'month'`
- Auto-refresh cada 60 segundos
- No usar fuera del módulo Dashboard

### Routing y Guards

```typescript
// Rutas protegidas por token
<Route element={<ProtectedRoute />}>
  {/* Rutas de todos los usuarios autenticados */}
</Route>

// Rutas por rol (idRole)
// idRole 1 → super admin
// idRole 2 → admin
// idRole 3 → staff (solo ventas)
```

- Verificar rol siempre desde `useAuth()` — nunca hardcodear IDs en páginas
- Redirigir a `/login` si no hay token (interceptor Axios ya lo hace en 401)
- Las constantes de rol están en `constants/roles.ts`

### Estilos con Tailwind

Paleta de colores del proyecto:

```
primary:   #2e4999   (azul oscuro — botones principales)
secondary: #3d61cc   (azul medio — acciones secundarias)
tertiary:  #1b2a59   (azul muy oscuro — sidebar, headers)
sky-*:     escala 50-900 personalizada
```

- Usar siempre las clases de la paleta del proyecto (`bg-primary`, `text-secondary`, etc.)
- No usar colores hardcodeados en `style={}` — Tailwind siempre
- Responsive: diseñar mobile-first (`sm:`, `md:`, `lg:`)
- Clases condicionales: usar `cn()` de `lib/utils.ts`

```typescript
import { cn } from '@/lib/utils';

<div className={cn('base-class', isActive && 'active-class', variant === 'danger' && 'text-red-500')} />
```

### SweetAlert2

Usar los wrappers de `lib/sweet-alert.ts` — nunca `Swal.fire()` directamente en páginas.

```typescript
// Confirmación destructiva
const confirmed = await confirmDelete('¿Eliminar este producto?');
if (confirmed) await deleteProduct(id);

// Notificación de éxito
await alertSuccess('Producto creado correctamente');
```

### Interceptor Axios (client.ts)

- Base URL desde `import.meta.env.VITE_API_URL`
- Request: añade `Authorization: Bearer <token>` automáticamente
- Response: en error 401, limpia sesión y redirige a `/login`
- **No modificar** la lógica del interceptor salvo causa mayor

### Tipado TypeScript

- Tipar todas las props de componentes con `interface` o `type`
- Tipar respuestas de API en los archivos de service
- Evitar `any` — usar `unknown` y type narrowing si es necesario
- `strict: true` activo — no deshabilitar reglas de TS

## Reglas Críticas

1. **Nunca `client.ts` directo** en páginas — siempre a través de un service
2. **Nunca localStorage directo** para la sesión — usar `AuthContext`
3. **Nunca hardcodear IDs de rol** en páginas — usar `constants/roles.ts`
4. **Siempre `cn()`** para clases condicionales — nunca concatenación de strings
5. **Confirmaciones destructivas siempre con SweetAlert2** — no `window.confirm`
6. **No modificar archivos en `components/ui/`** — son generados por shadcn

## Comandos de Desarrollo

```bash
npm run dev            # Servidor Vite en modo desarrollo
npm run build          # Type-check + build producción
npm run lint           # ESLint
npm run preview        # Preview del build de producción
```

## Alias de Paths

El alias `@/` apunta a `src/`:

```typescript
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import client from '@/services/api/client';
```
