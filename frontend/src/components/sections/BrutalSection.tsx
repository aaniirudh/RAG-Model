import { useState } from 'react'
import { motion } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { ArrowUpRight, Terminal, Zap, Globe } from 'lucide-react'

const SNIPPET = `// Brutalist offset shadow
.brutal-card {
  border: 3px solid black;
  box-shadow: 6px 6px 0 black;
  border-radius: 0;
  transition: box-shadow 0.1s, transform 0.1s;
}
.brutal-card:hover {
  box-shadow: 10px 10px 0 black;
  transform: translate(-4px, -4px);
}
.brutal-btn:active {
  box-shadow: 1px 1px 0 black;
  transform: translate(3px, 3px);
}`

const cards = [
  { icon: Terminal, title: 'RAG ENGINE', tag: 'CORE', color: '#6366f1', desc: 'Document ingestion pipeline with semantic chunking and vector storage.' },
  { icon: Zap,      title: 'STREAMING', tag: 'API',  color: '#f59e0b', desc: 'Real-time SSE streaming from FastAPI backend to React frontend.' },
  { icon: Globe,    title: 'RETRIEVAL', tag: 'DB',   color: '#ec4899', desc: 'ChromaDB vector similarity search with cosine distance scoring.' },
]

export default function BrutalSection() {
  const [clicked, setClicked] = useState<string | null>(null)

  return (
    <SectionWrapper
      id="brutal"
      title="Brutalism"
      subtitle="Raw offset shadows, zero border radius, intentional visual tension"
      adoptionRate={45}
      snippet={SNIPPET}
    >
      <div className="space-y-6">
        {/* Big header */}
        <motion.div
          initial={{ x: -200, opacity: 0 }}
          whileInView={{ x: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 700, damping: 30 }}
          className="p-6"
          style={{
            border: '4px solid var(--brutal-shadow)',
            boxShadow: '8px 8px 0 var(--brutal-shadow)',
            background: 'var(--card-bg)',
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>
                v2.0.0 — PRODUCTION READY
              </p>
              <h3 className="text-3xl font-black uppercase" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text)', letterSpacing: '-0.02em' }}>
                RAG SYSTEM
              </h3>
              <p className="text-sm font-semibold mt-1" style={{ color: 'var(--text-muted)' }}>
                RETRIEVAL-AUGMENTED GENERATION
              </p>
            </div>
            <ArrowUpRight size={40} style={{ color: 'var(--accent)' }} />
          </div>
        </motion.div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cards.map((card, i) => {
            const Icon = card.icon
            return (
              <motion.div
                key={card.title}
                initial={{ x: -80 * (i % 2 === 0 ? 1 : -1), opacity: 0 }}
                whileInView={{ x: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ type: 'spring', stiffness: 700, damping: 30, delay: i * 0.08 }}
                className="brutal-card p-5 cursor-pointer"
                style={{ background: 'var(--bg-secondary)' }}
                onClick={() => setClicked(clicked === card.title ? null : card.title)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 flex items-center justify-center"
                    style={{ background: card.color, border: '2px solid var(--brutal-shadow)' }}>
                    <Icon size={18} className="text-white" />
                  </div>
                  <span className="text-xs font-black px-2 py-1"
                    style={{ background: card.color, color: 'white', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {card.tag}
                  </span>
                </div>
                <p className="font-black text-lg uppercase" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text)', letterSpacing: '0.05em' }}>
                  {card.title}
                </p>
                <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>{card.desc}</p>
              </motion.div>
            )
          })}
        </div>

        {/* Brutalist buttons row */}
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          className="flex flex-wrap gap-3"
        >
          {['DEPLOY NOW', 'VIEW DOCS', 'STAR REPO', 'REPORT BUG'].map(label => (
            <button
              key={label}
              className="brutal-btn text-sm"
              style={{ background: label === 'DEPLOY NOW' ? 'var(--accent)' : 'var(--bg-secondary)', color: label === 'DEPLOY NOW' ? 'white' : 'var(--text)', border: '3px solid var(--brutal-shadow)' }}
            >
              {label}
            </button>
          ))}
        </motion.div>

        {/* Raw data grid */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-4 gap-0"
          style={{ border: '3px solid var(--brutal-shadow)' }}
        >
          {[
            { label: 'MODEL', value: 'claude-sonnet-4-6' },
            { label: 'VECTOR DB', value: 'ChromaDB' },
            { label: 'FRAMEWORK', value: 'LlamaIndex' },
            { label: 'FRONTEND', value: 'React + Vite' },
          ].map((item, i) => (
            <div
              key={item.label}
              className="p-4"
              style={{
                borderRight: i < 3 ? '2px solid var(--brutal-shadow)' : 'none',
                background: i % 2 === 0 ? 'var(--card-bg)' : 'var(--bg)',
              }}
            >
              <p className="text-xs font-black uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>{item.label}</p>
              <p className="text-sm font-bold" style={{ color: 'var(--text)', fontFamily: "'JetBrains Mono', monospace" }}>{item.value}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </SectionWrapper>
  )
}
