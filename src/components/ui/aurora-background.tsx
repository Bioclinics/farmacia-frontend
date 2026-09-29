import { motion } from 'motion/react'
import { cn } from '../../lib/utils'

/**
 * Fondo con gradiente animado (estilo Aceternity Aurora), liviano y sin dependencias extra.
 */
export function AuroraBackground({ className }: { className?: string }) {
  return (
    <motion.div
      aria-hidden
      className={cn('absolute inset-0', className)}
      style={{
        backgroundSize: '220% 220%',
        backgroundImage:
          'linear-gradient(120deg, #1b2a59 0%, #2e4999 30%, #3d61cc 50%, #2e4999 70%, #1b2a59 100%)',
      }}
      animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
      transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
    />
  )
}

export default AuroraBackground
