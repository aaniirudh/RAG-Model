import { useEffect, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import ThemeToggle from '../ui/ThemeToggle'

const NAV_ITEMS = [
  { id: 'glass',   label: '✦ Glass' },
  { id: 'bento',   label: '⊞ Bento' },
  { id: 'dark',    label: '◐ Dark' },
  { id: 'neu',     label: '◉ Neu' },
  { id: 'micro',   label: '⬡ Micro' },
  { id: 'liquid',  label: '◈ Liquid' },
  { id: 'aiui',    label: '⟁ AI UI' },
  { id: 'kinetic', label: '≋ Kinetic' },
  { id: 'brutal',  label: '▣ Brutal' },
  { id: 'a11y',    label: '⌘ A11y' },
  { id: 'rag',     label: '⬤ RAG Chat' },
]

export default function StickyNav() {
  const [active, setActive] = useState('')
  const { scrollYProgress } = useScroll()
  const progressWidth = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  useEffect(() => {
    const observers: IntersectionObserver[] = []

    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (!el) return
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActive(id) },
        { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
      )
      obs.observe(el)
      observers.push(obs)
    })

    return () => observers.forEach(o => o.disconnect())
  }, [])

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      {/* Scroll progress bar */}
      <motion.div
        className="scroll-progress"
        style={{ width: progressWidth }}
      />

      <nav className="sticky-nav">
        <a
          href="#hero"
          onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
          className="text-sm font-bold shrink-0 mr-2"
          style={{ color: 'var(--accent)', fontFamily: "'Space Grotesk', sans-serif" }}
        >
          RAG.UI
        </a>
        <div className="w-px h-5 shrink-0 mx-1" style={{ background: 'var(--border)' }} />
        {NAV_ITEMS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => scrollTo(id)}
            className={`nav-btn ${active === id ? 'active' : ''}`}
          >
            {label}
          </button>
        ))}
        <ThemeToggle />
      </nav>
    </>
  )
}
