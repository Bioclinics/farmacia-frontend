import React, { useContext } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { isAdmin, canSell } from '../constants/roles'
import Layout from '../components/layout/Layout'
import ProductList from '../pages/Products/ProductList'
import Login from '../pages/Auth/Login'
import CreateSale from '../pages/Sales/CreateSale'
import SalesReport from '../pages/Sales/SalesReport'
import Entries from '../pages/Inventory/Entries'
import Dashboard from '../pages/Dashboard'
import Exits from '../pages/Inventory/Exits'
import AdminUsers from '../pages/Admin/Users'
import ProductTypes from '../pages/Admin/ProductTypes'
import Laboratories from '../pages/Admin/Laboratories'
import Brands from '../pages/Admin/Brands'
import AuditLogs from '../pages/Admin/AuditLogs'
import Lots from '../pages/Admin/Lots'
import CashClosing from '../pages/Admin/CashClosing'
import Reports from '../pages/Admin/Reports'

const AppRouter: React.FC = () => {
  const { token, ready, user } = useContext(AuthContext)

  if (!ready) return null

  return (
    <BrowserRouter>
      <Routes>
  <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={token ? <Layout /> : <Navigate to="/login" replace />}
        >
          <Route index element={<Dashboard />} />
          <Route path="productos" element={<ProductList />} />
          {canSell(user?.idRole) && (
            <Route path="ventas/crear" element={<CreateSale />} />
          )}
          <Route path="ventas" element={<SalesReport />} />
          {isAdmin(user?.idRole) && (
            <>
              <Route path="usuarios" element={<AdminUsers />} />
              <Route path="tipos-productos" element={<ProductTypes />} />
              <Route path="laboratorios" element={<Laboratories />} />
              <Route path="marcas" element={<Brands />} />
              <Route path="lotes" element={<Lots />} />
              <Route path="cierre-caja" element={<CashClosing />} />
              <Route path="reportes" element={<Reports />} />
              <Route path="auditoria" element={<AuditLogs />} />
            </>
          )}
          <Route path="entradas" element={<Entries />} />
          <Route path="salidas" element={<Exits />} />
        </Route>
        <Route path="*" element={<Navigate to={token ? '/' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter
