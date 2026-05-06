import { useState } from 'react'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { BarChart3, Brain, Database, Globe, Lock, Layers, Cpu } from 'lucide-react'

const tiles = [
  { id: 'a', span: 'col-span-2 row-span-2', icon: Brain, title: 'AI Model', desc: 'claude-sonnet-4-6 powers intelligent responses', gradient: 'from-violet-600 to-indigo-600', detail: 'Using Anthropic Claude with 200k context window for deep document understanding and nuanced responses.' },
  { id: 'b', span: 'col-span-1 row-span-1', icon: Database, title: 'Vector DB', desc: 'ChromaDB semantic search', gradient: 'from-emerald-500 to-teal-500', detail: 'ChromaDB stores document embeddings for lightning-fast semantic retrieval.' },
  { id: 'c', span: 'col-span-1 row-span-2', icon: Globe, title: 'API Layer', desc: 'FastAPI streaming', gradient: 'from-rose-500 to-pink-500', detail: 'FastAPI with SSE streaming delivers real-time token-by-token responses.' },
  { id: 'd', span: 'col-span-1 row-span-1', icon: Lock, title: 'Secure', desc: 'End-to-end encrypted', gradient: 'from-amber-500 to-orange-500', detail: 'All data encrypted in transit and at rest using industry-standard protocols.' },
  { id: 'e', span: 'col-span-2 row-span-1', icon: BarChart3, title: 'Analytics', desc: 'Real-time usage metrics and confidence scoring', gradient: 'from-cyan-500 to-blue-500', detail: 'Track query confidence, retrieval accuracy, and response latency in real-time.' },
  { id: 'f', span: 'col-span-1 row-span-1', icon: Layers, title: 'RAG', desc: 'LlamaIndex retrieval', gradient: 'from-purple-500 to-violet-500', detail: 'LlamaIndex orchestrates document chunking, embedding, and retrieval with precision.' },
  { id: 'g', span: 'col-span-1 row-span-1', icon: Cpu, title: 'Embeddings', desc: 'OpenAI text-3-large', gradient: 'from-fuchsia-500 to-pink-500', detail: 'OpenAI text-embedding-3-large generates 1536-dimensional semantic vectors.' },
]

const SNIPPET = `// Bento grid with layout animation
const [expanded, setExpanded] = useState(null)

<LayoutGroup>
  {tiles.map(tile => (
    <motion.div
      layoutId={tile.id}
      onClick={() => setExpanded(tile.id)}
      whileHover={{ scale: 1.02 }}
      className={tile.span}
    >
      {expanded === tile.id ? <ExpandedView /> : <DefaultView />}
    </motion.div>
  ))}
</LayoutGroup>`

export default function BentoSection() {
  const [expanded, setExpanded] = useState<string | null>(null)

  const directions = ['left', 'right', 'top', 'bottom', 'left', 'right', 'top']

  return (
    <SectionWrapper
      id="bento"
      title="Bento Grid"
      subtitle="Asymmetric grid layout — hover to glow, click to expand"
      adoptionRate={74}
      snippet={SNIPPET}
    >
      <LayoutGroup>
        <div className="grid grid-cols-4 gap-3 auto-rows-[140px]">
          {tiles.map((tile, i) => {
            const Icon = tile.icon
            const dir = directions[i]
            const initX = dir === 'left' ? -60 : dir === 'right' ? 60 : 0
            const initY = dir === 'top' ? -60 : dir === 'bottom' ? 60 : 0

            return (
              <motion.div
                key={tile.id}
                layoutId={tile.id}
                className={`${tile.span} rounded-2xl cursor-pointer overflow-hidden relative`}
                initial={{ opacity: 0, x: initX, y: initY }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5, type: 'spring', stiffness: 120 }}
                whileHover={{ scale: 1.02, zIndex: 10 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setExpanded(expanded === tile.id ? null : tile.id)}
                style={{ background: `linear-gradient(135deg, var(--from), var(--to))` }}
              >
                <div
                  className="absolute inset-0 rounded-2xl p-4 flex flex-col justify-between"
                  style={{
                    background: `linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)`,
                  }}
                >
                  {/* Gradient overlay */}
                  <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${tile.gradient} opacity-80`} />

                  <div className="relative z-10 flex flex-col h-full gap-2">
                    <Icon size={22} className="text-white/80" />
                    <div className="mt-auto">
                      <p className="text-white font-bold text-sm">{tile.title}</p>
                      <p className="text-white/60 text-xs">{tile.desc}</p>
                    </div>

                    <AnimatePresence>
                      {expanded === tile.id && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-white/80 text-xs leading-relaxed"
                        >
                          {tile.detail}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </LayoutGroup>
    </SectionWrapper>
  )
}
