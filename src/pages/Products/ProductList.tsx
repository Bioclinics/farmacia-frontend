import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { productsApi, productTypesApi, brandsApi } from '../../services/api/products'
import { compositionsApi } from '../../services/api/compositions'
import { laboratoriesApi } from '../../services/api/laboratories'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Badge } from '../../components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table'
import { showError, showToast, confirmDelete, showLoading, closeLoading, showSuccess } from '../../lib/sweet-alert'
import { Package, Plus, Edit2, Trash2, CheckCircle2, XCircle, Loader2, Search, FlaskConical } from 'lucide-react'

const ProductList: React.FC = () => {
	const [items, setItems] = useState<any[]>([])
	const [loading, setLoading] = useState(false)
	const [query, setQuery] = useState('')
	const [selectedType, setSelectedType] = useState<string>('all')
	const [selectedBrand, setSelectedBrand] = useState<string>('all')
	const [selectedLaboratory, setSelectedLaboratory] = useState<string>('all')
	const [selectedSubtype, setSelectedSubtype] = useState<string>('all')
	const [typesOptions, setTypesOptions] = useState<any[]>([])
	const [brandsOptions, setBrandsOptions] = useState<any[]>([])
	const [laboratoriesOptions, setLaboratoriesOptions] = useState<any[]>([])
	const [subtypesOptions, setSubtypesOptions] = useState<any[]>([])
	const [typesLoading, setTypesLoading] = useState(false)
	const [brandsLoading, setBrandsLoading] = useState(false)
	const [laboratoriesLoading, setLaboratoriesLoading] = useState(false)
	const [subtypesLoading, setSubtypesLoading] = useState(false)
	const [page, setPage] = useState(1)
	const [limit, setLimit] = useState(10)
	const [total, setTotal] = useState(0)
	const [pages, setPages] = useState(1)
	const [editing, setEditing] = useState<any | null>(null)
	const [showForm, setShowForm] = useState(false)
	const [compositionFilter, setCompositionFilter] = useState<number[]>([])
	const [compositionFilterModal, setCompositionFilterModal] = useState(false)
	const [tempCompositionSelection, setTempCompositionSelection] = useState<number[]>([])
	const [compositionOptions, setCompositionOptions] = useState<CompositionOption[]>([])
	const [compositionOptionsLoading, setCompositionOptionsLoading] = useState(false)
	const [compositionOptionsSearch, setCompositionOptionsSearch] = useState('')
	const [debouncedCompositionOptionsSearch, setDebouncedCompositionOptionsSearch] = useState('')
	const [isCombinedFilter, setIsCombinedFilter] = useState<'all' | 'combined' | 'single'>('all')
	const [concentrationFilter, setConcentrationFilter] = useState('')
	const [debouncedConcentration, setDebouncedConcentration] = useState('')
	const { user } = useContext(AuthContext)
	const isAdmin = user?.idRole === 2

	const fetchProducts = async (pageNum: number, limitNum: number, queryStr: string) => {
		try {
			setLoading(true)
			const params: any = { page: pageNum, limit: limitNum }
			if (queryStr) params.name = queryStr
			if (selectedType && selectedType !== 'all') params.type = Number(selectedType)
			if (selectedBrand && selectedBrand !== 'all') params.brand = Number(selectedBrand)
			if (selectedLaboratory && selectedLaboratory !== 'all') params.laboratory = Number(selectedLaboratory)
			if (selectedSubtype && selectedSubtype !== 'all') params.subtype = Number(selectedSubtype)
			if (compositionFilter.length > 0) params.compositionIds = compositionFilter.join(',')
			if (isCombinedFilter !== 'all') params.isCombined = isCombinedFilter === 'combined'
			if (debouncedConcentration) params.concentration = debouncedConcentration
			const data = await productsApi.list(params)

			const itemsData = data?.data || data?.items || data || []
			const totalItems = data?.total ?? (Array.isArray(itemsData) ? itemsData.length : 0)
			const pagesCount = limitNum > 0 ? Math.max(1, Math.ceil(totalItems / limitNum)) : 1

			setItems(Array.isArray(itemsData) ? itemsData : [])
			setTotal(totalItems)
			setPages(pagesCount)
		} catch (error) {
			showError('Error', 'No se pudo cargar los productos')
			console.error(error)
		} finally {
			setLoading(false)
		}
	}

	const loadCompositionOptions = async (searchTerm = '') => {
		setCompositionOptionsLoading(true)
		try {
			const response = await compositionsApi.list({ page: 1, limit: 200, search: searchTerm || undefined })
			const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
			const mapped: CompositionOption[] = data
				.map((item: any) => ({
					id: Number(item.id ?? item.id_composition ?? item.idComposition ?? 0),
					name: String(item.name ?? ''),
					productsCount: Number(item.productsCount ?? 0),
				}))
				.filter((option: CompositionOption) => option.id > 0 && option.name.length > 0)
			setCompositionOptions(mapped)
		} catch (error) {
			console.error(error)
		} finally {
			setCompositionOptionsLoading(false)
		}
	}

	const toggleCompositionSelection = (id: number) => {
		setTempCompositionSelection(prev =>
			prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
		)
	}

	const clearCompositionFilters = () => {
		setTempCompositionSelection([])
		setCompositionFilter([])
	}

	const applyCompositionFilter = () => {
		setCompositionFilter(tempCompositionSelection)
		setCompositionFilterModal(false)
	}

	useEffect(() => {
		fetchProducts(1, limit, '')
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	useEffect(() => {
		const timer = window.setTimeout(() => setDebouncedConcentration(concentrationFilter.trim()), 400)
		return () => window.clearTimeout(timer)
	}, [concentrationFilter])

	useEffect(() => {
		const timer = window.setTimeout(() => setDebouncedCompositionOptionsSearch(compositionOptionsSearch.trim()), 300)
		return () => window.clearTimeout(timer)
	}, [compositionOptionsSearch])

	useEffect(() => {
		if (!compositionFilterModal) return
		loadCompositionOptions(debouncedCompositionOptionsSearch)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [compositionFilterModal, debouncedCompositionOptionsSearch])

	useEffect(() => {
		if (compositionFilterModal) {
			setTempCompositionSelection(compositionFilter)
		}
	}, [compositionFilterModal])

	// debounce for search
	useEffect(() => {
		const timer = setTimeout(() => {
			setPage(1)
			fetchProducts(1, limit, query)
		}, 450)
		return () => clearTimeout(timer)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [query, selectedType, selectedBrand, selectedLaboratory, selectedSubtype, compositionFilter, isCombinedFilter, debouncedConcentration])

	// load filter options
	useEffect(() => {
		setTypesLoading(true)
		productTypesApi.list()
			.then(d => {
				if (Array.isArray(d)) setTypesOptions(d)
				else if (d?.data && Array.isArray(d.data)) setTypesOptions(d.data)
				else setTypesOptions([])
			})
			.catch(err => console.error('[types] ', err))
			.finally(() => setTypesLoading(false))

		setBrandsLoading(true)
		brandsApi.list()
			.then(d => {
				if (Array.isArray(d)) setBrandsOptions(d)
				else if (d?.data && Array.isArray(d.data)) setBrandsOptions(d.data)
				else setBrandsOptions([])
			})
			.catch(err => console.error('[brands] ', err))
			.finally(() => setBrandsLoading(false))

		setLaboratoriesLoading(true)
		laboratoriesApi.list()
			.then(d => {
				if (Array.isArray(d)) setLaboratoriesOptions(d)
				else if (d?.data && Array.isArray(d.data)) setLaboratoriesOptions(d.data)
				else setLaboratoriesOptions([])
			})
			.catch(err => console.error('[laboratories] ', err))
			.finally(() => setLaboratoriesLoading(false))
	}, [])

		useEffect(() => {
			if (!selectedType || selectedType === 'all') {
				setSubtypesOptions([])
				setSelectedSubtype('all')
				return
			}
			const parsedTypeId = Number(selectedType)
			if (!Number.isFinite(parsedTypeId) || parsedTypeId <= 0) {
				setSubtypesOptions([])
				setSelectedSubtype('all')
				return
			}
			let active = true
			setSubtypesLoading(true)
			productTypesApi.listSubtypes(parsedTypeId)
				.then(response => {
					if (!active) return
					const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
					setSubtypesOptions(data)
					if (data.length === 0) {
						setSelectedSubtype('all')
						return
					}
					const exists = data.some((item: any) => String(item.id_subtype ?? item.id) === selectedSubtype)
					if (!exists) {
						setSelectedSubtype('all')
					}
				})
				.catch(err => {
					if (!active) return
					console.error('[subtypes] ', err)
					setSubtypesOptions([])
					setSelectedSubtype('all')
				})
				.finally(() => {
					if (active) setSubtypesLoading(false)
				})
			return () => {
				active = false
			}
		// eslint-disable-next-line react-hooks/exhaustive-deps
		}, [selectedType])

	useEffect(() => {
		fetchProducts(page, limit, query)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [page, limit])

	const toggleActive = async (p: any) => {
		try {
			const idProd = p.id_product ?? p.id
			const newState = !p.is_active
			const endpoint = newState ? `/products/${idProd}/activate` : `/products/${idProd}/deactivate`
			const url = `${import.meta.env.VITE_API_URL}${endpoint}`
			showLoading()
			const response = await window.fetch(url, {
				method: 'PATCH',
				headers: {
					'Authorization': `Bearer ${localStorage.getItem('bioclinics_token')}`,
					'Content-Type': 'application/json'
				}
			})
			if (!response.ok) {
				const data = await response.json()
				closeLoading()
				showError('Error', data.message || 'Error actualizando estado')
				return
			}
			closeLoading()
			showToast('success', newState ? 'Producto activado' : 'Producto desactivado')
			fetchProducts(page, limit, query)
		} catch (err: any) {
			closeLoading()
			showError('Error', err?.message || 'Error actualizando estado')
			console.error('[toggleActive] Error:', err)
		}
	}

	const onDelete = async (productId: any) => {
		const result = await confirmDelete('¿Eliminar producto?')
		if (!result.isConfirmed) return
		try {
			showLoading()
			await productsApi.remove(productId)
			closeLoading()
			showSuccess('Producto eliminado')
			fetchProducts(page, limit, query)
		} catch (err: any) {
			closeLoading()
			showError('Error', err?.message || 'Error eliminando producto')
			console.error('[onDelete] Error:', err)
		}
	}

	const openNew = () => {
		setEditing(null)
		setShowForm(true)
	}

	const openEdit = (p: any) => {
		setEditing(p)
		setShowForm(true)
	}

	const submitForm = async (payload: any) => {
		try {
			showLoading()
			if (editing) {
				const editId = editing.id_product ?? editing.id
				await productsApi.update(editId, payload)
				showSuccess('Producto actualizado')
			} else {
				await productsApi.create(payload)
				showSuccess('Producto creado')
			}
			closeLoading()
			setShowForm(false)
			fetchProducts(page, limit, query)
		} catch (err: any) {
			closeLoading()
			showError('Error', err?.message || 'Error guardando producto')
			console.error('[submitForm] Error:', err)
		}
	}

	return (
		<div className="space-y-6">
			<Card className="border-l-4 border-l-primary">
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-3">
							<Package className="w-6 h-6 text-primary" />
							<div>
								<CardTitle>Productos</CardTitle>
								<CardDescription>Administra productos: buscar, paginar y acciones rápidas.</CardDescription>
							</div>
						</div>
						{isAdmin && (
							<Button onClick={openNew} className="gap-2">
								<Plus className="w-4 h-4" />
								Nuevo producto
							</Button>
						)}
					</div>
				</CardHeader>
				<CardContent>
					<div className="flex items-center gap-4 flex-wrap">
						<div className="flex items-center gap-2">
							<Search className="w-4 h-4 text-foreground/60" />
							<Input
								placeholder="Buscar por nombre, SKU..."
								value={query}
								onChange={e => setQuery(e.target.value)}
								className="max-w-sm"
							/>
						</div>

						{/* Type filter */}
						<div>
							<Select value={selectedType} onValueChange={val => { setSelectedType(val); setPage(1) }}>
								<SelectTrigger className="w-44">
									<SelectValue placeholder="Filtrar por tipo" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todos</SelectItem>
									{typesLoading ? (
										<SelectItem value="loading">Cargando...</SelectItem>
									) : (
										typesOptions.map(t => (
											<SelectItem key={t.id_type ?? t.id} value={String(t.id_type ?? t.id)}>{t.name}</SelectItem>
										))
									)}
								</SelectContent>
							</Select>
						</div>

						{/* Brand filter */}
						<div>
							<Select value={selectedBrand} onValueChange={val => { setSelectedBrand(val); setPage(1) }}>
								<SelectTrigger className="w-44">
									<SelectValue placeholder="Filtrar por marca" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todas</SelectItem>
									{brandsLoading ? (
										<SelectItem value="loading">Cargando...</SelectItem>
									) : (
										brandsOptions.map(b => (
											<SelectItem key={b.id_brand ?? b.id} value={String(b.id_brand ?? b.id)}>{b.name}</SelectItem>
										))
									)}
								</SelectContent>
							</Select>
						</div>

						{/* Laboratory filter */}
						<div>
							<Select value={selectedLaboratory} onValueChange={val => { setSelectedLaboratory(val); setPage(1) }}>
								<SelectTrigger className="w-48">
									<SelectValue placeholder="Filtrar por laboratorio" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todos los laboratorios</SelectItem>
									{laboratoriesLoading ? (
										<SelectItem value="loading">Cargando...</SelectItem>
									) : (
										laboratoriesOptions.map(lab => (
											<SelectItem key={lab.id_laboratory ?? lab.id} value={String(lab.id_laboratory ?? lab.id)}>{lab.name}</SelectItem>
										))
									)}
								</SelectContent>
							</Select>
						</div>

						{/* Subtype filter */}
						{selectedType !== 'all' ? (
							<div>
								<Select
									value={selectedSubtype}
									onValueChange={val => { setSelectedSubtype(val); setPage(1) }}
									disabled={subtypesLoading || subtypesOptions.length === 0}
								>
									<SelectTrigger className="w-48">
										<SelectValue placeholder={subtypesLoading ? 'Cargando...' : 'Filtrar por subtipo'} />
									</SelectTrigger>
									<SelectContent>
										{subtypesOptions.length > 0 ? (
											<>
												<SelectItem value="all">Todos los subtipos</SelectItem>
												{subtypesOptions.map(sub => (
													<SelectItem key={sub.id_subtype ?? sub.id} value={String(sub.id_subtype ?? sub.id)}>
														{sub.name}
													</SelectItem>
												))}
											</>
										) : (
											<div className="px-3 py-2 text-sm text-muted-foreground">Este tipo no tiene subtipos</div>
										)}
									</SelectContent>
								</Select>
							</div>
						) : null}

						<div className="flex items-center gap-2">
							<Button
								variant="outline"
								onClick={() => setCompositionFilterModal(true)}
								className="gap-2"
							>
								<FlaskConical className="w-4 h-4" />
								Principios activos
							</Button>
							{compositionFilter.length > 0 && (
								<Badge variant="secondary">{compositionFilter.length}</Badge>
							)}
						</div>

						<div>
							<Select value={isCombinedFilter} onValueChange={val => { setIsCombinedFilter(val as 'all' | 'combined' | 'single'); setPage(1) }}>
								<SelectTrigger className="w-48">
									<SelectValue placeholder="Combinación" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todos los productos</SelectItem>
									<SelectItem value="combined">Combinados</SelectItem>
									<SelectItem value="single">Monocomponente</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex items-center gap-2">
							<Input
								placeholder="Concentración"
								value={concentrationFilter}
								onChange={event => setConcentrationFilter(event.target.value)}
								className="w-48"
							/>
							{debouncedConcentration && (
								<Button variant="ghost" size="sm" onClick={() => setConcentrationFilter('')}>
									Limpiar
								</Button>
							)}
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Lista de Productos</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="border rounded-lg overflow-auto">
						<Table>
							<TableHeader>
								<TableRow className="bg-primary/5">
									<TableHead>Nombre</TableHead>
									<TableHead>Tipo</TableHead>
									<TableHead>Subtipo</TableHead>
									<TableHead>Marca</TableHead>
									<TableHead>Laboratorio</TableHead>
									<TableHead className="text-center">Principios activos</TableHead>
									<TableHead className="text-right">Precio</TableHead>
									<TableHead className="text-right">Unidades por paquete</TableHead>
									<TableHead className="text-right">Stock</TableHead>
									<TableHead className="text-center">Estado</TableHead>
									<TableHead className="text-center">Acciones</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{loading ? (
									<TableRow>
										<TableCell colSpan={10} className="text-center py-8">
											<div className="flex items-center justify-center gap-2">
												<Loader2 className="w-4 h-4 animate-spin" />
												<span>Cargando productos...</span>
											</div>
										</TableCell>
									</TableRow>
								) : items.length === 0 ? (
									<TableRow>
										<TableCell colSpan={10} className="text-center py-8 text-foreground/60">
											No se encontraron productos
										</TableCell>
									</TableRow>
								) : (
									items.map((p: any) => {
										const idProd = p.id_product ?? p.id
										const prodName = p.name || p.description || p.nombre || 'Sin nombre'
										const prodType = p.productType?.name ?? p.typeName ?? '-'
										const brandName = p.brand?.name ?? p.brandName ?? '-'
										const laboratoryName = p.laboratory?.name ?? p.laboratoryName ?? 'Sin laboratorio'
										const normalizedType = (prodType ?? '').toString().toLowerCase()
										const subtypeName = p.subtype?.name ?? p.subtypeName ?? (normalizedType === 'medicamento' ? 'Sin subtipo' : 'N/A')
										const prodPrice = typeof p.price !== 'undefined' ? `Bs ${Number(p.price).toFixed(2)}` : '-'
										const unitsPerPackage = Number(p.units_per_package ?? p.unitsPerPackage ?? 1) || 1
										const prodStock = Number(p.stock ?? p.quantity ?? 0)
										const isActive = typeof p.is_active !== 'undefined' ? p.is_active : Boolean(p.isActive)
										const compositions = Array.isArray(p.productCompositions)
											? p.productCompositions.map((pc: any, index: number) => ({
												id: pc.id_composition ?? pc.idComposition ?? pc.composition?.id_composition ?? index,
												name: pc.composition?.name ?? pc.name ?? 'Sin nombre',
												concentration: pc.concentration ?? '',
											}))
											: []

										return (
											<TableRow key={idProd} className="hover:bg-primary/5">
												<TableCell>
													<div className="font-medium">{prodName}</div>
													{p.sku && <div className="text-xs text-foreground/60">SKU: {p.sku}</div>}
												</TableCell>
												<TableCell>{prodType}</TableCell>
												<TableCell>{subtypeName}</TableCell>
												<TableCell>{brandName}</TableCell>
												<TableCell>{laboratoryName}</TableCell>
												<TableCell className="text-center">
													{compositions.length === 0 ? (
														<span className="text-xs text-muted-foreground">Sin asignar</span>
													) : (
														<div className="flex flex-wrap items-center justify-center gap-1">
															{compositions.map((comp: { id: number | string; name: string; concentration: string }, index: number) => (
																<Badge
																	key={`${idProd}-${comp.id}-${index}`}
																	variant="outline"
																	className="whitespace-nowrap text-xs px-2 py-1"
																>
																	{comp.name}
																	{comp.concentration ? ` • ${comp.concentration}` : ''}
																</Badge>
															))}
														</div>
													)}
												</TableCell>
												<TableCell className="text-right font-medium">{prodPrice}</TableCell>
												<TableCell className="text-right">
													<Badge variant="outline">
														{unitsPerPackage} unid.
													</Badge>
												</TableCell>
												<TableCell className="text-right">
													<Badge variant={prodStock > 0 ? 'default' : 'destructive'}>
														{prodStock} unid.
													</Badge>
												</TableCell>
												<TableCell className="text-center">
													<Badge variant={isActive ? 'default' : 'secondary'}>
														{isActive ? <CheckCircle2 className="w-3 h-3 mr-1 inline" /> : <XCircle className="w-3 h-3 mr-1 inline" />}
														{isActive ? 'Activo' : 'Inactivo'}
													</Badge>
												</TableCell>
												<TableCell className="text-center">
													{isAdmin ? (
														<div className="flex items-center justify-center gap-2">
															<Button size="sm" variant="outline" onClick={() => openEdit(p)} title="Editar">
																<Edit2 className="w-4 h-4" />
															</Button>
															<Button size="sm" variant={isActive ? 'default' : 'secondary'} onClick={() => toggleActive(p)} title={isActive ? 'Desactivar' : 'Activar'}>
																{isActive ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
															</Button>
															<Button size="sm" variant="destructive" onClick={() => onDelete(idProd)} title="Eliminar">
																<Trash2 className="w-4 h-4" />
															</Button>
														</div>
													) : (
														<span className="text-xs text-foreground/60">-</span>
													)}
												</TableCell>
											</TableRow>
										)
									})
								)}
							</TableBody>
						</Table>
					</div>

					<div className="mt-6 flex items-center justify-between">
						<div className="text-sm text-foreground/60">
							Total: <span className="font-medium">{total}</span> productos
						</div>
						<div className="flex items-center gap-3">
							<Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
								Anterior
							</Button>
							<div className="text-sm font-medium px-3 py-1 rounded-md bg-primary/10">
								{page} / {pages}
							</div>
							<Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>
								Siguiente
							</Button>
							<Select value={String(limit)} onValueChange={val => { setLimit(Number(val)); setPage(1) }}>
								<SelectTrigger className="w-20">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="5">5</SelectItem>
									<SelectItem value="10">10</SelectItem>
									<SelectItem value="20">20</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardContent>
			</Card>

			<Dialog open={compositionFilterModal} onOpenChange={setCompositionFilterModal}>
				<DialogContent className="sm:max-w-xl">
					<DialogHeader>
						<DialogTitle>Filtrar por principios activos</DialogTitle>
						<DialogDescription>
							Selecciona uno o varios principios activos para filtrar la lista de productos.
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-4 py-2">
						<Input
							placeholder="Buscar principio activo"
							value={compositionOptionsSearch}
							onChange={event => setCompositionOptionsSearch(event.target.value)}
						/>
						<div className="max-h-72 overflow-y-auto border rounded-md divide-y">
							{compositionOptionsLoading ? (
								<div className="py-6 text-center text-muted-foreground flex items-center justify-center gap-2">
									<Loader2 className="w-4 h-4 animate-spin" />
									<span>Cargando...</span>
								</div>
							) : compositionOptions.length === 0 ? (
								<div className="py-6 text-center text-muted-foreground">No se encontraron principios activos</div>
							) : (
								compositionOptions.map(option => {
									const checked = tempCompositionSelection.includes(option.id)
									return (
										<label key={option.id} className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-muted/60">
											<span className="flex items-center gap-3">
												<input
													type="checkbox"
													className="h-4 w-4"
													checked={checked}
													onChange={() => toggleCompositionSelection(option.id)}
												/>
												<span className="text-sm font-medium">{option.name}</span>
											</span>
											<Badge variant="secondary">{option.productsCount ?? 0}</Badge>
										</label>
									)
								})
							)}
						</div>
					</div>
					<DialogFooter className="gap-2">
						<Button variant="ghost" onClick={() => setCompositionFilterModal(false)}>
							Cerrar
						</Button>
						<Button variant="outline" onClick={clearCompositionFilters}>
							Limpiar filtros
						</Button>
						<Button onClick={applyCompositionFilter}>
							Aplicar
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<Dialog open={showForm} onOpenChange={setShowForm}>
				<DialogContent className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>{editing ? 'Editar producto' : 'Crear producto'}</DialogTitle>
						<DialogDescription>
							{editing ? 'Actualiza los datos del producto.' : 'Ingresa los datos del nuevo producto.'}
						</DialogDescription>
					</DialogHeader>
					<ProductForm initial={editing} onCancel={() => setShowForm(false)} onSave={submitForm} />
				</DialogContent>
			</Dialog>
		</div>
	)
}

interface ProductFormProps {
	initial?: any | null
	onCancel: () => void
	onSave: (payload: any) => void
}

interface ProductCompositionRecord {
	id_composition: number
	concentration: string
	composition?: { id_composition: number; name: string }
}

interface CompositionOption {
	id: number
	name: string
	productsCount?: number
}

interface SelectedComposition {
	id: number
	name: string
	concentration: string
}

const ProductCompositionsManager: React.FC<{ productId: number }> = ({ productId }) => {
	const [items, setItems] = useState<ProductCompositionRecord[]>([])
	const [loading, setLoading] = useState(false)
	const [formOpen, setFormOpen] = useState(false)
	const [options, setOptions] = useState<CompositionOption[]>([])
	const [optionsLoading, setOptionsLoading] = useState(false)
	const [optionsSearch, setOptionsSearch] = useState('')
	const [debouncedOptionsSearch, setDebouncedOptionsSearch] = useState('')
	const [selectedComposition, setSelectedComposition] = useState('')
	const [concentration, setConcentration] = useState('')
	const [saving, setSaving] = useState(false)
	const [editingItem, setEditingItem] = useState<ProductCompositionRecord | null>(null)

	const loadItems = async () => {
		setLoading(true)
		try {
			const data = await compositionsApi.getProductCompositions(productId)
			if (Array.isArray(data)) {
				setItems(data)
			} else {
				setItems([])
			}
		} catch (error) {
			console.error(error)
			showError('Error', 'No se pudieron cargar los principios activos asociados')
		} finally {
			setLoading(false)
		}
	}

	const loadOptions = async (searchTerm = '') => {
		setOptionsLoading(true)
		try {
			const response = await compositionsApi.list({ page: 1, limit: 200, search: searchTerm || undefined })
			const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
			const mapped: CompositionOption[] = data
				.map((item: any) => ({
					id: Number(item.id ?? item.id_composition ?? item.idComposition ?? 0),
					name: String(item.name ?? ''),
					productsCount: Number(item.productsCount ?? 0),
				}))
				.filter((option: CompositionOption) => option.id > 0 && option.name.length > 0)
			setOptions(mapped)
		} catch (error) {
			console.error(error)
		} finally {
			setOptionsLoading(false)
		}
	}

	useEffect(() => {
		loadItems()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [productId])

	useEffect(() => {
		const timer = window.setTimeout(() => setDebouncedOptionsSearch(optionsSearch.trim()), 350)
		return () => window.clearTimeout(timer)
	}, [optionsSearch])

	useEffect(() => {
		loadOptions(debouncedOptionsSearch)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [debouncedOptionsSearch])

	const openCreate = () => {
		setEditingItem(null)
		setSelectedComposition('')
		setConcentration('')
		setFormOpen(true)
	}

	const openEdit = (record: ProductCompositionRecord) => {
		setEditingItem(record)
		setSelectedComposition(String(record.id_composition))
		setConcentration(record.concentration)
		setFormOpen(true)
	}

	const handleSubmit = async () => {
		const value = concentration.trim()
		if (!value) {
			showError('Campo requerido', 'La concentración es obligatoria')
			return
		}

		if (!editingItem && !selectedComposition) {
			showError('Campo requerido', 'Selecciona un principio activo')
			return
		}

		setSaving(true)
		try {
			if (editingItem) {
				await compositionsApi.updateProductComposition(productId, editingItem.id_composition, { concentration: value })
				showSuccess('Concentración actualizada')
			} else {
				await compositionsApi.assignProductCompositions(productId, {
					items: [{ idComposition: Number(selectedComposition), concentration: value }],
				})
				showSuccess('Principio activo asociado')
			}
			setFormOpen(false)
			loadItems()
		} catch (error: any) {
			const message = error?.response?.data?.message || error?.message || 'Error guardando la asociación'
			showError('Error', message)
		} finally {
			setSaving(false)
		}
	}

	const handleRemove = async (record: ProductCompositionRecord) => {
		const result = await confirmDelete('¿Eliminar este principio activo del producto?')
		if (!result.isConfirmed) return

		try {
			await compositionsApi.removeProductComposition(productId, record.id_composition)
			showSuccess('Principio activo eliminado del producto')
			loadItems()
		} catch (error: any) {
			const message = error?.response?.data?.message || error?.message || 'No se pudo eliminar la asociación'
			showError('Error', message)
		}
	}

	const assignedIds = new Set(items.map(item => item.id_composition))
	const filteredOptions = editingItem
		? options
		: options.filter(option => !assignedIds.has(option.id))

	return (
		<div className="space-y-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h3 className="text-base font-semibold flex items-center gap-2">
						<FlaskConical className="w-4 h-4 text-primary" />
						Composición del producto
					</h3>
					<p className="text-xs text-muted-foreground">Agrega, edita o elimina los principios activos asociados.</p>
				</div>
				<Button size="sm" className="gap-2" onClick={openCreate}>
					<Plus className="w-4 h-4" />
					Asociar
				</Button>
			</div>

			<div className="border rounded-md">
				<Table>
					<TableHeader>
						<TableRow className="bg-background">
							<TableHead>Principio activo</TableHead>
							<TableHead>Concentración</TableHead>
							<TableHead className="text-right">Acciones</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{loading ? (
							<TableRow>
								<TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
									<div className="flex items-center justify-center gap-2">
										<Loader2 className="w-4 h-4 animate-spin" />
										<span>Cargando asociaciones...</span>
									</div>
								</TableCell>
							</TableRow>
						) : items.length === 0 ? (
							<TableRow>
								<TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
									No hay principios activos asociados
								</TableCell>
							</TableRow>
						) : (
							items.map(item => (
								<TableRow key={item.id_composition}>
									<TableCell className="font-medium">
										{item.composition?.name ?? 'Sin nombre'}
									</TableCell>
									<TableCell>{item.concentration}</TableCell>
									<TableCell className="text-right">
										<div className="flex items-center justify-end gap-2">
											<Button size="sm" variant="outline" onClick={() => openEdit(item)} className="gap-1">
												<Edit2 className="w-4 h-4" />
												Editar
											</Button>
											<Button size="sm" variant="destructive" onClick={() => handleRemove(item)} className="gap-1">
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

			<Dialog open={formOpen} onOpenChange={setFormOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>{editingItem ? 'Actualizar concentración' : 'Asociar principio activo'}</DialogTitle>
						<DialogDescription>
							{editingItem
								? 'Modifica la concentración del principio activo seleccionado.'
								: 'Selecciona un principio activo y define su concentración para el producto.'}
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-4 py-2">
						{!editingItem && (
							<div className="space-y-2">
								<label className="text-sm font-medium">Principio activo *</label>
								<Input
									placeholder="Buscar"
									value={optionsSearch}
									onChange={event => setOptionsSearch(event.target.value)}
								/>
								<Select
									value={selectedComposition}
									onValueChange={setSelectedComposition}
									disabled={optionsLoading || filteredOptions.length === 0}
								>
									<SelectTrigger>
										<SelectValue placeholder={optionsLoading ? 'Cargando...' : 'Selecciona un principio activo'} />
									</SelectTrigger>
									<SelectContent>
										{optionsLoading ? (
											<div className="px-3 py-2 text-sm text-muted-foreground flex items-center gap-2">
												<Loader2 className="w-4 h-4 animate-spin" />
												<span>Cargando...</span>
											</div>
										) : filteredOptions.length === 0 ? (
											<div className="px-3 py-2 text-sm text-muted-foreground">No hay opciones disponibles</div>
										) : (
											filteredOptions.map(option => (
												<SelectItem key={option.id} value={String(option.id)}>
													{option.name}
												</SelectItem>
											))
										)}
									</SelectContent>
								</Select>
							</div>
						)}
						<div className="space-y-2">
							<label className="text-sm font-medium">Concentración *</label>
							<Input
								value={concentration}
								onChange={event => setConcentration(event.target.value)}
								placeholder="Ej: 500 mg"
							/>
						</div>
					</div>
					<DialogFooter className="gap-2">
						<Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
							Cancelar
						</Button>
						<Button onClick={handleSubmit} disabled={saving} className="gap-2">
							{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
							Guardar
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	)
}

const ProductForm: React.FC<ProductFormProps> = ({ initial, onCancel, onSave }) => {
	const productId = initial?.id_product ?? initial?.id
	const isEditing = Boolean(productId)
	const [name, setName] = useState(initial?.name ?? '')
	const [price, setPrice] = useState(initial?.price ?? '')
	const [stock, setStock] = useState(initial?.stock ?? '')
	const [typeId, setTypeId] = useState(String(initial?.id_type ?? initial?.idType ?? ''))
	const [brandId, setBrandId] = useState(String(initial?.id_brand ?? initial?.idBrand ?? initial?.brand?.id_brand ?? ''))
	const initialLaboratoryId = initial?.id_laboratory ?? initial?.idLaboratory ?? initial?.laboratory?.id
	const initialSubtypeId = initial?.id_subtype ?? initial?.idSubtype ?? initial?.subtype?.id
	const [laboratoryId, setLaboratoryId] = useState(initialLaboratoryId ? String(initialLaboratoryId) : '')
	const [subtypeId, setSubtypeId] = useState(initialSubtypeId ? String(initialSubtypeId) : '')
	const [types, setTypes] = useState<any[]>([])
	const [typesLoading, setTypesLoading] = useState(false)
	const [brands, setBrands] = useState<any[]>([])
	const [brandsLoading, setBrandsLoading] = useState(false)
	const [laboratories, setLaboratories] = useState<any[]>([])
	const [laboratoriesLoading, setLaboratoriesLoading] = useState(false)
	const [subtypes, setSubtypes] = useState<any[]>([])
	const [subtypesLoading, setSubtypesLoading] = useState(false)
	const [formLoading, setFormLoading] = useState(false)
	const [unitsPerPackage, setUnitsPerPackage] = useState(
		initial?.units_per_package ?? initial?.unitsPerPackage ?? ''
	)
	const [compositionOptions, setCompositionOptions] = useState<CompositionOption[]>([])
	const [compositionOptionsLoading, setCompositionOptionsLoading] = useState(false)
	const [compositionSearch, setCompositionSearch] = useState('')
	const [selectedCompositions, setSelectedCompositions] = useState<SelectedComposition[]>([])
	const searchTerm = compositionSearch.trim().toLowerCase()
	const filteredCompositionOptions = compositionOptions.filter(option =>
		searchTerm ? option.name.toLowerCase().includes(searchTerm) : true
	)
	const selectedIds = new Set(selectedCompositions.map(item => item.id))
	const selectedMap = new Map(selectedCompositions.map(item => [item.id, item]))

	const selectedType = types.find((t: any) => String(t.id_type ?? t.id) === String(typeId))
	const selectedSubtype = subtypes.find((s: any) => String(s.id_subtype ?? s.id) === String(subtypeId))
	const isPillMedicine =
		(selectedType?.name ?? '').toString().toLowerCase() === 'medicamento' &&
		(selectedSubtype?.name ?? '').toString().toLowerCase() === 'pastilla'

	useEffect(() => {
		setTypesLoading(true)
		productTypesApi.list()
			.then(d => {
				if (Array.isArray(d)) setTypes(d)
				else if (d?.data && Array.isArray(d.data)) setTypes(d.data)
				else setTypes([])
			})
			.catch(err => {
				showError('Error', 'No se pudieron cargar los tipos de producto')
				console.error(err)
			})
			.finally(() => setTypesLoading(false))

		setBrandsLoading(true)
		brandsApi.list()
			.then(d => {
				if (Array.isArray(d)) setBrands(d)
				else if (d?.data && Array.isArray(d.data)) setBrands(d.data)
				else setBrands([])
			})
			.catch(err => {
				showError('Error', 'No se pudieron cargar las marcas')
				console.error(err)
			})
			.finally(() => setBrandsLoading(false))

		setLaboratoriesLoading(true)
		laboratoriesApi.list()
			.then(d => {
				if (Array.isArray(d)) setLaboratories(d)
				else if (d?.data && Array.isArray(d.data)) setLaboratories(d.data)
				else setLaboratories([])
			})
			.catch(err => {
				showError('Error', 'No se pudieron cargar los laboratorios')
				console.error(err)
			})
			.finally(() => setLaboratoriesLoading(false))
	}, [])

	useEffect(() => {
		if (isEditing) {
			setSelectedCompositions([])
			setCompositionSearch('')
			return
		}
		let active = true
		setSelectedCompositions([])
		setCompositionSearch('')
		setCompositionOptions([])
		setCompositionOptionsLoading(true)
		compositionsApi.list({ page: 1, limit: 200 })
			.then(response => {
				if (!active) return
				const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
				const mapped: CompositionOption[] = data
					.map((item: any) => ({
						id: Number(item.id ?? item.id_composition ?? item.idComposition ?? 0),
						name: String(item.name ?? ''),
					}))
					.filter((option: CompositionOption) => option.id > 0 && option.name.length > 0)
				setCompositionOptions(mapped)
			})
			.catch(error => {
				if (!active) return
				console.error(error)
			})
			.finally(() => {
				if (active) setCompositionOptionsLoading(false)
			})
		return () => {
			active = false
		}
	}, [isEditing])

	useEffect(() => {
		const parsedTypeId = Number(typeId)
		if (!parsedTypeId || !Number.isFinite(parsedTypeId)) {
			setSubtypes([])
			setSubtypeId('')
			return
		}

		let active = true
		setSubtypesLoading(true)
		productTypesApi.listSubtypes(parsedTypeId)
			.then(response => {
				if (!active) return
				const data = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
				setSubtypes(data)
				if (data.length === 0) {
					setSubtypeId('')
					return
				}
				const exists = data.some((item: any) => String(item.id_subtype ?? item.id) === subtypeId)
				if (!exists) {
					setSubtypeId('')
				}
			})
			.catch(error => {
				if (!active) return
				console.error(error)
				setSubtypes([])
				setSubtypeId('')
			})
			.finally(() => {
				if (active) setSubtypesLoading(false)
			})

		return () => {
			active = false
		}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [typeId])

	const toggleCompositionSelection = (option: CompositionOption) => {
		setSelectedCompositions(prev => {
			const exists = prev.find(item => item.id === option.id)
			if (exists) {
				return prev.filter(item => item.id !== option.id)
			}
			return [...prev, { id: option.id, name: option.name, concentration: '' }]
		})
	}

	const handleConcentrationChange = (id: number, value: string) => {
		const sanitized = value.slice(0, 50)
		setSelectedCompositions(prev =>
			prev.map(item => (item.id === id ? { ...item, concentration: sanitized } : item))
		)
	}

	const submit = async (e: React.FormEvent) => {
		e.preventDefault()

		if (!name.trim()) {
			showError('Campo requerido', 'Por favor ingresa el nombre del producto')
			return
		}

		const numPrice = Number(price || 0)
		if (isNaN(numPrice) || numPrice < 0) {
			showError('Precio inválido', 'El precio debe ser un número positivo')
			return
		}

		const numStock = Number(stock || 0)
		if (isNaN(numStock) || numStock < 0) {
			showError('Stock inválido', 'El stock debe ser un número no negativo')
			return
		}

		if (!typeId) {
			showError('Campo requerido', 'Por favor selecciona un tipo de producto')
			return
		}

		if (!brandId) {
			showError('Campo requerido', 'Por favor selecciona una marca')
			return
		}

		if (!laboratoryId) {
			showError('Campo requerido', 'Por favor selecciona un laboratorio')
			return
		}

		if (subtypes.length > 0 && !subtypeId) {
			showError('Campo requerido', 'Selecciona un subtipo para el producto')
			return
		}

		let normalizedUnitsPerPackage: number | undefined
		if (isPillMedicine) {
			const parsed = Number(unitsPerPackage || 0)
			if (!Number.isInteger(parsed) || parsed < 1) {
				showError('Valor inválido', 'Las unidades por paquete deben ser un entero mayor o igual a 1')
				return
			}
			normalizedUnitsPerPackage = parsed
		}

		const payload: any = {
			name: name.trim(),
			price: numPrice,
			stock: numStock,
			idType: Number(typeId),
			idBrand: Number(brandId),
			idLaboratory: Number(laboratoryId)
		}

		payload.idSubtype = subtypes.length > 0 ? Number(subtypeId) : null

		// Solo enviar unitsPerPackage cuando aplique (Medicamento + Pastilla)
		if (isPillMedicine && normalizedUnitsPerPackage !== undefined) {
			payload.unitsPerPackage = normalizedUnitsPerPackage
		}

		if (!isEditing && selectedCompositions.length > 0) {
			payload.compositions = selectedCompositions.map(item => ({
				idComposition: item.id,
				concentration: item.concentration.trim(),
			}))
		}

		setFormLoading(true)
		try {
			await onSave(payload)
		} finally {
			setFormLoading(false)
		}
	}

	return (
		<form onSubmit={submit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="name">Nombre del producto *</Label>
				<Input id="name" placeholder="Ej: Amoxicilina 500mg" value={name} onChange={e => setName(e.target.value)} disabled={formLoading} />
			</div>

			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label htmlFor="price">Precio (Bs) *</Label>
					<Input id="price" type="number" step="0.01" placeholder="0.00" value={price} onChange={e => setPrice(e.target.value)} disabled={formLoading} />
				</div>
				<div className="space-y-2">
					<Label htmlFor="stock">Stock (unidades) *</Label>
					<Input id="stock" type="number" step="1" placeholder="0" value={stock} onChange={e => setStock(e.target.value)} disabled={formLoading} />
				</div>
			</div>

			{isPillMedicine && (
				<div className="space-y-2">
					<Label htmlFor="unitsPerPackage">Unidades por paquete *</Label>
					<Input
						id="unitsPerPackage"
						type="number"
						min={1}
						step={1}
						placeholder="1"
						value={unitsPerPackage}
						onChange={e => setUnitsPerPackage(e.target.value)}
						disabled={formLoading}
					/>
					<p className="text-xs text-muted-foreground">
						Solo aplica para medicamentos de tipo Pastilla. Si no se muestra este campo, el sistema asumirá 1 unidad por paquete.
					</p>
				</div>
			)}

			<div className="space-y-2">
				<Label htmlFor="type">Tipo de Producto *</Label>
				{typesLoading ? (
					<div className="flex items-center gap-2 px-3 py-2 border rounded-md bg-foreground/5">
						<Loader2 className="w-4 h-4 animate-spin" />
						<span className="text-sm">Cargando tipos...</span>
					</div>
				) : (
					<Select value={typeId} onValueChange={value => { setTypeId(value); setSubtypeId(''); }} disabled={formLoading}>
						<SelectTrigger id="type">
							<SelectValue placeholder="Selecciona un tipo" />
						</SelectTrigger>
						<SelectContent>
							{types.length === 0 ? (
								<div className="p-2 text-sm text-foreground/60">No hay tipos disponibles</div>
							) : (
								types.map((t: any) => {
									const typeIdVal = t.id_type ?? t.id
									return (
										<SelectItem key={typeIdVal} value={String(typeIdVal)}>
											{t.name}
										</SelectItem>
									)
								})
							)}
						</SelectContent>
					</Select>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="subtype">Subtipo {subtypes.length > 0 ? '*' : ''}</Label>
				{subtypesLoading ? (
					<div className="flex items-center gap-2 px-3 py-2 border rounded-md bg-foreground/5">
						<Loader2 className="w-4 h-4 animate-spin" />
						<span className="text-sm">Cargando subtipos...</span>
					</div>
				) : subtypes.length === 0 ? (
					<div className="px-3 py-2 text-sm text-muted-foreground border rounded-md bg-foreground/5">
						Este tipo no maneja subtipos.
					</div>
				) : (
					<Select value={subtypeId} onValueChange={setSubtypeId} disabled={formLoading}>
						<SelectTrigger id="subtype">
							<SelectValue placeholder="Selecciona un subtipo" />
						</SelectTrigger>
						<SelectContent>
							{subtypes.map((sub: any) => {
								const subtypeValue = sub.id_subtype ?? sub.id
								return (
									<SelectItem key={subtypeValue} value={String(subtypeValue)}>
										{sub.name}
									</SelectItem>
								)
							})}
						</SelectContent>
					</Select>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="brand">Marca *</Label>
				{brandsLoading ? (
					<div className="flex items-center gap-2 px-3 py-2 border rounded-md bg-foreground/5">
						<Loader2 className="w-4 h-4 animate-spin" />
						<span className="text-sm">Cargando marcas...</span>
					</div>
				) : (
					<Select value={brandId} onValueChange={setBrandId} disabled={formLoading || brands.length === 0}>
						<SelectTrigger id="brand">
							<SelectValue placeholder="Selecciona una marca" />
						</SelectTrigger>
						<SelectContent>
							{brands.length === 0 ? (
								<div className="p-2 text-sm text-foreground/60">No hay marcas disponibles</div>
							) : (
								brands.map((brand: any) => {
									const brandValue = brand.id_brand ?? brand.id
									return (
										<SelectItem key={brandValue} value={String(brandValue)}>
											{brand.name}
										</SelectItem>
									)
								})
							)}
						</SelectContent>
					</Select>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="laboratory">Laboratorio *</Label>
				{laboratoriesLoading ? (
					<div className="flex items-center gap-2 px-3 py-2 border rounded-md bg-foreground/5">
						<Loader2 className="w-4 h-4 animate-spin" />
						<span className="text-sm">Cargando laboratorios...</span>
					</div>
				) : laboratories.length === 0 ? (
					<div className="px-3 py-2 text-sm text-muted-foreground border rounded-md bg-foreground/5">
						No hay laboratorios disponibles. Registra uno antes de crear el producto.
					</div>
				) : (
					<Select value={laboratoryId} onValueChange={setLaboratoryId} disabled={formLoading}>
						<SelectTrigger id="laboratory">
							<SelectValue placeholder="Selecciona un laboratorio" />
						</SelectTrigger>
						<SelectContent>
							{laboratories.map((lab: any) => {
								const labValue = lab.id_laboratory ?? lab.id
								return (
									<SelectItem key={labValue} value={String(labValue)}>
										{lab.name}
									</SelectItem>
								)
							})}
						</SelectContent>
					</Select>
				)}
			</div>

			{!isEditing ? (
				<div className="space-y-3">
					<div className="space-y-1">
						<Label>Principios activos</Label>
						<p className="text-xs text-muted-foreground">Selecciona uno o varios principios activos y define su concentración (opcional).</p>
					</div>
					<Input
						placeholder="Buscar principios activos"
						value={compositionSearch}
						onChange={event => setCompositionSearch(event.target.value)}
						disabled={compositionOptionsLoading || formLoading}
					/>
					<div className="max-h-56 overflow-y-auto rounded-md border divide-y">
						{compositionOptionsLoading ? (
							<div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
								<Loader2 className="h-4 w-4 animate-spin" />
								<span>Cargando principios activos...</span>
							</div>
						) : filteredCompositionOptions.length === 0 ? (
							<div className="py-6 text-center text-sm text-muted-foreground">No hay principios activos disponibles</div>
						) : (
							filteredCompositionOptions.map(option => {
								const selected = selectedIds.has(option.id)
								const current = selectedMap.get(option.id)
								return (
									<div key={option.id} className="bg-background px-4 py-3">
										<label className="flex items-center gap-3 select-none">
											<input
												type="checkbox"
												className="h-4 w-4"
												checked={selected}
												onChange={() => toggleCompositionSelection(option)}
												disabled={formLoading}
											/>
											<span className="text-sm font-medium leading-none">{option.name}</span>
										</label>
										{selected ? (
											<div className="pt-2 pl-7">
												<Input
													value={current?.concentration ?? ''}
													onChange={event => handleConcentrationChange(option.id, event.target.value)}
													placeholder="Concentración (opcional)"
													disabled={formLoading}
												/>
											</div>
										) : null}
									</div>
								)
							})
						)}
					</div>
					{selectedCompositions.length > 0 ? (
						<div className="flex flex-wrap gap-2 text-xs">
							{selectedCompositions.map(item => (
								<Badge key={item.id} variant="outline">
									{item.name}
									{item.concentration ? ` • ${item.concentration}` : ''}
								</Badge>
							))}
						</div>
					) : null}
				</div>
			) : null}

			{productId ? (
				<div className="pt-2">
					<ProductCompositionsManager productId={Number(productId)} />
				</div>
			) : null}

			<DialogFooter className="pt-4">
				<Button type="button" variant="outline" onClick={onCancel} disabled={formLoading}>
					Cancelar
				</Button>
				<Button type="submit" disabled={formLoading} className="gap-2">
					{formLoading ? (
						<>
							<Loader2 className="w-4 h-4 animate-spin" />
							Guardando...
						</>
					) : (
						'Guardar'
					)}
				</Button>
			</DialogFooter>
		</form>
	)
}

export default ProductList

