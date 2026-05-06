import { useEffect, useState } from 'react'
import { motion, useMotionValue } from 'framer-motion'

export default function CustomCursor() {
  const mx = useMotionValue(-400)
  const my = useMotionValue(-400)

  const [hovering, setHovering] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mx.set(e.clientX)
      my.set(e.clientY)
      if (!visible) setVisible(true)
    }

    const onOver = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest(
        'a, button, [role="button"], label, select, input, textarea'
      )
      setHovering(!!el)
    }

    const onLeave = () => setVisible(false)

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseover', onOver)
    document.documentElement.addEventListener('mouseleave', onLeave)

    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [mx, my, visible])

  return (
    <motion.div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        x: mx,
        y: my,
        translateX: '-50%',
        translateY: '-50%',
        zIndex: 9999,
        pointerEvents: 'none',
        borderRadius: '50%',
        background: hovering
          ? 'radial-gradient(circle, rgba(232,213,196,0.18) 0%, rgba(200,180,160,0.08) 40%, transparent 70%)'
          : 'radial-gradient(circle, rgba(232,213,196,0.10) 0%, rgba(180,160,140,0.04) 40%, transparent 70%)',
        filter: 'blur(2px)',
      }}
      animate={{
        opacity: visible ? 1 : 0,
        width:  hovering ? 120 : 80,
        height: hovering ? 120 : 80,
      }}
      transition={{
        opacity: { duration: 0.3 },
        width:   { type: 'spring', stiffness: 200, damping: 22 },
        height:  { type: 'spring', stiffness: 200, damping: 22 },
      }}
    />
  )
}
