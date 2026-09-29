import { useEffect, useRef } from 'react'
import { useInView, useMotionValue, useSpring } from 'motion/react'

interface NumberTickerProps {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  className?: string
}

/**
 * Contador animado (estilo Magic UI): cuenta desde 0 hasta `value` al entrar en vista.
 */
export function NumberTicker({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const motionValue = useMotionValue(0)
  const spring = useSpring(motionValue, { damping: 30, stiffness: 120 })
  const inView = useInView(ref, { once: true, margin: '0px' })

  useEffect(() => {
    if (inView) motionValue.set(value)
  }, [inView, value, motionValue])

  useEffect(() => {
    return spring.on('change', (latest: number) => {
      if (ref.current) {
        ref.current.textContent =
          prefix +
          Number(latest).toLocaleString('es-BO', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          }) +
          suffix
      }
    })
  }, [spring, decimals, prefix, suffix])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {(0).toLocaleString('es-BO', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  )
}

export default NumberTicker
