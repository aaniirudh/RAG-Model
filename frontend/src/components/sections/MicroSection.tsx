import { useState, useRef, type MouseEvent } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { Heart, Star, Bookmark, Check, Loader2 } from 'lucide-react'

const SNIPPET = `// Heart with particle burst
const [liked, setLiked] = useState(false)
const particles = Array.from({ length: 8 }, (_, i) => ({
  angle: (i / 8) * 360,
  color: ['#f43f5e','#fb7185','#fda4af'][i % 3],
}))

// 3D magnetic tilt card
const x = useMotionValue(0)
const y = useMotionValue(0)
const rotateX = useTransform(y, [-50,50], [10,-10])
const rotateY = useTransform(x, [-50,50], [-10,10])`

type LoadState = 'idle' | 'loading' | 'success'

function RippleButton() {
  const [ripples, setRipples] = useState<{ x: number; y: number; id: number }[]>([])
  const btnRef = useRef<HTMLButtonElement>(null)
  const counter = useRef(0)

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = btnRef.current!.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const id = counter.current++
    setRipples(r => [...r, { x, y, id }])
    setTimeout(() => setRipples(r => r.filter(rp => rp.id !== id)), 700)
  }

  return (
    <button
      ref={btnRef}
      onClick={handleClick}
      className="relative px-6 py-3 rounded-xl font-semibold text-white overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
    >
      Click for ripple
      {ripples.map(rp => (
        <motion.span
          key={rp.id}
          className="absolute block rounded-full pointer-events-none"
          style={{ left: rp.x, top: rp.y, x: '-50%', y: '-50%' }}
          initial={{ width: 0, height: 0, opacity: 0.4, backgroundColor: 'rgba(255,255,255,0.5)' }}
          animate={{ width: 200, height: 200, opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      ))}
    </button>
  )
}

function MagneticCard({ children, gradient }: { children: React.ReactNode; gradient: string }) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotateX = useTransform(y, [-50, 50], [10, -10])
  const rotateY = useTransform(x, [-50, 50], [-10, 10])

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    x.set(e.clientX - rect.left - rect.width / 2)
    y.set(e.clientY - rect.top - rect.height / 2)
  }

  return (
    <motion.div
      style={{ rotateX, rotateY, perspective: 600, background: `linear-gradient(135deg, ${gradient})`, minWidth: 140, minHeight: 100 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => { x.set(0); y.set(0) }}
      whileHover={{ scale: 1.05 }}
      className="rounded-2xl p-4 cursor-pointer"
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
    >
      {children}
    </motion.div>
  )
}

