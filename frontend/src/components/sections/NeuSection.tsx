import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { Play, Pause, SkipBack, SkipForward, Volume2, Music } from 'lucide-react'

const tracks = [
  { title: 'Midnight Vectors', artist: 'Neural Waves', duration: '3:42' },
  { title: 'Gradient Descent', artist: 'The Optimizers', duration: '4:18' },
  { title: 'Attention Heads', artist: 'Transformer FM', duration: '5:01' },
]

const SNIPPET = `// Neumorphic inset shadow
const neuBtn = {
  background: 'var(--neu-bg)',
  boxShadow: '4px 4px 8px var(--neu-dark), -4px -4px 8px var(--neu-light)',
  borderRadius: '50%',
}

const neuBtnActive = {
  boxShadow: 'inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light)',
}`

export default function NeuSection() {
  const [playing, setPlaying] = useState(false)
  const [track, setTrack] = useState(0)
  const [progress, setProgress] = useState(30)
  const [volume, setVolume] = useState(70)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => {
        setProgress(p => {
          if (p >= 100) { setPlaying(false); return 0 }
          return p + 0.3
        })
      }, 100)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [playing])

  const nextTrack = () => { setTrack(t => (t + 1) % tracks.length); setProgress(0) }
  const prevTrack = () => { setTrack(t => (t - 1 + tracks.length) % tracks.length); setProgress(0) }

  const current = tracks[track]

  return (
    <SectionWrapper
      id="neu"
      title="Neumorphism"
      subtitle="Soft UI music player with inset press effects and spring animations"
      adoptionRate={58}
      snippet={SNIPPET}
    >
      <div className="flex justify-center">
        <motion.div
          className="neu-card p-8 w-full max-w-sm space-y-6"
          initial={{ scale: 0.85, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          {/* Album art */}
          <div className="flex justify-center">
            <motion.div
              className="w-32 h-32 rounded-full flex items-center justify-center relative"
              style={{ background: 'var(--neu-bg)', boxShadow: '8px 8px 16px var(--neu-shadow-dark), -8px -8px 16px var(--neu-shadow-light)' }}
              animate={{ rotate: playing ? 360 : 0 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear', repeatType: 'loop' }}
            >
              <div className="w-24 h-24 rounded-full flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)',
                  boxShadow: 'inset 2px 2px 6px rgba(0,0,0,0.3)',
                }}>
                <Music size={28} className="text-white" />
              </div>
              {/* Center hole */}
              <div className="absolute w-6 h-6 rounded-full"
                style={{ background: 'var(--neu-bg)', boxShadow: 'inset 2px 2px 4px var(--neu-shadow-dark), inset -2px -2px 4px var(--neu-shadow-light)' }} />
            </motion.div>
          </div>

          {/* Track info */}
          <div className="text-center">
            <AnimatePresence mode="wait">
              <motion.div key={track} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
                <p className="font-bold text-lg" style={{ color: 'var(--text)', fontFamily: "'Space Grotesk', sans-serif" }}>{current.title}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{current.artist}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Progress bar */}
          <div className="space-y-1">
            <div className="relative h-2 rounded-full cursor-pointer"
              style={{ background: 'var(--neu-bg)', boxShadow: 'inset 2px 2px 4px var(--neu-shadow-dark), inset -2px -2px 4px var(--neu-shadow-light)' }}
              onClick={e => {
                const rect = e.currentTarget.getBoundingClientRect()
                setProgress(((e.clientX - rect.left) / rect.width) * 100)
              }}
            >
              <motion.div
                className="absolute left-0 top-0 h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #6366f1, #8b5cf6)', width: `${progress}%` }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.1 }}
              />
            </div>
            <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>{Math.floor(progress * 2.2 / 100)}:{String(Math.floor(progress * 1.3) % 60).padStart(2,'0')}</span>
              <span>{current.duration}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            <button className="neu-btn w-10 h-10 flex items-center justify-center" onClick={prevTrack} aria-label="Previous">
              <SkipBack size={16} style={{ color: 'var(--text-muted)' }} />
            </button>

            <motion.button
              className="neu-btn w-16 h-16 flex items-center justify-center"
              onClick={() => setPlaying(p => !p)}
              whileTap={{ scale: 0.95 }}
              aria-label={playing ? 'Pause' : 'Play'}
            >
              <AnimatePresence mode="wait">
                {playing ? (
                  <motion.span key="pause" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                    <Pause size={20} style={{ color: '#6366f1' }} />
                  </motion.span>
                ) : (
                  <motion.span key="play" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                    <Play size={20} style={{ color: '#6366f1' }} className="translate-x-0.5" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <button className="neu-btn w-10 h-10 flex items-center justify-center" onClick={nextTrack} aria-label="Next">
              <SkipForward size={16} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-3">
            <Volume2 size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
            <input
              type="range" min={0} max={100} value={volume}
              onChange={e => setVolume(Number(e.target.value))}
              className="neu-range flex-1"
              aria-label="Volume"
            />
            <span className="text-xs w-8 text-right" style={{ color: 'var(--text-muted)' }}>{volume}%</span>
          </div>
        </motion.div>
      </div>
    </SectionWrapper>
  )
}
