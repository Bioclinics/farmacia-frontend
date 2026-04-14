import React from 'react'
import { Button } from './ui/button'

type Props = {
  children: React.ReactNode
}

type State = {
  hasError: boolean
  message: string
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      message: '',
    }
  }

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Error inesperado en la interfaz',
    }
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] UI crash capturado', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-background">
        <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-sm text-center space-y-4">
          <h1 className="text-xl font-semibold text-foreground">Se produjo un error en la interfaz</h1>
          <p className="text-sm text-muted-foreground break-words">{this.state.message}</p>
          <Button onClick={this.handleReload} className="w-full">Recargar aplicacion</Button>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
