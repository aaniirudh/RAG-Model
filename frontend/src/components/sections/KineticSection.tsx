import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import SectionWrapper from '../ui/SectionWrapper'

const SNIPPET = `// Text scramble on hover
const scramble = (el: HTMLElement, text: string) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
  let frame = 0
  const update = () => {
    el.innerText = text.split('').map((char, i) =>
      frame / 10 > i / text.length
        ? char : chars[Math.floor(Math.random() * chars.length)]
    ).join('')
    if (++frame <= text.length * 10) requestAnimationFrame(update)
    else el.innerText = text
  }
  requestAnimationFrame(update)
}`

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%'

function useScramble(originalText: string) {
  const [text, setText] = useState(originalText)
  const [isScrambling, setIsScrambling] = useState(false)

  const scramble = useCallback(() => {
    if (isScrambling) return
    setIsScrambling(true)
    let frame = 0
    const total = originalText.length * 8

    const update = () => {
      const progress = frame / total
      setText(
        originalText.split('').map((char, i) => {
          if (char === ' ') return ' '
          if (progress > i / originalText.length) return char
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
        }).join('')
      )
      frame++
      if (frame <= total) requestAnimationFrame(update)
      else { setText(originalText); setIsScrambling(false) }
    }

    requestAnimationFrame(update)
  }, [originalText, isScrambling])

  return { text, scramble }
}

function ScrambleWord({ word }: { word: string }) {
  const { text, scramble } = useScramble(word)
  return (
    <motion.span
      onHoverStart={scramble}
      className="cursor-pointer inline-block font-mono font-bold text-2xl px-1"
      style={{ color: 'var(--accent)', fontFamily: "'JetBrains Mono', monospace" }}
      whileHover={{ scale: 1.1 }}
    >
      {text}
    </motion.span>
  )
}

function WordStagger({ sentence }: { sentence: string }) {
  const words = sentence.split(' ')
  return (
    <motion.div
      className="flex flex-wrap gap-2 justify-center"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.5 }}
      variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
    >
      {words.map((word, i) => (
        <motion.span
          key={i}
          variants={{
            hidden: { y: 40, opacity: 0 },
            visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 200, damping: 20 } },
          }}
          className="text-2xl font-bold"
          style={{ color: 'var(--text)', fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {word}
        </motion.span>
      ))}
    </motion.div>
  )
}

function BouncingLetters({ text }: { text: string }) {
  return (
    <div className="flex justify-center">
      {text.split('').map((char, i) => (
        <span
          key={i}
          className="inline-block text-3xl font-black"
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            background: `linear-gradient(135deg, hsl(${(i * 30) % 360}, 80%, 65%), hsl(${(i * 30 + 60) % 360}, 80%, 65%))`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: `bounceLetter 1s ease infinite`,
            animationDelay: `${i * 0.08}s`,
            display: char === ' ' ? 'inline' : 'inline-block',
            whiteSpace: char === ' ' ? 'pre' : 'normal',
          }}
        >
          {char}
        </span>
      ))}
    </div>
  )
}

export default function KineticSection() {
  const scrambleWords = ['Retrieval', 'Augmented', 'Generation', 'AI', 'Vector', 'Embeddings', 'LlamaIndex', 'Claude']

  return (
    <SectionWrapper
      id="kinetic"
      title="Kinetic Typography"
      subtitle="Word stagger reveals, scramble-on-hover, bouncing rainbow letters"
      adoptionRate={71}
      snippet={SNIPPET}
    >
      <div className="space-y-12">
        {/* Word stagger */}
        <div className="rounded-2xl p-8 text-center space-y-4" style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
          <p className="text-xs font-semibold mb-4" style={{ color: 'var(--text-muted)' }}>↓ Scroll up and back to replay</p>
          <WordStagger sentence="Building intelligent systems with Retrieval Augmented Generation" />
        </div>

        {/* Scramble */}
        <div className="rounded-2xl p-8 text-center" style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
          <p className="text-xs font-semibold mb-6" style={{ color: 'var(--text-muted)' }}>↓ Hover each word to scramble</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {scrambleWords.map(w => <ScrambleWord key={w} word={w} />)}
          </div>
        </div>

        {/* Bouncing */}
        <div className="rounded-2xl p-8 text-center" style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
          <p className="text-xs font-semibold mb-6" style={{ color: 'var(--text-muted)' }}>Elastic bouncing letters</p>
          <BouncingLetters text="RAG IS MAGIC" />
        </div>

        {/* Counter */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { value: '10ms', label: 'Avg retrieval' },
            { value: '94%', label: 'Accuracy' },
            { value: '200k', label: 'Context tokens' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, type: 'spring', stiffness: 200 }}
              whileHover={{ scale: 1.05 }}
              className="rounded-2xl p-6 text-center"
              style={{ border: '1px solid var(--border)', background: 'var(--card-bg)' }}
            >
              <div className="text-3xl font-black font-display" style={{
                fontFamily: "'Space Grotesk', sans-serif",
                background: 'linear-gradient(135deg, #6366f1, #ec4899)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>
                {stat.value}
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  )
}
