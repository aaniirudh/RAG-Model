import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { contrastRatio, wcagLevel } from '../../lib/utils'
import { Eye, EyeOff, Volume2, CheckCircle, XCircle } from 'lucide-react'

const SNIPPET = `// Live WCAG + aria-live demo
const [announcement, setAnnouncement] = useState('')

// aria-live region announces to screen readers
<div aria-live="polite" aria-atomic="true" role="status">
  {announcement}
</div>

// Focus ring toggle
useEffect(() => {
  document.body.classList.toggle('show-focus', focusVisible)
  document.body.classList.toggle('hide-focus', !focusVisible)
}, [focusVisible])`

export default function A11ySection() {
  const [fg, setFg] = useState('#1a1a2e')
  const [bg, setBg] = useState('#ffffff')
  const [focusVisible, setFocusVisible] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [inputVal, setInputVal] = useState('')
  const [announcements, setAnnouncements] = useState<{ text: string; id: number }[]>([])
  const counter = useRef(0)

  const ratio = contrastRatio(fg, bg)
  const { aa, aaa } = wcagLevel(ratio)

  useEffect(() => {
    document.body.classList.toggle('show-focus', focusVisible)
    document.body.classList.toggle('hide-focus', !focusVisible)
    return () => {
      document.body.classList.remove('show-focus', 'hide-focus')
    }
  }, [focusVisible])

  const handleAnnounce = () => {
    if (!inputVal.trim()) return
    const id = counter.current++
    const text = inputVal
    setAnnouncement(text)
    setAnnouncements(a => [...a, { text, id }])
    setInputVal('')
    setTimeout(() => setAnnouncements(a => a.filter(x => x.id !== id)), 4000)
  }

  return (
    <SectionWrapper
      id="a11y"
      title="Accessibility"
      subtitle="Live contrast checker, focus ring toggle, aria-live region demo"
      adoptionRate={67}
      snippet={SNIPPET}
    >
      {/* Hidden aria-live region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        role="status"
        className="sr-only"
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}
      >
        {announcement}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Contrast checker */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl p-5 space-y-4 md:col-span-1"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
        >
          <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>Contrast Checker</p>

          <div className="flex gap-3">
            <label className="flex-1 flex flex-col items-center gap-1 cursor-pointer">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Text</span>
              <div className="relative w-full">
                <div className="h-10 rounded-lg border-2" style={{ background: fg, borderColor: 'var(--border)' }} />
                <input type="color" value={fg} onChange={e => setFg(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
              </div>
              <code className="text-xs" style={{ color: 'var(--text-muted)' }}>{fg}</code>
            </label>
            <label className="flex-1 flex flex-col items-center gap-1 cursor-pointer">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>BG</span>
              <div className="relative w-full">
                <div className="h-10 rounded-lg border-2" style={{ background: bg, borderColor: 'var(--border)' }} />
                <input type="color" value={bg} onChange={e => setBg(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
              </div>
              <code className="text-xs" style={{ color: 'var(--text-muted)' }}>{bg}</code>
            </label>
          </div>

          {/* Preview */}
          <div className="rounded-xl p-3 text-center" style={{ background: bg }}>
            <p className="text-sm font-semibold" style={{ color: fg }}>Sample text</p>
            <p className="text-xs mt-1" style={{ color: fg, opacity: 0.8 }}>The quick brown fox</p>
          </div>

          {/* Ratio */}
          <div className="text-center">
            <div className="text-3xl font-black" style={{ color: aa ? '#22c55e' : '#ef4444', fontFamily: "'Space Grotesk', sans-serif" }}>
              {ratio.toFixed(2)}:1
            </div>
            <div className="flex gap-2 justify-center mt-2">
              {[{ name: 'AA', pass: aa }, { name: 'AAA', pass: aaa }].map(b => (
                <div key={b.name} className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold"
                  style={{ background: b.pass ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: b.pass ? '#22c55e' : '#ef4444' }}>
                  {b.pass ? <CheckCircle size={10} /> : <XCircle size={10} />} {b.name}
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Focus ring toggle */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl p-5 space-y-4"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
        >
          <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>Focus Ring Toggle</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Toggle visible focus indicators for keyboard navigation testing.</p>

          <motion.button
            onClick={() => setFocusVisible(f => !f)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm"
            style={{
              background: focusVisible ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.08)',
              border: `2px solid ${focusVisible ? 'rgba(99,102,241,0.5)' : 'rgba(99,102,241,0.2)'}`,
              color: 'var(--accent)',
            }}
          >
            {focusVisible ? <Eye size={16} /> : <EyeOff size={16} />}
            Focus rings: {focusVisible ? 'ON' : 'OFF'}
          </motion.button>

          <div className="space-y-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Tab through these:</p>
            {['Button A', 'Button B', 'Input field'].map(label => (
              label === 'Input field' ? (
                <input key={label} placeholder={label} className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{ border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', outline: 'none' }} />
              ) : (
                <button key={label} className="w-full px-3 py-2 rounded-lg text-sm text-left"
                  style={{ border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', cursor: 'pointer' }}>
                  {label}
                </button>
              )
            ))}
          </div>
        </motion.div>

        {/* aria-live demo */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl p-5 space-y-4"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
        >
          <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>aria-live Region</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Announces to screen readers. Type and submit to see.</p>

          <div className="flex gap-2">
            <input
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAnnounce()}
              placeholder="Type an announcement..."
              className="flex-1 px-3 py-2 rounded-lg text-sm"
              style={{ border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', outline: 'none' }}
            />
            <motion.button
              onClick={handleAnnounce}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', whiteSpace: 'nowrap' }}
            >
              <Volume2 size={14} /> Send
            </motion.button>
          </div>

          {/* Announcement log */}
          <div className="min-h-[100px] rounded-xl p-3 space-y-2 overflow-y-auto"
            style={{ border: '1px dashed var(--border)', background: 'var(--bg)' }}>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Live region output:</p>
            <AnimatePresence>
              {announcements.map(a => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-start gap-2 text-xs px-3 py-2 rounded-lg"
                  style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--text)', border: '1px solid rgba(99,102,241,0.2)' }}
                >
                  <Volume2 size={12} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  {a.text}
                </motion.div>
              ))}
              {announcements.length === 0 && (
                <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>No announcements yet</p>
              )}
            </AnimatePresence>
          </div>

          <div className="text-xs rounded-lg p-3" style={{ background: 'rgba(99,102,241,0.08)', color: 'var(--text-muted)', border: '1px solid rgba(99,102,241,0.15)' }}>
            <code className="text-xs" style={{ color: 'var(--accent)' }}>aria-live="polite"</code> waits for the user to finish their current task before announcing.
          </div>
        </motion.div>
      </div>
    </SectionWrapper>
  )
}
