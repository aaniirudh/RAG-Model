import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'

interface AdoptionBarProps {
  rate: number
  label?: string
}

export default function AdoptionBar({ rate, label }: AdoptionBarProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })

  return (
    <div ref={ref} className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-muted)' }}>
      <span className="shrink-0 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
        {label ?? 'Adoption'} {rate}%
      </span>
      <div className="flex-1 adoption-bar-track">
        <motion.div
          className="adoption-bar-fill"
          initial={{ scaleX: 0 }}
          animate={inView ? { scaleX: 1 } : { scaleX: 0 }}
          transition={{ duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
          style={{ width: `${rate}%`, transformOrigin: 'left' }}
        />
      </div>
    </div>
  )
}
