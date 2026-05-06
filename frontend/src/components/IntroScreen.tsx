/**
 * IntroScreen — DOM overlays only (canvas lives in Root behind this).
 *
 * Phase 1 (splash): warm dark veil over the landscape + rising-sun mark + Enter
 * Phase 2 (hero):   transparent — landscape fully visible + nav + copy + CTA
 *
 * Transition: splash veil fades to reveal the desert; hero copy fades in.
 */
import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  onDone: () => void
  onAuth: () => void
  skipSplash?: boolean
}

const T = {
  text:       '#E8D5C4',
  textMuted:  '#9aa8be',
  accent:     '#9988dd',
  splashBg:   'rgba(5,5,8,0.97)',
  pill:       'rgba(209,233,246,0.07)',
  pillBorder: 'rgba(209,233,246,0.20)',
}

/* ── Rising-sun logo mark (SVG) ── */
function LuminaMark() {
  return (
    <svg width="92" height="62" viewBox="0 0 92 62" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* dune silhouette */}
      <path
        d="M4 48 C12 48 16 34 30 40 C38 44 50 44 60 36 C68 30 76 28 88 38"
        stroke={`${T.text}80`} strokeWidth="1.4" fill="none" strokeLinecap="round"
      />
      {/* sun semicircle */}
      <path d="M27 40 A19 19 0 0 1 65 40"
        stroke={T.accent} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {/* rays */}
      <line x1="46" y1="40" x2="46" y2="16" stroke={T.accent} strokeWidth="2"   strokeLinecap="round" />
      <line x1="46" y1="40" x2="62" y2="22" stroke={T.accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <line x1="46" y1="40" x2="30" y2="22" stroke={T.accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <line x1="46" y1="40" x2="70" y2="29" stroke={T.accent} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
      <line x1="46" y1="40" x2="22" y2="29" stroke={T.accent} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
      <line x1="46" y1="40" x2="76" y2="38" stroke={T.accent} strokeWidth="1.0" strokeLinecap="round" opacity="0.30" />
      <line x1="46" y1="40" x2="16" y2="38" stroke={T.accent} strokeWidth="1.0" strokeLinecap="round" opacity="0.30" />
      {/* sun centre */}
      <circle cx="46" cy="40" r="3" fill="#c4b5fd" />
    </svg>
  )
}

/* ── Phase 1: Splash veil ── */
function Splash({ onEnter }: { onEnter: () => void }) {
  return (
    <motion.div
      key="splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }}
      style={{
        position: 'absolute', inset: 0,
        background: T.splashBg,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: '0.9rem',
      }}
    >
      {/* Mark */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.82 }}
        animate={{ opacity: 1, y: 0,  scale: 1    }}
        transition={{ delay: 0.15, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      >
        <LuminaMark />
      </motion.div>

      {/* Brand */}
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.38, duration: 0.5 }}
        style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 600,
          fontSize: 12, letterSpacing: '0.30em', textTransform: 'uppercase',
          color: T.text, margin: 0,
        }}
      >
        ARVYNSIGMA®
      </motion.p>

      {/* Tagline */}
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.52, duration: 0.5 }}
        style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 400,
          fontSize: 13.5, color: T.textMuted,
          textAlign: 'center', maxWidth: 300, lineHeight: 1.65,
          margin: '0 0 0.3rem 0',
        }}
      >
        An AI research assistant for deep document
        intelligence and live web search.
      </motion.p>

      {/* Enter pill */}
      <motion.button
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.65, duration: 0.5 }}
        whileHover={{ background: 'rgba(212,148,10,0.18)', borderColor: T.accent, scale: 1.03 }}
        whileTap={{ scale: 0.965 }}
        onClick={onEnter}
        style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 500, fontSize: 14.5,
          color: T.text, background: T.pill,
          border: `1.5px solid ${T.pillBorder}`,
          borderRadius: 40, padding: '0.65rem 2.1rem',
          cursor: 'pointer', letterSpacing: '0.05em',
          backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          transition: 'border-color 0.2s, background 0.2s',
        }}
      >
        Enter <span style={{ fontSize: 13, opacity: 0.8 }}>↙</span>
      </motion.button>

      {/* Enter without audio */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.35 }}
        transition={{ delay: 1.05, duration: 0.6 }}
        whileHover={{ opacity: 0.8 }}
        onClick={onEnter}
        style={{
          position: 'absolute', bottom: '2rem',
          fontFamily: "'Syne', sans-serif", fontSize: 10, fontWeight: 500,
          letterSpacing: '0.24em', textTransform: 'uppercase',
          color: T.text, background: 'none', border: 'none', cursor: 'pointer',
          textDecoration: 'underline',
          textDecorationColor: 'rgba(240,220,180,0.25)',
          textUnderlineOffset: '3px',
        }}
      >
        Enter Without Audio
      </motion.button>
    </motion.div>
  )
}

