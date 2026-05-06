import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { Sparkles } from 'lucide-react'

type GenState = 'idle' | 'skeleton' | 'streaming' | 'done'

const FULL_TEXT = `RAG (Retrieval-Augmented Generation) combines the power of large language models with dynamic knowledge retrieval. When you ask a question, the system first searches a vector database for relevant document chunks, then passes them as context to the LLM. This grounds the response in real data rather than model memorization, dramatically reducing hallucinations and enabling up-to-date answers.`

const SOURCES = [
  { title: 'LlamaIndex Documentation', score: 0.94, chunk: 'Vector stores enable semantic similarity search using embedding models...' },
  { title: 'RAG Architecture Guide', score: 0.88, chunk: 'The retrieval step fetches top-k chunks using cosine similarity...' },
  { title: 'Anthropic Research Paper', score: 0.82, chunk: 'Context grounding reduces hallucination rates by 60% on average...' },
]

const SNIPPET = `// Generative AI UI states
type State = 'idle' | 'skeleton' | 'streaming' | 'done'

const handleGenerate = () => {
  setState('skeleton')
  setTimeout(() => setState('streaming'), 1400)
  // Stream text char by char
  let i = 0
  const stream = setInterval(() => {
    setText(t => t + text[i++])
    if (i >= text.length) { clearInterval(stream); setState('done') }
  }, 20)
}`

export default function AIUISection() {
  const [state, setState] = useState<GenState>('idle')
  const [text, setText] = useState('')
  const [showSources, setShowSources] = useState(false)

  const handleGenerate = () => {
    if (state !== 'idle') {
      setState('idle'); setText(''); setShowSources(false); return
    }
    setState('skeleton')
    setTimeout(() => {
      setState('streaming')
      let i = 0
      const stream = setInterval(() => {
        setText(FULL_TEXT.slice(0, ++i))
        if (i >= FULL_TEXT.length) {
          clearInterval(stream)
          setState('done')
          setTimeout(() => setShowSources(true), 300)
        }
      }, 18)
    }, 1400)
  }

  const confidences = [
    { label: 'Retrieval accuracy', value: 94 },
    { label: 'Response faithfulness', value: 88 },
    { label: 'Answer relevancy', value: 91 },
    { label: 'Context precision', value: 85 },
  ]

  return (
    <SectionWrapper
      id="aiui"
      title="AI UI Patterns"
      subtitle="Generate → skeleton loading → streaming text → confidence bars"
      adoptionRate={79}
      snippet={SNIPPET}
    >
      <motion.div
        className="rounded-2xl overflow-hidden"
        initial={{ opacity: 0, rotateX: -10 }}
        whileInView={{ opacity: 1, rotateX: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        style={{ border: '1px solid var(--border)', perspective: 600 }}
      >
        {/* Header */}
        <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)', background: 'var(--card-bg)' }}>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-400" />
            <div className="w-2 h-2 rounded-full bg-amber-400" />
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="ml-3 text-sm font-mono" style={{ color: 'var(--text-muted)' }}>rag-query.ts</span>
          </div>
          <motion.button
            onClick={handleGenerate}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white"
            style={{ background: state === 'idle' ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(239,68,68,0.15)', color: state === 'idle' ? 'white' : '#ef4444', border: state !== 'idle' ? '1px solid rgba(239,68,68,0.3)' : 'none' }}
          >
            <Sparkles size={14} />
            {state === 'idle' ? 'Generate' : 'Reset'}
          </motion.button>
        </div>

        <div className="p-6 space-y-6" style={{ background: 'var(--bg)' }}>
          {/* Query */}
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-white"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>U</div>
            <div className="rounded-2xl rounded-tl-sm px-4 py-3 text-sm"
              style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--text)', border: '1px solid rgba(99,102,241,0.2)' }}>
              How does RAG work and why does it reduce hallucinations?
            </div>
          </div>

          {/* Response area */}
          <AnimatePresence mode="wait">
            {state === 'idle' && (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
                Click Generate to see the AI response
              </motion.div>
            )}

            {state === 'skeleton' && (
              <motion.div key="skel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex gap-3">
                <div className="w-8 h-8 rounded-full shrink-0 shimmer-line" />
                <div className="flex-1 space-y-3 pt-1">
                  {[100, 85, 92, 70, 88].map((w, i) => (
                    <div key={i} className="shimmer-line rounded" style={{ width: `${w}%`, height: 14 }} />
                  ))}
                </div>
              </motion.div>
            )}

            {(state === 'streaming' || state === 'done') && (
              <motion.div key="stream" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-white"
                  style={{ background: 'linear-gradient(135deg,#ec4899,#8b5cf6)' }}>AI</div>
                <div className="flex-1">
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                    {text}
                    {state === 'streaming' && <span className="streaming-cursor" />}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Confidence bars */}
          <AnimatePresence>
            {state === 'done' && (
              <motion.div
                key="conf"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl p-4 space-y-3"
                style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
              >
                <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>Response Metrics</p>
                {confidences.map((c, i) => (
                  <div key={c.label} className="space-y-1">
                    <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span>{c.label}</span>
                      <span className="font-semibold" style={{ color: 'var(--accent)' }}>{c.value}%</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: 'var(--border)' }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: 'linear-gradient(90deg,#6366f1,#8b5cf6)' }}
                        initial={{ width: 0 }}
                        animate={{ width: `${c.value}%` }}
                        transition={{ duration: 1, delay: i * 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
                      />
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sources */}
          <AnimatePresence>
            {showSources && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Retrieved Sources</p>
                {SOURCES.map((s, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="rounded-xl p-3"
                    style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold" style={{ color: 'var(--text)' }}>{s.title}</p>
                      <span className="shrink-0 text-xs font-bold px-2 py-0.5 rounded-full"
                        style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
                        {(s.score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{s.chunk}</p>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </SectionWrapper>
  )
}
