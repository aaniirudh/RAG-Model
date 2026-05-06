import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Upload, FileText, X, Loader2, ChevronDown,
  MessageSquare, Code2, Search, Download, Trash2,
  Sparkles, Globe, BookOpen,
} from 'lucide-react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

// ─── Types ───────────────────────────────────────────────────────────────────

type ChatMode = 'rag' | 'chat' | 'code' | 'search'

interface Source {
  text: string
  score: number
  file: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  streaming?: boolean
}

interface UploadedFile {
  name: string
  size: number
  status: 'uploading' | 'ready' | 'error'
}

// ─── Mode config ─────────────────────────────────────────────────────────────

const MODES: { id: ChatMode; label: string; icon: React.ElementType; desc: string; color: string; placeholder: string }[] = [
  {
    id: 'rag',
    label: 'Document Q&A',
    icon: BookOpen,
    desc: 'Ask questions about uploaded documents',
    color: '#6366f1',
    placeholder: 'Ask anything about your documents…',
  },
  {
    id: 'chat',
    label: 'General Chat',
    icon: MessageSquare,
    desc: 'Chat with AI about anything',
    color: '#ec4899',
    placeholder: 'Ask me anything…',
  },
  {
    id: 'code',
    label: 'Code Assistant',
    icon: Code2,
    desc: 'Coding help with syntax highlighting',
    color: '#22c55e',
    placeholder: 'Paste code or ask a coding question…',
  },
  {
    id: 'search',
    label: 'Web Search',
    icon: Globe,
    desc: 'Search the live web with AI',
    color: '#f59e0b',
    placeholder: 'Search the web for anything…',
  },
]

const MODE_GREETINGS: Record<ChatMode, string> = {
  rag: "Hi! I'm your Document Q&A assistant. Upload a PDF or TXT and ask me anything about it.",
  chat: "Hi! I'm your AI assistant. Ask me anything — I can explain concepts, brainstorm ideas, write content, and more.",
  code: "Hi! I'm your Code Assistant. Paste code, ask debugging questions, request implementations — I'll return syntax-highlighted answers.",
  search: "Hi! I'm your Web Search assistant powered by Gemini's live search. Ask about current events, prices, news, or anything else.",
}

// ─── ConfidenceArc ────────────────────────────────────────────────────────────

function ConfidenceArc({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score))
  const r = 36, cx = 44, cy = 44
  const circ = 2 * Math.PI * r
  const dashOffset = circ * (1 - pct / 100)
  const color = pct >= 80 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(99,102,241,0.1)" strokeWidth="6" />
        <motion.circle
          cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fill={color} fontSize="14" fontWeight="bold">
          {pct}%
        </text>
      </svg>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Confidence</p>
    </div>
  )
}

// ─── MessageContent (markdown + code blocks) ──────────────────────────────────

function MessageContent({ content }: { content: string }) {
  // Split on fenced code blocks: ```lang\n...\n```
  const parts = content.split(/(```[\w]*\n[\s\S]*?```)/g)

  return (
    <span>
      {parts.map((part, i) => {
        const codeMatch = part.match(/^```([\w]*)\n([\s\S]*?)```$/)
        if (codeMatch) {
          const lang = codeMatch[1] || 'text'
          const code = codeMatch[2].trimEnd()
          return (
            <div key={i} className="my-2 rounded-xl overflow-hidden" style={{ fontSize: 13 }}>
              <div className="flex items-center justify-between px-3 py-1.5"
                style={{ background: '#1e1e2e', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <span className="text-xs font-mono" style={{ color: '#7c7f93' }}>{lang || 'code'}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(code)}
                  className="text-xs px-2 py-0.5 rounded"
                  style={{ color: '#7c7f93', background: 'rgba(255,255,255,0.06)', cursor: 'pointer' }}
                >
                  copy
                </button>
              </div>
              <SyntaxHighlighter
                language={lang || 'text'}
                style={vscDarkPlus}
                customStyle={{ margin: 0, borderRadius: 0, padding: '0.75rem 1rem', fontSize: 13 }}
                wrapLongLines
              >
                {code}
              </SyntaxHighlighter>
            </div>
          )
        }

        // Render plain text — handle inline `code`, **bold**, line breaks
        return (
          <span key={i}>
            {part.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((seg, j) => {
              if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
                return (
                  <code key={j} className="px-1 py-0.5 rounded text-xs font-mono"
                    style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' }}>
                    {seg.slice(1, -1)}
                  </code>
                )
              }
              if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
                return <strong key={j}>{seg.slice(2, -2)}</strong>
              }
              return <span key={j}>{seg}</span>
            })}
          </span>
        )
      })}
    </span>
  )
}