export default function MicroSection() {
  const [liked, setLiked] = useState(false)
  const [starred, setStarred] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [heartParticles, setHeartParticles] = useState(false)

  const handleLike = () => {
    setLiked(l => !l)
    if (!liked) { setHeartParticles(true); setTimeout(() => setHeartParticles(false), 800) }
  }

  const handleLoad = () => {
    if (loadState !== 'idle') return
    setLoadState('loading')
    setTimeout(() => { setLoadState('success'); setTimeout(() => setLoadState('idle'), 1500) }, 1800)
  }

  const particleAngles = Array.from({ length: 8 }, (_, i) => (i / 8) * 360)

  return (
    <SectionWrapper
      id="micro"
      title="Microinteractions"
      subtitle="Heart bursts, star spins, bookmark fills, magnetic tilt cards, loading states"
      adoptionRate={88}
      snippet={SNIPPET}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Toggles */}
        <div className="rounded-2xl p-6 space-y-6" style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
          <p className="font-semibold text-sm" style={{ color: 'var(--text-muted)' }}>Toggle Controls</p>

          {/* Heart */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <motion.button
                onClick={handleLike}
                whileTap={{ scale: 0.8 }}
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
                aria-label="Like"
              >
                <motion.span animate={{ scale: liked ? [1, 1.4, 1] : 1 }} transition={{ duration: 0.3 }}>
                  <Heart size={20} fill={liked ? '#f43f5e' : 'none'} color={liked ? '#f43f5e' : 'var(--text-muted)'} />
                </motion.span>
              </motion.button>

              {/* Particle burst */}
              <AnimatePresence>
                {heartParticles && particleAngles.map((angle, i) => (
                  <motion.div
                    key={i}
                    className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full pointer-events-none"
                    style={{ background: ['#f43f5e', '#fb7185', '#fda4af'][i % 3] }}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    animate={{
                      x: Math.cos(angle * Math.PI / 180) * 40,
                      y: Math.sin(angle * Math.PI / 180) * 40,
                      scale: 0, opacity: 0
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                  />
                ))}
              </AnimatePresence>
            </div>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{liked ? 'Liked!' : 'Like this'}</span>
          </div>

          {/* Star */}
          <div className="flex items-center gap-4">
            <motion.button
              onClick={() => setStarred(s => !s)}
              whileTap={{ scale: 0.8 }}
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
              aria-label="Star"
            >
              <motion.span animate={{ rotate: starred ? 360 : 0, scale: starred ? [1, 1.4, 1] : 1 }} transition={{ duration: 0.4 }}>
                <Star size={20} fill={starred ? '#f59e0b' : 'none'} color={starred ? '#f59e0b' : 'var(--text-muted)'} />
              </motion.span>
            </motion.button>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{starred ? 'Starred!' : 'Star this'}</span>
          </div>

          {/* Bookmark */}
          <div className="flex items-center gap-4">
            <motion.button
              onClick={() => setBookmarked(b => !b)}
              whileTap={{ scale: 0.8 }}
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
              aria-label="Bookmark"
            >
              <motion.span
                animate={{ y: bookmarked ? [0, -4, 0] : 0 }}
                transition={{ duration: 0.3 }}
              >
                <Bookmark size={20} fill={bookmarked ? '#6366f1' : 'none'} color={bookmarked ? '#6366f1' : 'var(--text-muted)'} />
              </motion.span>
            </motion.button>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{bookmarked ? 'Saved!' : 'Save for later'}</span>
          </div>

          {/* Loading button */}
          <motion.button
            onClick={handleLoad}
            whileHover={loadState === 'idle' ? { scale: 1.02 } : {}}
            whileTap={loadState === 'idle' ? { scale: 0.97 } : {}}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm"
            style={{
              background: loadState === 'success' ? 'linear-gradient(135deg,#22c55e,#16a34a)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              color: 'white',
              cursor: loadState === 'idle' ? 'pointer' : 'default',
              opacity: loadState === 'loading' ? 0.9 : 1,
            }}
          >
            <AnimatePresence mode="wait">
              {loadState === 'idle' && <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Submit Request</motion.span>}
              {loadState === 'loading' && (
                <motion.span key="loading" className="flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Loader2 size={16} className="animate-spin" /> Processing...
                </motion.span>
              )}
              {loadState === 'success' && (
                <motion.span key="success" className="flex items-center gap-2" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                  <Check size={16} /> Done!
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Magnetic tilt cards + ripple */}
        <div className="space-y-4">
          <p className="font-semibold text-sm" style={{ color: 'var(--text-muted)' }}>Hover to tilt (3D)</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { gradient: '#6366f1, #818cf8', label: 'Indigo' },
              { gradient: '#8b5cf6, #a78bfa', label: 'Violet' },
              { gradient: '#ec4899, #f472b6', label: 'Pink' },
              { gradient: '#f59e0b, #fbbf24', label: 'Amber' },
            ].map(c => (
              <MagneticCard key={c.label} gradient={c.gradient}>
                <p className="font-bold text-white text-sm">{c.label}</p>
                <p className="text-white/60 text-xs mt-1">Tilt me</p>
              </MagneticCard>
            ))}
          </div>
          <div className="pt-2">
            <RippleButton />
          </div>
        </div>
      </div>
    </SectionWrapper>
  )
}
