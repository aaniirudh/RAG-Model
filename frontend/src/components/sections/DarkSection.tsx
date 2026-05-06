import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { contrastRatio, wcagLevel } from '../../lib/utils'
import { CheckCircle, XCircle } from 'lucide-react'

const SNIPPET = `// Live WCAG contrast checker
function contrastRatio(hex1: string, hex2: string): number {
  const L1 = relativeLuminance(hex1)
  const L2 = relativeLuminance(hex2)
  return (Math.max(L1,L2) + 0.05) / (Math.min(L1,L2) + 0.05)
}

const ratio = contrastRatio(fg, bg)
const pass = { aa: ratio >= 4.5, aaa: ratio >= 7 }`

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value)
  useEffect(() => {
    const start = display
    const end = value
    const duration = 600
    const startTime = performance.now()
    const step = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1)
      const eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
      setDisplay(start + (end - start) * eased)
      if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [value]) // eslint-disable-line

  return <>{display.toFixed(2)}</>
}

const presets = [
  { label: 'Light mode', fg: '#1a1a2e', bg: '#f8f8fc' },
  { label: 'Dark mode',  fg: '#e8e8f8', bg: '#0d0d14' },
  { label: 'Warning',    fg: '#1a1a2e', bg: '#fbbf24' },
  { label: 'Fail',       fg: '#9ca3af', bg: '#e5e7eb' },
]

export default function DarkSection() {
  const [fg, setFg] = useState('#e8e8f8')
  const [bg, setBg] = useState('#0d0d14')

  const ratio = contrastRatio(fg, bg)
  const { aa, aaa, label } = wcagLevel(ratio)

  return (
    <SectionWrapper
      id="dark"
      title="Dark Mode & Contrast"
      subtitle="Live WCAG contrast checker with animated ratio counter"
      adoptionRate={91}
      snippet={SNIPPET}
    >
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap gap-6 items-center justify-center">
          <label className="flex flex-col items-center gap-2 cursor-pointer">
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Foreground</span>
            <div className="relative">
              <div className="w-12 h-12 rounded-xl border-2" style={{ background: fg, borderColor: 'var(--border)' }} />
              <input type="color" value={fg} onChange={e => setFg(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
            </div>
            <code className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{fg}</code>
          </label>

          {/* Ratio display */}
          <motion.div
            key={Math.round(ratio * 10)}
            className="flex flex-col items-center gap-2"
          >
            <div
              className="text-5xl font-black font-display"
              style={{ color: aa ? '#22c55e' : '#ef4444', fontFamily: "'Space Grotesk', sans-serif" }}
            >
              <AnimatedNumber value={ratio} />
              <span className="text-2xl">:1</span>
            </div>
            <div className="flex gap-2">
              {[{ name: 'AA', pass: aa }, { name: 'AAA', pass: aaa }].map(badge => (
                <motion.div
                  key={badge.name}
                  initial={{ rotateX: -90, opacity: 0 }}
                  animate={{ rotateX: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                  style={{
                    background: badge.pass ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                    color: badge.pass ? '#22c55e' : '#ef4444',
                    border: `1px solid ${badge.pass ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                  }}
                >
                  {badge.pass ? <CheckCircle size={10} /> : <XCircle size={10} />}
                  WCAG {badge.name}
                </motion.div>
              ))}
            </div>
          </motion.div>

          <label className="flex flex-col items-center gap-2 cursor-pointer">
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Background</span>
            <div className="relative">
              <div className="w-12 h-12 rounded-xl border-2" style={{ background: bg, borderColor: 'var(--border)' }} />
              <input type="color" value={bg} onChange={e => setBg(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
            </div>
            <code className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{bg}</code>
          </label>
        </div>

        {/* Live preview cards */}
        <div className="grid grid-cols-2 gap-4">
          {/* Light */}
          <motion.div
            initial={{ x: -40, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true }}
            className="rounded-2xl p-6 relative overflow-hidden"
            style={{ background: bg, border: '1px solid rgba(255,255,255,0.1)', minHeight: 180 }}
          >
            {/* Scanline overlay */}
            <div className="absolute inset-0 pointer-events-none"
              style={{
                background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)',
              }}
            />
            <p className="text-xs mb-2" style={{ color: fg, opacity: 0.5 }}>WCAG {label}</p>
            <p className="font-bold text-lg" style={{ color: fg }}>Text on background</p>
            <p className="text-sm mt-2" style={{ color: fg, opacity: 0.8 }}>
              Contrast ratio: <strong>{ratio.toFixed(2)}:1</strong>
            </p>
            <p className="text-xs mt-3" style={{ color: fg, opacity: 0.6 }}>
              {aa ? '✓ Passes WCAG AA (4.5:1 minimum)' : '✗ Fails WCAG AA (needs 4.5:1+)'}
            </p>
          </motion.div>

          {/* Presets */}
          <motion.div
            initial={{ x: 40, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            viewport={{ once: true }}
            className="rounded-2xl p-4 space-y-2"
            style={{ border: '1px solid var(--border)' }}
          >
            <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>Quick Presets</p>
            {presets.map(preset => {
              const r = contrastRatio(preset.fg, preset.bg)
              const { aa: pAA } = wcagLevel(r)
              return (
                <motion.button
                  key={preset.label}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setFg(preset.fg); setBg(preset.bg) }}
                  className="w-full flex items-center gap-3 p-2 rounded-xl text-left text-xs"
                  style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold"
                    style={{ background: preset.bg, color: preset.fg, border: '1px solid var(--border)' }}>
                    Aa
                  </div>
                  <span style={{ color: 'var(--text)' }}>{preset.label}</span>
                  <span className="ml-auto font-mono" style={{ color: pAA ? '#22c55e' : '#ef4444' }}>
                    {r.toFixed(1)}:1
                  </span>
                </motion.button>
              )
            })}
          </motion.div>
        </div>
      </div>
    </SectionWrapper>
  )
}
