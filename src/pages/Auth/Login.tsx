import React, { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../../context/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Button } from '../../components/ui/button'
import { showError, showLoading, closeLoading } from '../../lib/sweet-alert'
import { LogIn, Eye, EyeOff } from 'lucide-react'
import { AuroraBackground } from '../../components/ui/aurora-background'

const parseAuthErrorMessage = (error: any): string => {
  const raw = error?.response?.data?.message ?? error?.response?.data?.error ?? error?.message

  if (Array.isArray(raw)) {
    return raw.filter(Boolean).map(String).join('. ')
  }

  if (raw && typeof raw === 'object') {
    try {
      return JSON.stringify(raw)
    } catch {
      return 'Error al iniciar sesion'
    }
  }

  return typeof raw === 'string' && raw.trim().length > 0 ? raw : 'Error al iniciar sesion'
}

const Login: React.FC = () => {
  // Solo en desarrollo (npm run dev): precarga la cuenta de .env.local (ignorado por git) para entrar rápido.
  // En un build de producción import.meta.env.DEV es false y el formulario sale vacío.
  const [username, setUsername] = useState(import.meta.env.DEV ? (import.meta.env.VITE_DEV_USERNAME ?? '') : '')
  const [password, setPassword] = useState(import.meta.env.DEV ? (import.meta.env.VITE_DEV_PASSWORD ?? '') : '')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useContext(AuthContext)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!username.trim() || !password.trim()) {
      showError('Validación', 'Por favor completa todos los campos')
      return
    }

    setLoading(true)
    showLoading()

    try {
      await login(username, password)
      closeLoading()
      navigate('/')
    } catch (error: any) {
      closeLoading()
      setLoading(false)
      showError('Error de autenticacion', parseAuthErrorMessage(error))
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-tertiary">
      <AuroraBackground className="opacity-90" />
      <div className="relative z-10 w-full max-w-md">
        <Card className="border-0 shadow-xl">
          <CardHeader className="space-y-2 bg-gradient-to-r from-primary to-primary/90 text-white rounded-t-lg">
            <div className="flex items-center justify-center mb-2">
              <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                <LogIn className="w-6 h-6 text-white" />
              </div>
            </div>
            <CardTitle className="text-center text-2xl">Bioclinics</CardTitle>
            <CardDescription className="text-center text-white/80">Farmacia — Sistema de Gestión</CardDescription>
          </CardHeader>

          <CardContent className="pt-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Usuario */}
              <div className="space-y-2">
                <Label htmlFor="username" className="text-foreground font-medium">
                  Usuario
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Ingresa tu usuario"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  className="h-10 border-border focus:ring-primary"
                />
              </div>

              {/* Contraseña */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-foreground font-medium">
                  Contraseña
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="h-10 border-border focus:ring-primary pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    tabIndex={-1}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-foreground/50 hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Botón Iniciar Sesión */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg transition-all"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Iniciando sesión...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <LogIn className="w-4 h-4" />
                    Iniciar sesión
                  </span>
                )}
              </Button>

            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-foreground/50 mt-8 font-light">
          © 2024 Bioclinics Farmacia. Todos los derechos reservados.
        </p>
      </div>
    </div>
  )
}

export default Login
