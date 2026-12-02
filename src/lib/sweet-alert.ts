import Swal from 'sweetalert2'

/**
 * Mostrar confirmación antes de eliminar
 */
export const confirmDelete = (title: string = '¿Eliminar?') => {
  return Swal.fire({
    title,
    text: 'Esta acción no se puede deshacer',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
    backdrop: true,
  })
}

/**
 * Extrae el mensaje de error real de una respuesta de API (axios).
 * El backend (NestJS/class-validator) pone el detalle en `response.data.message`
 * (que puede ser un string o un array de strings), NO en `error.message`
 * (que es el genérico "Request failed with status code 4xx").
 */
export const getApiErrorMessage = (
  error: unknown,
  fallback = 'Ocurrió un error inesperado',
): string => {
  const err = error as {
    response?: { data?: { message?: unknown; error?: unknown } }
    message?: string
  }
  const raw = err?.response?.data?.message ?? err?.response?.data?.error ?? err?.message

  if (Array.isArray(raw)) {
    const joined = raw.filter(Boolean).map(String).join('. ')
    return joined || fallback
  }
  if (raw && typeof raw === 'object') {
    try {
      return JSON.stringify(raw)
    } catch {
      return fallback
    }
  }
  return typeof raw === 'string' && raw.trim().length > 0 ? raw : fallback
}

/**
 * Muestra un error de API extrayendo el mensaje real del backend.
 */
export const showApiError = (title: string, error: unknown, fallback?: string) => {
  return showError(title, getApiErrorMessage(error, fallback))
}

/**
 * Mostrar error
 */
export const showError = (title: string, message?: string) => {
  return Swal.fire({
    title,
    text: message,
    icon: 'error',
    confirmButtonColor: '#2e4999',
    backdrop: true,
    showClass: {
      popup: 'animate__animated animate__shakeX'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut'
    }
  })
}

/**
 * Mostrar éxito
 */
export const showSuccess = (title: string, message?: string) => {
  return Swal.fire({
    title,
    text: message,
    icon: 'success',
    confirmButtonColor: '#2e4999',
    backdrop: true,
    timer: 1400,
    showConfirmButton: false,
    position: 'center',
    showClass: {
      popup: 'animate__animated animate__zoomIn'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut'
    }
  })
}

/**
 * Mostrar información
 */
export const showInfo = (title: string, message?: string) => {
  return Swal.fire({
    title,
    text: message,
    icon: 'info',
    confirmButtonColor: '#2e4999',
    backdrop: true,
    showClass: {
      popup: 'animate__animated animate__fadeInDown'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut'
    }
  })
}

/**
 * Mostrar cargando
 */
export const showLoading = (title: string = 'Cargando...') => {
  Swal.fire({
    title,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    backdrop: true,
    didOpen: () => {
      Swal.showLoading()
    },
    showClass: {
      popup: 'animate__animated animate__fadeIn'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut'
    }
  })
}

/**
 * Cerrar el modal de carga.
 *
 * `hideLoading()` antes de cerrar es necesario: SweetAlert2 reutiliza el mismo
 * elemento de diálogo, así que si se abre otro inmediatamente después (por
 * ejemplo el de error) el indicador de carga seguía dibujado dentro de él.
 */
export const closeLoading = () => {
  Swal.hideLoading()
  Swal.close()
}

/**
 * Toast notification (esquina)
 */
export const showToast = (icon: 'success' | 'error' | 'warning' | 'info' = 'success', title: string) => {
  const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.addEventListener('mouseenter', Swal.stopTimer)
      toast.addEventListener('mouseleave', Swal.resumeTimer)
    },
    showClass: {
      popup: 'animate__animated animate__fadeInRight'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOutRight'
    }
  })

  Toast.fire({
    icon,
    title,
  })
}