/* ── Phase 2: Hero overlay (landscape fully visible beneath) ── */
function Hero({ onDone, onAuth }: { onDone: () => void; onAuth: () => void }) {
  const line1Ref = useRef<HTMLSpanElement>(null)
  const line2Ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const adjust = () => {
      const el1 = line1Ref.current
      const el2 = line2Ref.current
      if (!el1 || !el2) return
      // Reset so we measure the natural width each time (e.g. on resize)
      el2.style.letterSpacing = ''
      const w1 = el1.getBoundingClientRect().width
      const w2 = el2.getBoundingClientRect().width
      if (w1 <= w2) return
      const text = el2.textContent ?? ''
      const n = text.length
      if (n === 0) return
      const fs       = parseFloat(getComputedStyle(el2).fontSize)
      const currentLS = parseFloat(getComputedStyle(el2).letterSpacing) || 0
      const newLS    = currentLS + (w1 - w2) / n
      el2.style.letterSpacing = `${newLS / fs}em`
    }
    adjust()
    window.addEventListener('resize', adjust)
    return () => window.removeEventListener('resize', adjust)
  }, [])

  return (
    <motion.div
      key="hero"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.75, ease: 'easeOut' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      {/* Top + bottom gradient scrim for readability */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1,
        background: `
          linear-gradient(to bottom,
            rgba(5,5,8,0.60) 0%,
            rgba(5,5,8,0.18) 16%,
            transparent 32%,
            transparent 62%,
            rgba(5,5,8,0.32) 85%,
            rgba(5,5,8,0.58) 100%)
        `,
      }} />

      {/* TOP NAV */}
      <motion.nav
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1,  y: 0  }}
        transition={{ delay: 0.25, duration: 0.7, ease: 'easeOut' }}
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1.5rem 2.5rem',
        }}
      >
        <span style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 400, fontSize: 15.5,
          color: T.text, letterSpacing: '0.04em',
        }}>
          arvynsigma<sup style={{ fontWeight: 700, fontSize: 9, verticalAlign: 'super' }}>®</sup>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2.2rem' }}>
          {['Index', 'About', 'Contact'].map(l => (
            <span key={l} style={{
              fontFamily: "'Syne', sans-serif", fontSize: 14, fontWeight: 400,
              color: T.textMuted, cursor: 'pointer', letterSpacing: '0.025em',
            }}>{l}</span>
          ))}
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: T.text,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', gap: '3px',
          }}>
            {[0,1,2].map(d => (
              <div key={d} style={{ width: 4, height: 4, borderRadius: '50%', background: '#0a0812' }} />
            ))}
          </div>
        </div>
      </motion.nav>

      {/* HERO COPY */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 15,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', padding: '0 2rem',
        gap: '1rem', pointerEvents: 'none',
      }}>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1,  y: 0  }}
          transition={{ delay: 0.4, duration: 0.65 }}
          style={{
            fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 10.5,
            letterSpacing: '0.26em', textTransform: 'uppercase',
            color: T.textMuted, margin: 0,
          }}
        >
          AI · Document Intelligence · Live Web Search
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1,  y: 0  }}
          transition={{ delay: 0.52, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ margin: 0, lineHeight: 0.90, display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <span ref={line1Ref} style={{
            display: 'block',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontWeight: 300, fontStyle: 'italic',
            fontSize: 'clamp(2.4rem, 6vw, 4.9rem)',
            color: T.text, letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
          }}>
            Think beyond
          </span>
          <span ref={line2Ref} style={{
            display: 'block',
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontWeight: 300, fontStyle: 'italic',
            fontSize: 'clamp(2.3rem, 5.7vw, 5.1rem)',
            color: T.text, letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
          }}>
            the limits.
          </span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1,  y: 0  }}
          transition={{ delay: 0.78, duration: 0.65 }}
          style={{ pointerEvents: 'all', marginTop: '0.3rem' }}
        >
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: `0 0 12px rgba(160,130,255,0.60), 0 0 34px rgba(110,80,240,0.32), 0 10px 44px rgba(80,50,200,0.22)` }}
            whileTap={{ scale: 0.965 }}
            onClick={onDone}
            style={{
              fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 14.5,
              color: '#0a0812',
              background: T.text,
              border: 'none', borderRadius: 40,
              padding: '0.82rem 2.3rem',
              cursor: 'pointer', letterSpacing: '0.04em',
              boxShadow: '0 5px 28px rgba(0,0,0,0.40)',
              display: 'flex', alignItems: 'center', gap: '0.5rem',
            }}
          >
            Enter chat <span style={{ fontSize: 13 }}>↙</span>
          </motion.button>
        </motion.div>
      </div>

      {/* BOTTOM BAR */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1,  y: 0  }}
        transition={{ delay: 1.0, duration: 0.7 }}
        style={{
          position: 'absolute', bottom: '1.6rem',
          left: '2.2rem', right: '2.2rem', zIndex: 20,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <FrameBtn onClick={() => {}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.text} strokeWidth="2" strokeLinecap="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </FrameBtn>
          <motion.button
            whileHover={{ background: 'rgba(212,148,10,0.18)', borderColor: T.accent }}
            onClick={onAuth}
            style={{
              fontFamily: "'Syne', sans-serif", fontWeight: 500, fontSize: 12.5,
              color: T.text, background: T.pill,
              border: `1.5px solid ${T.pillBorder}`,
              borderRadius: 20, padding: '0.3rem 0.95rem',
              cursor: 'pointer', letterSpacing: '0.02em',
              backdropFilter: 'blur(6px)',
              transition: 'border-color 0.2s, background 0.2s',
            }}
          >
            Sign in
          </motion.button>
        </div>
        <FrameBtn onClick={() => {}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.text} strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </FrameBtn>
        <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 11, color: T.textMuted, letterSpacing: '0.08em' }}>
          ©2026
        </span>
      </motion.div>
    </motion.div>
  )
}

/* ── Root ── */
export default function IntroScreen({ onDone, onAuth, skipSplash }: Props) {
  const [phase, setPhase] = useState<'splash' | 'hero'>(skipSplash ? 'hero' : 'splash')
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 2 }}>
      <AnimatePresence mode="wait">
        {phase === 'splash'
          ? <Splash key="splash" onEnter={() => setPhase('hero')} />
          : <Hero   key="hero"   onDone={onDone} onAuth={onAuth} />
        }
      </AnimatePresence>
    </div>
  )
}

/* ── Utility: small framed icon button ── */
function FrameBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <motion.div
      whileHover={{ background: 'rgba(212,148,10,0.18)' }}
      onClick={onClick}
      style={{
        width: 36, height: 36, borderRadius: '50%',
        border: `1.5px solid ${T.pillBorder}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', background: T.pill, backdropFilter: 'blur(6px)',
      }}
    >
      {children}
    </motion.div>
  )
}