// ─── MessageBubble ────────────────────────────────────────────────────────────

function MessageBubble({ message, modeColor }: { message: Message; modeColor: string }) {
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const avgScore = message.sources?.length
    ? Math.round(message.sources.reduce((s, x) => s + x.score, 0) / message.sources.length * 100)
    : 0

  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex justify-end"
      >
        <div className="max-w-[75%] px-4 py-3 rounded-2xl rounded-tr-sm text-sm whitespace-pre-wrap"
          style={{ background: `linear-gradient(135deg,${modeColor},${modeColor}cc)`, color: 'white' }}>
          {message.content}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex gap-3"
    >
      <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white"
        style={{ background: 'linear-gradient(135deg,#ec4899,#8b5cf6)' }}>AI</div>

      <div className="flex-1 space-y-2 min-w-0">
        <div className="rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed"
          style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', color: 'var(--text)' }}>
          <MessageContent content={message.content} />
          {message.streaming && <span className="streaming-cursor" />}
        </div>

        {/* Sources & confidence */}
        {!message.streaming && message.sources && message.sources.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSourcesOpen(o => !o)}
                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg"
                style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card-bg)', cursor: 'pointer' }}
              >
                <FileText size={12} />
                {message.sources.length} source{message.sources.length > 1 ? 's' : ''}
                <motion.span animate={{ rotate: sourcesOpen ? 180 : 0 }}>
                  <ChevronDown size={12} />
                </motion.span>
              </button>
              <ConfidenceArc score={avgScore} />
            </div>

            <AnimatePresence>
              {sourcesOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-2 overflow-hidden"
                >
                  {message.sources.map((s, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="rounded-xl p-3"
                      style={{ border: '1px solid var(--border)', background: 'var(--bg)' }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>{s.file}</span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
                          {Math.round(s.score * 100)}%
                        </span>
                      </div>
                      <div className="h-1 rounded-full mb-2" style={{ background: 'var(--border)' }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: 'linear-gradient(90deg,#6366f1,#8b5cf6)' }}
                          initial={{ width: 0 }}
                          animate={{ width: `${s.score * 100}%` }}
                          transition={{ duration: 0.8 }}
                        />
                      </div>
                      <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-muted)' }}>{s.text}</p>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RAGChatSection() {
  const [mode, setMode] = useState<ChatMode>('rag')
  const [messages, setMessages] = useState<Message[]>([
    { id: '0', role: 'assistant', content: MODE_GREETINGS.rag },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([])
  const [fetchingSuggestions, setFetchingSuggestions] = useState(false)
  const [summarizing, setSummarizing] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const sessionId = useRef(`session_${Date.now()}`)

  const currentMode = MODES.find(m => m.id === mode)!

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Switch mode → reset chat with new greeting
  const switchMode = (newMode: ChatMode) => {
    setMode(newMode)
    setMessages([{ id: Date.now().toString(), role: 'assistant', content: MODE_GREETINGS[newMode] }])
    setInput('')
    if (newMode !== 'rag') setSuggestedQuestions([])
  }

  // Fetch suggested questions after successful upload
  const fetchSuggestions = useCallback(async () => {
    if (mode !== 'rag') return
    setFetchingSuggestions(true)
    try {
      const res = await fetch(`${BACKEND_URL}/suggest`)
      if (res.ok) {
        const data = await res.json()
        setSuggestedQuestions(data.questions || [])
      }
    } catch { /* ignore */ }
    finally { setFetchingSuggestions(false) }
  }, [mode])

  // Upload a file
  const uploadFile = async (file: File) => {
    const entry: UploadedFile = { name: file.name, size: file.size, status: 'uploading' }
    setFiles(f => [...f, entry])

    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`${BACKEND_URL}/documents/upload`, { method: 'POST', body: fd })
      if (!res.ok) throw new Error('Upload failed')
      setFiles(f => f.map(x => x.name === file.name ? { ...x, status: 'ready' } : x))
      // Auto-fetch suggestions after upload
      fetchSuggestions()
    } catch {
      setFiles(f => f.map(x => x.name === file.name ? { ...x, status: 'error' } : x))
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    Array.from(e.dataTransfer.files).forEach(uploadFile)
  }

  // Auto-summarize documents
  const handleSummarize = async () => {
    if (summarizing || loading) return
    setSummarizing(true)
    const assistantId = Date.now().toString()
    setMessages(m => [...m, { id: assistantId, role: 'assistant', content: '', streaming: true }])

    try {
      const res = await fetch(`${BACKEND_URL}/summarize`, { method: 'POST' })
      if (!res.ok) throw new Error('Summarize failed')
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let accText = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = decoder.decode(value).split('\n')
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const parsed = JSON.parse(line.slice(6))
            if (parsed.type === 'token') {
              accText += parsed.content
              setMessages(m => m.map(x => x.id === assistantId ? { ...x, content: accText } : x))
            }
          } catch { /* skip */ }
        }
      }
      setMessages(m => m.map(x => x.id === assistantId ? { ...x, streaming: false } : x))
    } catch {
      setMessages(m => m.map(x => x.id === assistantId
        ? { ...x, content: 'Could not generate summary. Is the backend running?', streaming: false }
        : x))
    } finally {
      setSummarizing(false)
    }
  }

  // Send message
  const handleSend = async (overrideInput?: string) => {
    const text = (overrideInput ?? input).trim()
    if (!text || loading) return

    // Build history from current messages (exclude the greeting / streaming ones)
    const history = messages
      .filter(m => m.content && !m.streaming)
      .map(m => ({ role: m.role, content: m.content }))

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text }
    setMessages(m => [...m, userMsg])
    setInput('')
    setLoading(true)

    const assistantId = (Date.now() + 1).toString()
    setMessages(m => [...m, { id: assistantId, role: 'assistant', content: '', streaming: true }])

    try {
      const res = await fetch(`${BACKEND_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, session_id: sessionId.current, mode, history }),
      })
      if (!res.ok) throw new Error('API error')

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let accText = ''
      let sources: Source[] = []

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = decoder.decode(value).split('\n')
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const parsed = JSON.parse(line.slice(6))
            if (parsed.type === 'token') {
              accText += parsed.content
              setMessages(m => m.map(x => x.id === assistantId ? { ...x, content: accText } : x))
            } else if (parsed.type === 'sources') {
              sources = parsed.content
            }
          } catch { /* skip */ }
        }
      }

      setMessages(m => m.map(x =>
        x.id === assistantId ? { ...x, content: accText, sources, streaming: false } : x
      ))
    } catch {
      const errorMsg = mode === 'rag' && files.length === 0
        ? 'No documents uploaded yet. Upload a PDF or TXT file first.'
        : 'Backend not connected. Run: cd backend && uvicorn main:app --reload'
      setMessages(m => m.map(x =>
        x.id === assistantId ? { ...x, content: errorMsg, streaming: false } : x
      ))
    } finally {
      setLoading(false)
    }
  }

  // Export chat as markdown
  const exportChat = () => {
    const md = [`# Chat Export — ${currentMode.label}\n`]
    messages.forEach(m => {
      if (!m.content) return
      md.push(`## ${m.role === 'user' ? 'You' : 'AI'}\n\n${m.content}\n`)
    })
    const blob = new Blob([md.join('\n---\n\n')], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-${Date.now()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Clear chat
  const clearChat = () => {
    setMessages([{ id: Date.now().toString(), role: 'assistant', content: MODE_GREETINGS[mode] }])
    setSuggestedQuestions([])
  }

  return (
    <section id="rag" data-section="rag" className="w-full py-20">
      <div className="section-container">
        <motion.div
          className="section-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="section-title">AI Assistant</h2>
          <p className="section-subtitle">
            Four modes — Document Q&A, General Chat, Code Assistant, Web Search
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-3xl overflow-hidden"
          style={{ border: '1px solid var(--border)', background: 'var(--card-bg)', maxWidth: 860, margin: '0 auto' }}
        >
          {/* ── Mode tabs ── */}
          <div className="flex items-center gap-1 p-3 overflow-x-auto" style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
            {MODES.map(m => {
              const Icon = m.icon
              const active = mode === m.id
              return (
                <motion.button
                  key={m.id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => switchMode(m.id)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200"
                  style={{
                    background: active ? `${m.color}22` : 'transparent',
                    border: `1px solid ${active ? m.color : 'transparent'}`,
                    color: active ? m.color : 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                  title={m.desc}
                >
                  <Icon size={13} />
                  {m.label}
                </motion.button>
              )
            })}

            {/* Spacer + utility buttons */}
            <div className="flex-1" />
            <div className="flex gap-1">
              {mode === 'rag' && files.some(f => f.status === 'ready') && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSummarize}
                  disabled={summarizing || loading}
                  title="Auto-summarize documents"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                  style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card-bg)', cursor: 'pointer' }}
                >
                  {summarizing ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                  Summarize
                </motion.button>
              )}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={exportChat}
                title="Export chat as markdown"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs"
                style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card-bg)', cursor: 'pointer' }}
              >
                <Download size={11} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={clearChat}
                title="Clear conversation"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs"
                style={{ border: '1px solid var(--border)', color: 'var(--text-muted)', background: 'var(--card-bg)', cursor: 'pointer' }}
              >
                <Trash2 size={11} />
              </motion.button>
            </div>
          </div>

          {/* ── Document upload (rag mode only) ── */}
          <AnimatePresence>
            {mode === 'rag' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div
                  className="p-4 transition-all duration-200"
                  style={{ borderBottom: '1px solid var(--border)', background: dragOver ? 'rgba(99,102,241,0.05)' : 'var(--bg)' }}
                  onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                >
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Documents</p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                      style={{ background: `linear-gradient(135deg,${currentMode.color},${currentMode.color}aa)` }}
                    >
                      <Upload size={12} /> Upload
                    </motion.button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.txt,.md"
                      multiple
                      className="hidden"
                      onChange={e => Array.from(e.target.files || []).forEach(uploadFile)}
                    />
                  </div>

                  {files.length === 0 ? (
                    <div className="text-center py-4 rounded-xl"
                      style={{ border: `2px dashed ${dragOver ? 'rgba(99,102,241,0.5)' : 'var(--border)'}` }}>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Drop PDF or TXT files here, or click Upload
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {files.map(f => (
                        <motion.div
                          key={f.name}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
                          style={{
                            border: `1px solid ${f.status === 'error' ? 'rgba(239,68,68,0.3)' : f.status === 'ready' ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`,
                            background: f.status === 'error' ? 'rgba(239,68,68,0.08)' : f.status === 'ready' ? 'rgba(34,197,94,0.08)' : 'var(--card-bg)',
                            color: 'var(--text)',
                          }}
                        >
                          {f.status === 'uploading' ? <Loader2 size={10} className="animate-spin" /> : <FileText size={10} />}
                          {f.name}
                          <button onClick={() => setFiles(fs => fs.filter(x => x.name !== f.name))}
                            className="ml-1 opacity-50 hover:opacity-100" aria-label="Remove file">
                            <X size={10} />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Suggested questions */}
                <AnimatePresence>
                  {(suggestedQuestions.length > 0 || fetchingSuggestions) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-4 py-3"
                      style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles size={12} style={{ color: currentMode.color }} />
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                          Suggested questions
                        </span>
                        {fetchingSuggestions && <Loader2 size={10} className="animate-spin" style={{ color: 'var(--text-muted)' }} />}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {suggestedQuestions.map((q, i) => (
                          <motion.button
                            key={i}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.07 }}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => handleSend(q)}
                            disabled={loading}
                            className="text-xs px-3 py-1.5 rounded-lg text-left transition-all"
                            style={{
                              border: `1px solid ${currentMode.color}44`,
                              background: `${currentMode.color}11`,
                              color: 'var(--text)',
                              cursor: 'pointer',
                              maxWidth: 280,
                            }}
                          >
                            {q}
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Messages ── */}
          <div className="p-4 space-y-4 overflow-y-auto" style={{ minHeight: 320, maxHeight: 500 }}>
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} modeColor={currentMode.color} />
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* ── Input ── */}
          <div className="p-4" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
                }}
                placeholder={currentMode.placeholder}
                rows={1}
                className="flex-1 px-4 py-3 rounded-xl text-sm resize-none"
                style={{
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  outline: 'none',
                  lineHeight: '1.5',
                  maxHeight: 120,
                  overflowY: 'auto',
                }}
                disabled={loading}
              />
              <motion.button
                onClick={() => handleSend()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={loading || !input.trim()}
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white disabled:opacity-50 self-end"
                style={{ background: `linear-gradient(135deg,${currentMode.color},${currentMode.color}bb)` }}
                aria-label="Send"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </motion.button>
            </div>

            {/* Mode badge + hint */}
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-1.5">
                {(() => { const Icon = currentMode.icon; return <Icon size={11} style={{ color: currentMode.color }} /> })()}
                <span className="text-xs font-semibold" style={{ color: currentMode.color }}>{currentMode.label}</span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>· {currentMode.desc}</span>
              </div>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Shift+Enter for newline</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
