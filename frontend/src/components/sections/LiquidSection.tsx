import { useState, useRef, type MouseEvent } from 'react'
import { motion } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'

const SNIPPET = `// Glass lens follows cursor with spring
const [pos, setPos] = useState({ x: 50, y: 50 })

<div onMouseMove={e => {
  const rect = e.currentTarget.getBoundingClientRect()
  setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
}}>
  {/* Animated blobs */}
  <div className="blob blob-1" />
  <div className="blob blob-2" />

  {/* Spring-physics lens */}
  <motion.div
    className="lens-overlay"
    animate={{ x: pos.x, y: pos.y }}
    transition={{ type: 'spring', damping: 25, stiffness: 400 }}
  />
</div>`

const BLOBS = [
  { color: '#6366f1', w: 340, h: 340, top: '5%',  left: '5%',  delay: '0s' },
  { color: '#8b5cf6', w: 260, h: 260, top: '40%', left: '55%', delay: '2s' },
  { color: '#ec4899', w: 200, h: 200, top: '60%', left: '15%', delay: '4s' },
  { color: '#06b6d4', w: 180, h: 180, top: '10%', left: '65%', delay: '1s' },
]

export default function LiquidSection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [lensPos, setLensPos] = useState({ x: 300, y: 200 })
  const [inside, setInside] = useState(false)

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current!.getBoundingClientRect()
    setLensPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <SectionWrapper
      id="liquid"
      title="Liquid Lens"
      subtitle="Move your cursor to drag the glass magnifier over animated blobs"
      adoptionRate={62}
      snippet={SNIPPET}
    >
      <div
        ref={containerRef}
        className="liquid-container cursor-none"
        style={{ height: 400, userSelect: 'none' }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setInside(true)}
        onMouseLeave={() => setInside(false)}
      >
        {/* Animated blobs */}
        {BLOBS.map((blob, i) => (
          <div
            key={i}
            className="blob absolute"
            style={{
              width: blob.w,
              height: blob.h,
              top: blob.top,
              left: blob.left,
              background: `radial-gradient(circle, ${blob.color}cc, ${blob.color}44)`,
              borderRadius: '50%',
              filter: 'blur(50px)',
              animationDelay: blob.delay,
              animationDuration: `${7 + i * 2}s`,
            }}
          />
        ))}

        {/* Background pattern */}
        <div className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #0d0d14 0%, #1a1a2e 50%, #0d0d14 100%)',
          }}
        />

        {/* Re-render blobs on top of background */}
        {BLOBS.map((blob, i) => (
          <div
            key={`b${i}`}
            className="blob absolute"
            style={{
              width: blob.w,
              height: blob.h,
              top: blob.top,
              left: blob.left,
              background: `radial-gradient(circle, ${blob.color}99, transparent 70%)`,
              borderRadius: '50%',
              filter: 'blur(40px)',
              animationDelay: blob.delay,
              animationDuration: `${7 + i * 2}s`,
              zIndex: 1,
            }}
          />
        ))}

        {/* Grid dots overlay */}
        <div className="absolute inset-0 z-[2]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.15) 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        {/* Lens */}
        {inside && (
          <motion.div
            className="lens-overlay z-[20]"
            animate={{ x: lensPos.x, y: lensPos.y }}
            transition={{ type: 'spring', damping: 25, stiffness: 400 }}
            style={{
              position: 'absolute',
              width: 180,
              height: 180,
              borderRadius: '50%',
              backdropFilter: 'blur(0px) saturate(250%) brightness(1.3) contrast(1.2)',
              WebkitBackdropFilter: 'blur(0px) saturate(250%) brightness(1.3) contrast(1.2)',
              border: '2px solid rgba(255,255,255,0.4)',
              boxShadow: '0 0 0 1px rgba(255,255,255,0.1), inset 0 0 30px rgba(255,255,255,0.08), 0 20px 60px rgba(0,0,0,0.5)',
              transform: 'translate(-50%,-50%)',
              pointerEvents: 'none',
            }}
          >
            {/* Lens reflection */}
            <div className="absolute top-3 left-4 w-6 h-2 rounded-full"
              style={{ background: 'rgba(255,255,255,0.3)', transform: 'rotate(-20deg)' }} />
            <div className="absolute top-5 left-5 w-3 h-1 rounded-full"
              style={{ background: 'rgba(255,255,255,0.2)', transform: 'rotate(-20deg)' }} />
          </motion.div>
        )}

        {/* Instructions overlay */}
        {!inside && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <div className="px-4 py-2 rounded-full text-sm"
              style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)', color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.2)' }}>
              Move cursor here
            </div>
          </div>
        )}
      </div>
    </SectionWrapper>
  )
}
