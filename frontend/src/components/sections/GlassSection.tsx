import { useState } from 'react'
import { motion } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'
import { Sparkles, Zap, Star, Heart } from 'lucide-react'

const cards = [
  { icon: Sparkles, title: 'Neural Networks', desc: 'Deep learning architectures for pattern recognition', color: '#6366f1', back: 'Built with PyTorch\n3 hidden layers\n94.2% accuracy' },
  { icon: Zap,      title: 'Vector Search',  desc: 'Lightning-fast semantic similarity lookup',           color: '#8b5cf6', back: 'ChromaDB backend\n1536-dim embeddings\n<5ms latency' },
  { icon: Star,     title: 'RAG Pipeline',   desc: 'Retrieval-augmented generation for grounded AI',      color: '#ec4899', back: 'LlamaIndex core\nChunking + reranking\nClaude generation' },
  { icon: Heart,    title: 'Claude AI',      desc: 'Anthropic\'s frontier model for reasoning',          color: '#f59e0b', back: '200k context window\nStreaming responses\nTool use support' },
]

const SNIPPET = `// Glassmorphism card
const GlassCard = () => (
  <motion.div
    whileHover={{ y: -12, boxShadow: '0 0 40px rgba(255,255,255,0.15)' }}
    onClick={() => setFlipped(f => !f)}
    style={{
      background: 'rgba(255,255,255,0.1)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.2)',
      borderRadius: '20px',
    }}
  >
    {flipped ? <CardBack /> : <CardFront />}
  </motion.div>
)`

export default function GlassSection() {
  const [flipped, setFlipped] = useState<number | null>(null)

  return (
    <SectionWrapper
      id="glass"
      title="Glass Morphism"
      subtitle="Frosted glass cards floating over mesh gradients — click to flip"
      adoptionRate={82}
      snippet={SNIPPET}
    >
      {/* Gradient background */}
      <div className="relative rounded-3xl overflow-hidden p-10"
        style={{
          background: 'radial-gradient(ellipse at 20% 30%, rgba(99,102,241,0.6) 0%, transparent 50%), radial-gradient(ellipse at 80% 70%, rgba(139,92,246,0.6) 0%, transparent 50%), radial-gradient(ellipse at 50% 50%, rgba(236,72,153,0.3) 0%, transparent 70%), linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%)',
          minHeight: 340,
          animation: 'gradientShift 8s ease infinite',
          backgroundSize: '200% 200%',
        }}
      >
        {/* Animated orbs in background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[0, 1, 2].map(i => (
            <div key={i} className="blob absolute"
              style={{
                width: `${200 + i * 80}px`, height: `${200 + i * 80}px`,
                background: `radial-gradient(circle, ${['rgba(99,102,241,0.3)', 'rgba(139,92,246,0.25)', 'rgba(236,72,153,0.2)'][i]}, transparent)`,
                top: `${[10, 40, 60][i]}%`,
                left: `${[10, 60, 30][i]}%`,
                animationDelay: `${i * 2}s`,
              }}
            />
          ))}
        </div>

        <div className="relative grid grid-cols-2 md:grid-cols-4 gap-4">
          {cards.map((card, i) => {
            const Icon = card.icon
            const isFlipped = flipped === i

            return (
              <motion.div
                key={i}
                onClick={() => setFlipped(isFlipped ? null : i)}
                whileHover={{ y: -12 }}
                whileTap={{ scale: 0.97 }}
                initial={{ opacity: 0, y: 40, scale: 0.9 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5, ease: 'easeOut' }}
                className="cursor-pointer"
                style={{ perspective: '600px' }}
              >
                <motion.div
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}
                  style={{ transformStyle: 'preserve-3d', position: 'relative', minHeight: '200px' }}
                >
                  {/* Front */}
                  <div
                    className="absolute inset-0 rounded-2xl p-5 flex flex-col gap-3"
                    style={{
                      backfaceVisibility: 'hidden',
                      background: 'rgba(255,255,255,0.1)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.2)',
                    }}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ background: `${card.color}30`, border: `1px solid ${card.color}50` }}>
                      <Icon size={20} style={{ color: card.color }} />
                    </div>
                    <div>
                      <p className="font-semibold text-white text-sm">{card.title}</p>
                      <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.6)' }}>{card.desc}</p>
                    </div>
                    <p className="text-xs mt-auto" style={{ color: 'rgba(255,255,255,0.4)' }}>Click to flip →</p>
                  </div>

                  {/* Back */}
                  <div
                    className="absolute inset-0 rounded-2xl p-5 flex flex-col justify-center gap-2"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      background: `${card.color}25`,
                      backdropFilter: 'blur(20px)',
                      border: `1px solid ${card.color}50`,
                    }}
                  >
                    {card.back.split('\n').map((line, j) => (
                      <p key={j} className="text-sm font-medium text-white">{line}</p>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </SectionWrapper>
  )
}
