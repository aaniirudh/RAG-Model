import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Upload, FileText, X, Loader2, ChevronDown,
  Sparkles, Moon, Sun,
  MessageSquare, Code2, Globe, BookOpen, Trash2,
  LogOut, PanelLeft, Plus, ExternalLink,
} from 'lucide-react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import IntroScreen from './components/IntroScreen'
import CustomCursor from './components/CustomCursor'
import LandscapeCanvas from './components/LandscapeCanvas'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

// ─── Types ────────────────────────────────────────────────────────────────────

type ChatMode = 'chat' | 'rag' | 'code' | 'search'

interface Source { text: string; score: number; file: string }
interface WebLink { url: string; title: string }
interface Message {
  id: string; role: 'user' | 'assistant'; content: string
  sources?: Source[]; links?: WebLink[]; streaming?: boolean
}
interface UploadedFile { name: string; status: 'uploading' | 'ready' | 'error' }

// ─── Mode config ──────────────────────────────────────────────────────────────

const MODES: {
  id: ChatMode; label: string; icon: React.ElementType
  color: string; desc: string; placeholder: string
}[] = [
  { id: 'chat',   label: 'General Chat',   icon: MessageSquare, color: '#db2777', desc: 'Chat about anything',               placeholder: 'Ask me anything…' },
  { id: 'rag',    label: 'Document Q&A',   icon: BookOpen,      color: '#4f52b8', desc: 'Ask about uploaded documents',      placeholder: 'Ask about your documents…' },
  { id: 'code',   label: 'Code Assistant', icon: Code2,         color: '#16a34a', desc: 'Coding help with syntax highlighting', placeholder: 'Paste code or ask a question…' },
  { id: 'search', label: 'Web Search',     icon: Globe,         color: '#b45309', desc: 'Search the live web',               placeholder: 'Search anything…' },
]

const GREETINGS: Record<ChatMode, string> = {
  chat:   "Hi! Ask me anything — explain concepts, brainstorm, write content.",
  rag:    "Upload a PDF or TXT and I'll answer questions, citing exact passages.",
  code:   "Paste code, ask a question, or request an implementation — I'll reply with syntax-highlighted code.",
  search: "I'm connected to live web search. Ask about current events, prices, or anything that needs fresh data.",
}

function makeGreeting(mode: ChatMode): Message {
  return { id: `g-${mode}`, role: 'assistant', content: GREETINGS[mode] }
}

// ─── Utilities ────────────────────────────────────────────────────────────────


// ─── Auth Modal ───────────────────────────────────────────────────────────────

// ─── Password strength ────────────────────────────────────────────────────────

function pwStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  let s = 0
  if (pw.length >= 8)          s++
  if (/[A-Z]/.test(pw))        s++
  if (/[0-9]/.test(pw))        s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return s as 0 | 1 | 2 | 3 | 4
}

const PW_COLORS = ['#dc2626', '#ea580c', '#ca8a04', '#16a34a']
const PW_LABELS = ['Weak', 'Fair', 'Good', 'Strong']

function PasswordStrength({ password }: { password: string }) {
  const s = pwStrength(password)
  if (!password.length) return null
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: 'flex', gap: 4 }}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{
            flex:1, height:3, borderRadius:2,
            background: i <= s ? PW_COLORS[s-1] : 'rgba(128,128,128,0.18)',
            transition: 'background 0.25s',
          }} />
        ))}
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', marginTop:5 }}>
        <span style={{ fontSize:10, fontFamily:"'Syne',sans-serif", color: s > 0 ? PW_COLORS[s-1] : 'var(--text-muted)', fontWeight:600 }}>
          {s > 0 ? PW_LABELS[s-1] : ''}
        </span>
        <span style={{ fontSize:10, fontFamily:"'Syne',sans-serif", color:'var(--text-muted)' }}>
          {s < 4 && '8+ chars · uppercase · number · symbol'}
        </span>
      </div>
    </div>
  )
}

// ─── Auth Modal ───────────────────────────────────────────────────────────────

function AuthModal({ onClose }: { onClose: () => void }) {
  const { login, register } = useAuth()
  const { theme } = useTheme()
  const dark = theme === 'dark'
  const [tab, setTab]           = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [registered, setRegistered] = useState(false)

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.7rem 0.9rem',
    borderRadius: 10, fontSize: 14,
    fontFamily: "'Syne', sans-serif",
    background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(28,26,23,0.04)',
    color: 'var(--text)', outline: 'none',
    boxShadow: `inset 0 0 0 1px ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(28,26,23,0.1)'}`,
    border: 'none',
    transition: 'box-shadow 0.2s',
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      if (tab === 'register') {
        if (pwStrength(password) < 3) {
          setError('Password must be 8+ characters and include an uppercase letter, a number, and a special character.')
          setLoading(false)
          return
        }
        await register(username, email, password)
        setRegistered(true)
      } else {
        await login(email, password)
        onClose()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally { setLoading(false) }
  }

  const modalCard = (
    <motion.div
      initial={{ scale: 0.94, opacity: 0, y: 24 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.94, opacity: 0 }}
      transition={{ type: 'spring', damping: 26, stiffness: 340 }}
      onClick={e => e.stopPropagation()}
      style={{
        width: '100%', maxWidth: 380,
        background: dark ? '#1c1a16' : '#faf7f2',
        borderRadius: 20, padding: '2rem',
        boxShadow: dark
          ? '0 32px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)'
          : '0 32px 80px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.8)',
      }}
    >
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.5rem' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
          <div style={{ width:26, height:26, borderRadius:8, background:'linear-gradient(135deg,#4f52b8,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Sparkles size={12} color="white" />
          </div>
          <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:22, fontWeight:400, color:'var(--text)', letterSpacing:'-0.01em' }}>
            arvynsigma
          </span>
        </div>
        <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', opacity:0.45, color:'var(--text)', padding:4 }}>
          <X size={16} />
        </button>
      </div>

      {registered ? (
        /* ── Post-registration success ── */
        <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} style={{ textAlign:'center', padding:'0.5rem 0 1rem' }}>
          <div style={{ width:52, height:52, borderRadius:'50%', background:'rgba(22,163,74,0.12)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1rem' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:22, fontWeight:400, color:'var(--text)', margin:'0 0 0.5rem' }}>Check your email</h3>
          <p style={{ fontSize:13, fontFamily:"'Syne',sans-serif", color:'var(--text-muted)', lineHeight:1.6, margin:'0 0 1.5rem' }}>
            We sent a confirmation link to <strong style={{ color:'var(--text)' }}>{email}</strong>. Click it to activate your account.
          </p>
          <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }} onClick={onClose}
            style={{
              width:'100%', padding:'0.8rem', borderRadius:12, fontSize:14,
              fontFamily:"'Syne',sans-serif", fontWeight:700, color:'white',
              background:'linear-gradient(135deg,#4f52b8,#7c3aed)',
              border:'none', cursor:'pointer',
              boxShadow:'0 4px 16px rgba(79,82,184,0.25)',
            }}>
            Got it
          </motion.button>
        </motion.div>
      ) : (
        <>
          {/* Tabs */}
          <div style={{ display:'flex', background: dark?'rgba(255,255,255,0.05)':'rgba(28,26,23,0.06)', borderRadius:10, padding:3, marginBottom:'1.25rem' }}>
            {(['login','register'] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError('') }}
                style={{
                  flex:1, padding:'0.5rem', borderRadius:8, fontSize:13,
                  fontFamily:"'Syne',sans-serif", fontWeight:600,
                  border:'none', cursor:'pointer', transition:'all 0.18s',
                  background: tab===t ? (dark?'rgba(255,255,255,0.08)':'rgba(255,255,255,0.85)') : 'transparent',
                  color: tab===t ? 'var(--text)' : 'var(--text-muted)',
                  boxShadow: tab===t ? '0 1px 4px rgba(0,0,0,0.12)' : 'none',
                }}>
                {t === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {tab === 'register' && (
              <div>
                <label style={{ display:'block', fontSize:11, fontFamily:"'Syne',sans-serif", fontWeight:600, color:'var(--text-muted)', marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' }}>Username</label>
                <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="your_username" required style={inputStyle} />
              </div>
            )}

            <div>
              <label style={{ display:'block', fontSize:11, fontFamily:"'Syne',sans-serif", fontWeight:600, color:'var(--text-muted)', marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' }}>Email</label>
              <input value={email} onChange={e=>setEmail(e.target.value)} type="email" placeholder="you@example.com" required style={inputStyle} />
            </div>

            <div>
              <label style={{ display:'block', fontSize:11, fontFamily:"'Syne',sans-serif", fontWeight:600, color:'var(--text-muted)', marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' }}>Password</label>
              <input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="••••••••" required minLength={8} style={inputStyle} />
              {tab === 'register' && <PasswordStrength password={password} />}
            </div>

            {error && (
              <motion.p initial={{ opacity:0, y:-4 }} animate={{ opacity:1, y:0 }}
                style={{ margin:0, fontSize:12, fontFamily:"'Syne',sans-serif", color:'#dc2626', background:'rgba(220,38,38,0.08)', borderRadius:8, padding:'0.5rem 0.75rem' }}>
                {error}
              </motion.p>
            )}

            <motion.button type="submit" disabled={loading}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              style={{
                marginTop:4, padding:'0.8rem', borderRadius:12, fontSize:14,
                fontFamily:"'Syne',sans-serif", fontWeight:700, color:'white',
                background:'linear-gradient(135deg,#4f52b8,#7c3aed)',
                border:'none', cursor:loading?'default':'pointer',
                boxShadow:'0 4px 16px rgba(79,82,184,0.25)',
                opacity: loading ? 0.6 : 1,
              }}>
              {loading ? <Loader2 size={16} style={{ animation:'spin 1s linear infinite', display:'inline-block' }} /> : tab==='login' ? 'Sign in' : 'Create account'}
            </motion.button>
          </form>
        </>
      )}
    </motion.div>
  )

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backdropFilter: 'blur(16px)', background: dark ? 'rgba(10,9,8,0.7)' : 'rgba(200,190,180,0.55)' }}
      onClick={onClose}
    >
      {modalCard}
    </motion.div>
  )
}

// ─── ConfidenceArc ────────────────────────────────────────────────────────────

function ConfidenceArc({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score))
  const r = 22, cx = 28, cy = 28, circ = 2 * Math.PI * r
  const color = pct >= 80 ? '#16a34a' : pct >= 60 ? '#b45309' : '#dc2626'
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(99,102,241,0.1)" strokeWidth="3" />
        <motion.circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="3"
          strokeLinecap="round" strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ*(1-pct/100) }}
          transition={{ duration:0.9, ease:'easeOut' }}
          transform={`rotate(-90 ${cx} ${cy})`} />
        <text x={cx} y={cy+1} textAnchor="middle" dominantBaseline="middle"
          fill={color} fontSize="9" fontWeight="700">{pct}%</text>
      </svg>
      <p style={{ fontSize:9, color:'var(--text-muted)', margin:0 }}>confidence</p>
    </div>
  )
}

// ─── Markdown renderer ───────────────────────────────────────────────────────

function renderInline(text: string, dark: boolean): React.ReactNode {
  const parts = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\n]+\))/g)
  return parts.map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4)
      return <strong key={i} style={{ fontWeight:700, color:'var(--text)' }}>{seg.slice(2,-2)}</strong>
    if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2)
      return <em key={i}>{seg.slice(1,-1)}</em>
    if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2)
      return <code key={i} style={{ fontFamily:'monospace', fontSize:'0.82em', background:dark?'rgba(99,102,241,0.14)':'rgba(99,102,241,0.09)', color:'#6366f1', padding:'0.15em 0.42em', borderRadius:4 }}>{seg.slice(1,-1)}</code>
    const lm = seg.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (lm)
      return <a key={i} href={lm[2]} target="_blank" rel="noopener noreferrer" style={{ color:'#4f52b8', textDecoration:'underline', textDecorationColor:'rgba(79,82,184,0.35)', textUnderlineOffset:2 }}>{lm[1]}</a>
    return seg
  })
}

function renderBlocks(text: string, dark: boolean): React.ReactNode[] {
  const lines = text.split('\n')
  const out: React.ReactNode[] = []
  let i = 0

  const isSpecial = (l: string) => {
    const t = l.trim()
    return /^#{1,3}\s/.test(t) || /^\s*[-*+]\s/.test(t) || /^\s*\d+\.\s/.test(t) ||
           t.startsWith('> ') || /^(-{3,}|\*{3,}|_{3,})$/.test(t)
  }

  while (i < lines.length) {
    const raw = lines[i]
    const t   = raw.trim()

    if (!t) { i++; continue }

    // Heading
    const hm = t.match(/^(#{1,3})\s+(.+)$/)
    if (hm) {
      const lvl = hm[1].length
      const sz  = ['1.1em', '1.0em', '0.95em'][lvl - 1]
      out.push(
        <div key={i} style={{ fontSize:sz, fontWeight:700, fontFamily:"'Syne',sans-serif", color:'var(--text)', marginTop: lvl===1?'0.85rem':'0.55rem', marginBottom:'0.15rem', letterSpacing:lvl===1?'-0.015em':'normal', lineHeight:1.3 }}>
          {renderInline(hm[2], dark)}
        </div>
      )
      i++; continue
    }

    // HR
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      out.push(<div key={i} style={{ height:1, background:'var(--border)', margin:'0.5rem 0', opacity:0.45 }} />)
      i++; continue
    }

    // Blockquote
    if (t.startsWith('> ')) {
      const qlines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        qlines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      out.push(
        <div key={`bq-${i}`} style={{ borderLeft:`2px solid ${dark?'rgba(255,255,255,0.16)':'rgba(0,0,0,0.16)'}`, paddingLeft:'0.8rem', color:'var(--text-muted)', fontStyle:'italic', margin:'0.2rem 0' }}>
          {qlines.map((ql, j) => <p key={j} style={{ margin:0, lineHeight:1.65, fontSize:13.5 }}>{renderInline(ql, dark)}</p>)}
        </div>
      )
      continue
    }

    // Bullet list
    if (/^\s*[-*+]\s+/.test(raw)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''))
        i++
      }
      out.push(
        <ul key={`ul-${i}`} style={{ margin:'0.15rem 0', paddingLeft:'1.2rem', display:'flex', flexDirection:'column', gap:'0.18rem', listStyleType:'disc' }}>
          {items.map((item, j) => (
            <li key={j} style={{ fontSize:14, lineHeight:1.65, color:'var(--text)', paddingLeft:'0.1rem' }}>
              {renderInline(item, dark)}
            </li>
          ))}
        </ul>
      )
      continue
    }

    // Numbered list
    if (/^\s*\d+\.\s+/.test(raw)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      out.push(
        <ol key={`ol-${i}`} style={{ margin:'0.15rem 0', paddingLeft:'1.25rem', display:'flex', flexDirection:'column', gap:'0.18rem', listStyleType:'decimal' }}>
          {items.map((item, j) => (
            <li key={j} style={{ fontSize:14, lineHeight:1.65, color:'var(--text)', paddingLeft:'0.1rem' }}>
              {renderInline(item, dark)}
            </li>
          ))}
        </ol>
      )
      continue
    }

    // Paragraph: collect consecutive non-special, non-empty lines
    const plines: string[] = []
    while (i < lines.length && lines[i].trim() !== '' && !isSpecial(lines[i])) {
      plines.push(lines[i])
      i++
    }
    if (plines.length > 0) {
      out.push(
        <p key={`p-${i}`} style={{ margin:0, fontSize:14, lineHeight:1.72, color:'var(--text)' }}>
          {renderInline(plines.join('\n'), dark)}
        </p>
      )
    }
  }

  return out
}

function MessageContent({ content, dark }: { content: string; dark: boolean }) {
  const segments = content.split(/(```[\w]*\n[\s\S]*?```)/g)
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'0.45rem' }}>
      {segments.map((seg, idx) => {
        const cm = seg.match(/^```([\w]*)\n([\s\S]*?)```$/)
        if (cm) {
          const lang = cm[1] || 'text'
          const code = cm[2].trimEnd()
          return (
            <div key={idx} style={{ borderRadius:10, overflow:'hidden', fontSize:12.5 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.4rem 0.75rem', background: dark ? '#1a1917' : '#f0ece6' }}>
                <span style={{ fontFamily:'monospace', fontSize:11, color:'var(--text-muted)' }}>{lang||'code'}</span>
                <button onClick={() => navigator.clipboard.writeText(code)}
                  style={{ fontSize:10, fontFamily:"'Syne',sans-serif", padding:'0.2rem 0.5rem', borderRadius:5, background:'rgba(99,102,241,0.1)', color:'var(--text-muted)', border:'none', cursor:'pointer' }}>
                  copy
                </button>
              </div>
              <SyntaxHighlighter language={lang} style={dark ? vscDarkPlus : oneLight}
                customStyle={{ margin:0, borderRadius:0, padding:'0.75rem 1rem', fontSize:12.5, background: dark?'#13120f':'#f9f6f0' }}
                wrapLongLines>
                {code}
              </SyntaxHighlighter>
            </div>
          )
        }
        if (!seg.trim()) return null
        return <>{renderBlocks(seg, dark)}</>
      })}
    </div>
  )
}

// ─── MessageBubble ────────────────────────────────────────────────────────────

function MessageBubble({ message, color, dark }: { message: Message; color: string; dark: boolean }) {
  const [srcOpen,   setSrcOpen]   = useState(false)
  const [linksOpen, setLinksOpen] = useState(true)
  const avgScore = message.sources?.length
    ? Math.round(message.sources.reduce((s,x)=>s+x.score,0)/message.sources.length*100) : 0

  if (message.role === 'user') {
    return (
      <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} style={{ display:'flex', justifyContent:'flex-end' }}>
        <div style={{
          maxWidth:'72%', padding:'0.75rem 1rem', borderRadius:'18px 18px 4px 18px',
          fontSize:14, lineHeight:1.6, whiteSpace:'pre-wrap',
          background: `linear-gradient(135deg,${color},${color}cc)`, color:'white',
          boxShadow:`0 4px 16px ${color}30`,
        }}>
          {message.content}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} style={{ display:'flex', gap:'0.6rem', alignItems:'flex-start' }}>
      <div style={{
        width:28, height:28, borderRadius:'50%', flexShrink:0, marginTop:2,
        background:'linear-gradient(135deg,#4f52b8,#7c3aed)',
        display:'flex', alignItems:'center', justifyContent:'center',
      }}>
        <Sparkles size={12} color="white" />
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{
          padding:'0.75rem 1rem', fontSize:14, lineHeight:1.65,
          borderRadius:'4px 18px 18px 18px',
          background:'var(--card-bg)',
          boxShadow: dark ? '0 2px 12px rgba(0,0,0,0.35)' : '0 2px 12px rgba(0,0,0,0.07)',
          color:'var(--text)',
        }}>
          <MessageContent content={message.content} dark={dark} />
          {message.streaming && <span className="streaming-cursor" />}
        </div>

        {/* ── Web search sources ── */}
        {!message.streaming && message.links && message.links.length > 0 && (
          <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }} style={{ marginTop:10 }}>
            {/* Section label + toggle */}
            <button onClick={() => setLinksOpen(o=>!o)}
              style={{ display:'flex', alignItems:'center', gap:5, background:'none', border:'none', cursor:'pointer', padding:0, marginBottom:7 }}>
              <Globe size={10} color="var(--text-muted)" />
              <span style={{ fontSize:10, fontFamily:"'Syne',sans-serif", fontWeight:700, color:'var(--text-muted)', letterSpacing:'0.08em', textTransform:'uppercase' }}>
                Sources
              </span>
              <motion.span animate={{ rotate: linksOpen ? 180 : 0 }} transition={{ duration:0.2 }} style={{ color:'var(--text-muted)', display:'flex', marginLeft:1 }}>
                <ChevronDown size={9} />
              </motion.span>
            </button>

            <AnimatePresence>
              {linksOpen && (
                <motion.div
                  initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
                  exit={{ height:0, opacity:0 }} transition={{ duration:0.2, ease:'easeInOut' }}
                  style={{ overflow:'hidden' }}
                >
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(192px, 1fr))', gap:5 }}>
                    {message.links.map((link, i) => {
                      let hostname = link.url
                      try { hostname = new URL(link.url).hostname.replace(/^www\./, '') } catch {}
                      return (
                        <motion.a
                          key={i}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.04 }}
                          whileHover={{ y:-1 }}
                          style={{
                            display:'flex', alignItems:'center', gap:8,
                            padding:'0.5rem 0.6rem', borderRadius:10, textDecoration:'none',
                            background: dark?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.03)',
                            boxShadow: dark?'inset 0 0 0 1px rgba(255,255,255,0.07)':'inset 0 0 0 1px rgba(0,0,0,0.07)',
                            transition:'box-shadow 0.15s',
                          }}
                          onMouseEnter={e => (e.currentTarget.style.boxShadow = dark?'inset 0 0 0 1px rgba(255,255,255,0.14), 0 4px 14px rgba(0,0,0,0.18)':'inset 0 0 0 1px rgba(0,0,0,0.13), 0 4px 14px rgba(0,0,0,0.07)')}
                          onMouseLeave={e => (e.currentTarget.style.boxShadow = dark?'inset 0 0 0 1px rgba(255,255,255,0.07)':'inset 0 0 0 1px rgba(0,0,0,0.07)')}
                        >
                          {/* Citation number */}
                          <span style={{ fontSize:9, fontFamily:"'Syne',sans-serif", fontWeight:700, color:'var(--text-muted)', width:11, textAlign:'center', flexShrink:0, lineHeight:1 }}>
                            {i+1}
                          </span>
                          {/* Favicon */}
                          <div style={{ width:18, height:18, borderRadius:4, flexShrink:0, overflow:'hidden', background:'var(--bg-2)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                            <img
                              src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=32`}
                              alt="" width={13} height={13}
                              onError={e => { (e.currentTarget as HTMLImageElement).style.display='none' }}
                            />
                          </div>
                          {/* Title + domain */}
                          <div style={{ flex:1, minWidth:0 }}>
                            <p style={{ margin:0, fontSize:11.5, fontWeight:600, fontFamily:"'Syne',sans-serif", color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', lineHeight:1.3, marginBottom:1 }}>
                              {link.title}
                            </p>
                            <p style={{ margin:0, fontSize:9.5, fontFamily:"'Inter',sans-serif", color:'var(--text-muted)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', lineHeight:1 }}>
                              {hostname}
                            </p>
                          </div>
                          <ExternalLink size={10} style={{ flexShrink:0, color:'var(--text-muted)', opacity:0.45 }} />
                        </motion.a>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ── RAG document sources ── */}
        {!message.streaming && message.sources && message.sources.length > 0 && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} style={{ marginTop:6, display:'flex', alignItems:'center', gap:10 }}>
            <button onClick={() => setSrcOpen(o=>!o)}
              style={{
                display:'flex', alignItems:'center', gap:5, fontSize:11,
                fontFamily:"'Syne',sans-serif", padding:'0.3rem 0.65rem', borderRadius:8,
                background:'var(--bg-2)', color:'var(--text-muted)', border:'none', cursor:'pointer',
                boxShadow: dark?'inset 0 0 0 1px rgba(255,255,255,0.06)':'inset 0 0 0 1px rgba(0,0,0,0.07)',
              }}>
              <FileText size={10} />
              {message.sources.length} source{message.sources.length>1?'s':''}
              <motion.span animate={{ rotate: srcOpen ? 180 : 0 }} transition={{ duration:0.2 }}>
                <ChevronDown size={10} />
              </motion.span>
            </button>
            <ConfidenceArc score={avgScore} />
          </motion.div>
        )}

        <AnimatePresence>
          {srcOpen && message.sources && (
            <motion.div initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
              exit={{ height:0, opacity:0 }} style={{ overflow:'hidden', marginTop:6, display:'flex', flexDirection:'column', gap:6 }}>
              {message.sources.map((s,i) => (
                <motion.div key={i} initial={{ opacity:0, x:-6 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.05 }}
                  style={{
                    borderRadius:10, padding:'0.6rem 0.75rem',
                    background:'var(--bg-2)',
                    boxShadow: dark?'inset 0 0 0 1px rgba(255,255,255,0.05)':'inset 0 0 0 1px rgba(0,0,0,0.06)',
                  }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, alignItems:'center' }}>
                    <span style={{ fontSize:11, fontWeight:600, color:'var(--text)', truncate:true }}>{s.file}</span>
                    <span style={{ fontSize:10, fontWeight:700, padding:'0.15rem 0.4rem', borderRadius:6, background:'rgba(79,82,184,0.1)', color:'#4f52b8' }}>{Math.round(s.score*100)}%</span>
                  </div>
                  <div style={{ height:2, borderRadius:1, background:'var(--border)', marginBottom:6 }}>
                    <motion.div style={{ height:'100%', borderRadius:1, background:`linear-gradient(90deg,#4f52b8,#7c3aed)` }}
                      initial={{ width:0 }} animate={{ width:`${s.score*100}%` }} transition={{ duration:0.7 }} />
                  </div>
                  <p style={{ fontSize:11, lineHeight:1.5, color:'var(--text-muted)', margin:0, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{s.text}</p>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({
  mode, setMode, msgMap, clearMode, open, onClose, onNewChat, onHome, dark,
}: {
  mode: ChatMode
  setMode: (m: ChatMode) => void
  msgMap: Record<ChatMode, Message[]>
  clearMode: (m: ChatMode) => void
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onHome: () => void
  dark: boolean
}) {
  const [expanded, setExpanded] = useState<ChatMode | null>(null)

  // Auto-expand active mode's history
  useEffect(() => { setExpanded(mode) }, [mode])

  return (
    <>
      {/* Backdrop on mobile */}
      <AnimatePresence>
        {open && (
          <motion.div key="backdrop" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            onClick={onClose}
            style={{ position:'fixed', inset:0, zIndex:20, background:'rgba(0,0,0,0.4)', backdropFilter:'blur(4px)' }}
            className="lg:hidden" />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: open ? 0 : '-100%' }}
        transition={{ type:'spring', damping:30, stiffness:320 }}
        style={{
          position:'fixed', top:0, left:0, bottom:0, width:256, zIndex:30,
          background:'var(--sidebar)',
          boxShadow: open ? (dark ? '4px 0 32px rgba(0,0,0,0.5)' : '4px 0 32px rgba(0,0,0,0.1)') : 'none',
          display:'flex', flexDirection:'column',
        }}
      >
        {/* Header */}
        <div style={{ padding:'1.1rem 1rem 0.75rem', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <motion.button
            whileHover={{ opacity: 0.75 }} whileTap={{ scale: 0.95 }}
            onClick={() => { onHome(); onClose() }}
            style={{ display:'flex', alignItems:'center', gap:'0.5rem', background:'none', border:'none', cursor:'pointer', padding:0 }}
            title="Back to home"
          >
            <div style={{ width:24, height:24, borderRadius:7, background:'linear-gradient(135deg,#4f52b8,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Sparkles size={11} color="white" />
            </div>
            <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:18, fontWeight:400, color:'var(--text)' }}>arvynsigma</span>
          </motion.button>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', opacity:0.4, color:'var(--text)', padding:4 }}>
            <PanelLeft size={15} />
          </button>
        </div>

        {/* New chat */}
        <div style={{ padding:'0.5rem 0.75rem', flexShrink:0 }}>
          <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }} onClick={onNewChat}
            style={{
              width:'100%', display:'flex', alignItems:'center', gap:'0.5rem',
              padding:'0.55rem 0.75rem', borderRadius:10, fontSize:12,
              fontFamily:"'Syne',sans-serif", fontWeight:600, color:'var(--text-muted)',
              background: dark ? 'rgba(255,255,255,0.05)' : 'rgba(28,26,23,0.05)',
              border:'none', cursor:'pointer',
              boxShadow: dark ? 'inset 0 0 0 1px rgba(255,255,255,0.06)' : 'inset 0 0 0 1px rgba(0,0,0,0.07)',
            }}>
            <Plus size={13} /> New conversation
          </motion.button>
        </div>

        {/* Section label */}
        <p style={{ fontSize:10, fontFamily:"'Syne',sans-serif", fontWeight:600, letterSpacing:'0.1em', textTransform:'uppercase', color:'var(--text-muted)', padding:'0.4rem 1rem 0.25rem', margin:0, flexShrink:0 }}>
          Chat History
        </p>

        {/* Mode sections — each with its own history */}
        <div style={{ flex:1, overflowY:'auto', padding:'0 0.75rem 0.5rem' }}>
          {MODES.map(m => {
            const Icon = m.icon
            const msgs = msgMap[m.id]
            const userMsgs = msgs.filter(x => x.role === 'user' && x.content)
            const active = mode === m.id
            const isExpanded = expanded === m.id

            return (
              <div key={m.id} style={{ marginBottom: 4 }}>
                {/* Mode header row */}
                <motion.button
                  whileHover={{ scale:1.005 }}
                  whileTap={{ scale:0.99 }}
                  onClick={() => {
                    setMode(m.id)
                    setExpanded(isExpanded ? null : m.id)
                  }}
                  style={{
                    width:'100%', textAlign:'left', display:'flex', alignItems:'center', gap:7,
                    padding:'0.55rem 0.65rem', borderRadius:10,
                    background: active ? (dark?'rgba(79,82,184,0.15)':'rgba(79,82,184,0.1)') : 'transparent',
                    border:'none', cursor:'pointer',
                    boxShadow: active ? `inset 0 0 0 1px ${m.color}33` : 'none',
                    transition:'all 0.15s',
                  }}
                >
                  <div style={{ width:22, height:22, borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, background: active ? `${m.color}22` : (dark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.05)') }}>
                    <Icon size={11} color={active ? m.color : 'var(--text-muted)'} />
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <span style={{ fontSize:12, fontFamily:"'Syne',sans-serif", fontWeight:600, color: active ? m.color : 'var(--text)', display:'block' }}>
                      {m.label}
                    </span>
                    {!isExpanded && userMsgs.length === 0 && (
                      <span style={{ fontSize:10.5, color:'var(--text-muted)', fontFamily:"'Inter',sans-serif", fontStyle:'italic' }}>
                        No messages yet
                      </span>
                    )}
                    {!isExpanded && userMsgs.length > 0 && (
                      <span style={{ fontSize:10.5, color:'var(--text-muted)', fontFamily:"'Inter',sans-serif", overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', display:'block' }}>
                        {userMsgs[userMsgs.length - 1].content}
                      </span>
                    )}
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:5, flexShrink:0 }}>
                    {userMsgs.length > 0 && (
                      <span style={{ fontSize:9.5, fontFamily:"'Syne',sans-serif", fontWeight:700, padding:'0.1rem 0.35rem', borderRadius:5, background:`${m.color}18`, color:m.color }}>
                        {userMsgs.length}
                      </span>
                    )}
                    <motion.span
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      style={{ color:'var(--text-muted)', display:'flex' }}
                    >
                      <ChevronDown size={11} />
                    </motion.span>
                  </div>
                </motion.button>

                {/* Expanded conversation history */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      key={`history-${m.id}`}
                      initial={{ height:0, opacity:0 }}
                      animate={{ height:'auto', opacity:1 }}
                      exit={{ height:0, opacity:0 }}
                      transition={{ duration:0.22, ease:'easeInOut' }}
                      style={{ overflow:'hidden' }}
                    >
                      <div style={{ paddingLeft:8, paddingBottom:4, paddingTop:2 }}>
                        {userMsgs.length === 0 ? (
                          <p style={{ margin:0, padding:'0.4rem 0.65rem', fontSize:11, fontFamily:"'Syne',sans-serif", fontStyle:'italic', color:'var(--text-muted)' }}>
                            Start a conversation in {m.label}
                          </p>
                        ) : (
                          <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                            {userMsgs.map((msg, idx) => (
                              <div key={msg.id}
                                style={{
                                  padding:'0.4rem 0.65rem', borderRadius:8, fontSize:11,
                                  fontFamily:"'Inter',sans-serif", color:'var(--text)',
                                  background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)',
                                  display:'flex', alignItems:'flex-start', gap:6,
                                }}
                              >
                                <span style={{ fontSize:9, fontFamily:"'Syne',sans-serif", color:m.color, fontWeight:700, flexShrink:0, marginTop:1 }}>
                                  {idx + 1}
                                </span>
                                <span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', flex:1, lineHeight:1.4, color:'var(--text-muted)' }}>
                                  {msg.content}
                                </span>
                              </div>
                            ))}
                            {/* Clear this section */}
                            <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                              onClick={e => { e.stopPropagation(); clearMode(m.id) }}
                              style={{
                                marginTop:4, display:'flex', alignItems:'center', gap:5,
                                padding:'0.3rem 0.65rem', borderRadius:8, fontSize:10.5,
                                fontFamily:"'Syne',sans-serif", fontWeight:500,
                                color:'var(--text-muted)', background:'transparent', border:'none', cursor:'pointer',
                              }}>
                              <Trash2 size={10} /> Clear history
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        {/* Bottom divider + clear active */}
        <div style={{ padding:'0.75rem', borderTop:`1px solid var(--border)`, flexShrink:0 }}>
          <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
            onClick={() => clearMode(mode)}
            style={{
              width:'100%', display:'flex', alignItems:'center', gap:'0.5rem',
              padding:'0.5rem 0.75rem', borderRadius:10, fontSize:11,
              fontFamily:"'Syne',sans-serif", fontWeight:500,
              color:'var(--text-muted)', background:'transparent', border:'none', cursor:'pointer',
            }}>
            <Trash2 size={11} /> Clear current conversation
          </motion.button>
        </div>
      </motion.aside>
    </>
  )
}

// ─── Main Chat App ────────────────────────────────────────────────────────────

function ChatApp({ onShowAuth, onHome }: { onShowAuth: () => void; onHome: () => void }) {
  const { theme, toggle } = useTheme()
  const { user, logout, authHeader } = useAuth()
  const dark = theme === 'dark'

  const [mode, setMode]       = useState<ChatMode>('chat')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [msgMap, setMsgMap]   = useState<Record<ChatMode, Message[]>>({
    chat:   [makeGreeting('chat')],
    rag:    [makeGreeting('rag')],
    code:   [makeGreeting('code')],
    search: [makeGreeting('search')],
  })
  const [files, setFiles]         = useState<UploadedFile[]>([])
  const [dragOver, setDragOver]   = useState(false)
  const [suggestedQs, setSuggQs]  = useState<string[]>([])
  const [input, setInput]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [memLoaded, setMemLoaded] = useState(false)

  const endRef      = useRef<HTMLDivElement>(null)
  const taRef       = useRef<HTMLTextAreaElement>(null)
  const fileRef     = useRef<HTMLInputElement>(null)
  const sessionId   = useRef(`session_${Date.now()}`)

  const messages    = msgMap[mode]
  const currentMode = MODES.find(m => m.id === mode)!

  // auto-scroll
  useEffect(() => { endRef.current?.scrollIntoView({ behavior:'smooth' }) }, [msgMap, mode])

  // auto-resize textarea
  useEffect(() => {
    const ta = taRef.current; if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'
  }, [input])

  // load memory from backend
  useEffect(() => {
    if (!user || memLoaded) return
    const headers = authHeader()
    const load = async () => {
      const updates: Partial<Record<ChatMode,Message[]>> = {}
      await Promise.all((['chat','rag','code','search'] as ChatMode[]).map(async m => {
        try {
          const res = await fetch(`${BACKEND_URL}/memory/${m}`, { headers })
          if (res.ok) {
            const data = await res.json()
            if (data.messages?.length > 0) updates[m] = data.messages
          }
        } catch { /* ignore */ }
      }))
      if (Object.keys(updates).length) {
        setMsgMap(prev => {
          const next = { ...prev }
          for (const [m, msgs] of Object.entries(updates) as [ChatMode,Message[]][]) next[m] = msgs
          return next
        })
      }
      setMemLoaded(true)
    }
    load()
  }, [user, memLoaded, authHeader])

  useEffect(() => { if (!user) setMemLoaded(false) }, [user])

  const setMessages = useCallback((updater: (prev: Message[]) => Message[]) => {
    setMsgMap(prev => ({ ...prev, [mode]: updater(prev[mode]) }))
  }, [mode])

  const saveMemory = useCallback(async (msgs: Message[]) => {
    if (!user) return
    try {
      await fetch(`${BACKEND_URL}/memory/${mode}`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json', ...authHeader() },
        body: JSON.stringify({ messages: msgs.filter(m=>!m.streaming&&m.content) }),
      })
    } catch { /* ignore */ }
  }, [user, mode, authHeader])

  const uploadFile = async (file: File) => {
    setFiles(f => [...f, { name:file.name, status:'uploading' }])
    try {
      const fd = new FormData(); fd.append('file', file)
      const res = await fetch(`${BACKEND_URL}/documents/upload`, { method:'POST', body:fd })
      if (!res.ok) throw new Error()
      setFiles(f => f.map(x => x.name===file.name ? {...x, status:'ready'} : x))
      // fetch suggestions
      try {
        const sr = await fetch(`${BACKEND_URL}/suggest`)
        if (sr.ok) { const d = await sr.json(); setSuggQs(d.questions||[]) }
      } catch { /* ignore */ }
    } catch {
      setFiles(f => f.map(x => x.name===file.name ? {...x, status:'error'} : x))
    }
  }

  const handleSend = async (override?: string) => {
    const text = (override ?? input).trim()
    if (!text || loading) return

    const history = messages.filter(m=>m.content&&!m.streaming).map(m=>({ role:m.role, content:m.content }))
    const uid = Date.now().toString()
    setMessages(prev => [...prev, { id:uid, role:'user', content:text }])
    setInput('')
    setLoading(true)
    const aid = (Date.now()+1).toString()
    setMessages(prev => [...prev, { id:aid, role:'assistant', content:'', streaming:true }])

    try {
      const res = await fetch(`${BACKEND_URL}/chat`, {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ message:text, session_id:sessionId.current, mode, history }),
      })
      if (!res.ok) throw new Error()
      const reader = res.body!.getReader(); const decoder = new TextDecoder()
      let acc = ''; let sources: Source[] = []; let links: WebLink[] = []
      while (true) {
        const { done, value } = await reader.read(); if (done) break
        for (const line of decoder.decode(value).split('\n')) {
          if (!line.startsWith('data: ')) continue
          try {
            const p = JSON.parse(line.slice(6))
            if (p.type==='token') { acc+=p.content; setMessages(prev => prev.map(x=>x.id===aid?{...x,content:acc}:x)) }
            else if (p.type==='sources') sources=p.content
            else if (p.type==='links')   links=p.content
          } catch { /* skip */ }
        }
      }
      setMessages(prev => {
        const next = prev.map(x => x.id===aid ? {...x,content:acc,sources,links,streaming:false} : x)
        saveMemory(next)
        return next
      })
    } catch {
      const err = mode==='rag'&&files.length===0
        ? 'No documents uploaded yet — upload a file first.'
        : 'Backend not connected. Run: cd backend && uvicorn main:app --reload'
      setMessages(prev => prev.map(x => x.id===aid ? {...x,content:err,streaming:false} : x))
    } finally { setLoading(false) }
  }

  const clearMode = useCallback(async (m?: ChatMode) => {
    const target = m ?? mode
    setMsgMap(prev => ({ ...prev, [target]: [makeGreeting(target)] }))
    if (target === 'rag') setSuggQs([])
    if (user) {
      try { await fetch(`${BACKEND_URL}/memory/${target}`, { method:'DELETE', headers:authHeader() }) }
      catch { /* ignore */ }
    }
  }, [mode, user, authHeader])

  const headerBg = dark ? 'rgba(16,15,13,0.85)' : 'rgba(245,241,236,0.85)'

  return (
    <div style={{ display:'flex', height:'100vh', background:'var(--bg)', overflow:'hidden' }}>

      <Sidebar
        mode={mode} setMode={m => { setMode(m); setInput('') }}
        msgMap={msgMap} clearMode={clearMode}
        open={sidebarOpen} onClose={() => setSidebarOpen(false)}
        onNewChat={() => { clearMode(); setSidebarOpen(false) }}
        onHome={onHome}
        dark={dark}
      />

      {/* Main content */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', minWidth:0 }}>

        {/* ── Header ── */}
        <div style={{
          flexShrink:0, display:'flex', alignItems:'center', gap:12,
          padding:'0.65rem 1rem',
          backdropFilter:'blur(20px)',
          WebkitBackdropFilter:'blur(20px)',
          background: headerBg,
          boxShadow: dark ? '0 1px 0 rgba(255,255,255,0.05)' : '0 1px 0 rgba(0,0,0,0.06)',
          position:'relative', zIndex:10,
        }}>

          {/* Sidebar toggle */}
          <motion.button whileHover={{ scale:1.08 }} whileTap={{ scale:0.93 }}
            onClick={() => setSidebarOpen(o => !o)}
            style={{ width:32, height:32, borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', background:'transparent', border:'none', cursor:'pointer', color:'var(--text-muted)', flexShrink:0 }}>
            <PanelLeft size={16} />
          </motion.button>

          {/* Mode tabs — scrollable */}
          <div style={{ display:'flex', gap:4, overflowX:'auto', flex:1, scrollbarWidth:'none' }}>
            {MODES.map(m => {
              const Icon = m.icon
              const active = mode === m.id
              return (
                <motion.button key={m.id} whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                  onClick={() => { setMode(m.id); setInput('') }}
                  style={{
                    flexShrink:0, display:'flex', alignItems:'center', gap:5,
                    padding:'0.4rem 0.75rem', borderRadius:9, fontSize:12,
                    fontFamily:"'Syne',sans-serif", fontWeight:600,
                    background: active ? `${m.color}18` : 'transparent',
                    boxShadow: active ? `inset 0 0 0 1px ${m.color}44` : 'none',
                    color: active ? m.color : 'var(--text-muted)',
                    border:'none', cursor:'pointer', whiteSpace:'nowrap', transition:'all 0.15s',
                  }}>
                  <Icon size={12} /><span className="hidden sm:inline">{m.label}</span>
                </motion.button>
              )
            })}
          </div>

          {/* Right controls */}
          <div style={{ display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
            <motion.button whileHover={{ scale:1.08 }} whileTap={{ scale:0.93 }}
              onClick={toggle} title="Toggle theme"
              style={{ width:30, height:30, borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', background:'transparent', border:'none', cursor:'pointer', color:'var(--text-muted)' }}>
              {dark ? <Moon size={13} /> : <Sun size={13} />}
            </motion.button>

            {user ? (
              <div style={{ display:'flex', alignItems:'center', gap:7, paddingLeft:8, borderLeft:`1px solid var(--border)` }}>
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.username}
                    style={{ width:26, height:26, borderRadius:'50%', objectFit:'cover', boxShadow:'0 0 0 2px rgba(79,82,184,0.3)' }} />
                ) : (
                  <div style={{ width:26, height:26, borderRadius:'50%', background:'linear-gradient(135deg,#db2777,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'white' }}>
                    {user.username[0].toUpperCase()}
                  </div>
                )}
                <span style={{ fontSize:12, fontFamily:"'Syne',sans-serif", fontWeight:600, color:'var(--text)', maxWidth:80, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }} className="hidden sm:block">
                  {user.username}
                </span>
                <motion.button whileHover={{ scale:1.08 }} onClick={logout}
                  style={{ width:26, height:26, borderRadius:7, display:'flex', alignItems:'center', justifyContent:'center', background:'transparent', border:'none', cursor:'pointer', color:'var(--text-muted)' }}>
                  <LogOut size={11} />
                </motion.button>
              </div>
            ) : (
              <motion.button whileHover={{ scale:1.04 }} whileTap={{ scale:0.96 }}
                onClick={onShowAuth}
                style={{
                  padding:'0.38rem 0.85rem', borderRadius:9, fontSize:12,
                  fontFamily:"'Syne',sans-serif", fontWeight:600,
                  background:'linear-gradient(135deg,#4f52b8,#7c3aed)',
                  color:'white', border:'none', cursor:'pointer',
                  boxShadow:'0 2px 10px rgba(79,82,184,0.28)',
                }}>
                Sign in
              </motion.button>
            )}
          </div>
        </div>

        {/* ── Messages ── */}
        <div style={{ flex:1, overflowY:'auto', padding:'1.5rem 1rem' }}>
          <div style={{ maxWidth:720, margin:'0 auto', display:'flex', flexDirection:'column', gap:20 }}>
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} color={currentMode.color} dark={dark} />
            ))}
            <div ref={endRef} />
          </div>
        </div>

        {/* ── Document panel (rag only) ── */}
        <AnimatePresence>
          {mode === 'rag' && (
            <motion.div key="rag-panel"
              initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }} exit={{ height:0, opacity:0 }}
              style={{ overflow:'hidden', flexShrink:0 }}>
              <div style={{ maxWidth:720, margin:'0 auto', padding:'0.5rem 1rem' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                  <motion.button whileHover={{ scale:1.04 }} whileTap={{ scale:0.96 }}
                    onClick={() => fileRef.current?.click()}
                    style={{
                      display:'flex', alignItems:'center', gap:5, padding:'0.4rem 0.8rem', borderRadius:9,
                      fontSize:12, fontFamily:"'Syne',sans-serif", fontWeight:600, color:'white',
                      background:`linear-gradient(135deg,${currentMode.color},${currentMode.color}bb)`,
                      border:'none', cursor:'pointer', flexShrink:0,
                    }}>
                    <Upload size={11} /> Upload
                  </motion.button>
                  <input ref={fileRef} type="file" accept=".pdf,.txt,.md" multiple className="hidden"
                    onChange={e => Array.from(e.target.files||[]).forEach(uploadFile)} />

                  {files.length === 0
                    ? <span style={{ fontSize:12, color:'var(--text-muted)', fontFamily:"'Syne',sans-serif" }}>Drop files here or click Upload</span>
                    : files.map(f => (
                        <motion.div key={f.name} initial={{ scale:0 }} animate={{ scale:1 }}
                          style={{
                            display:'flex', alignItems:'center', gap:5, padding:'0.3rem 0.65rem', borderRadius:8,
                            fontSize:11, fontFamily:"'Syne',sans-serif",
                            background: f.status==='error'?'rgba(220,38,38,0.08)':f.status==='ready'?'rgba(22,163,74,0.08)':'var(--bg-2)',
                            boxShadow:`inset 0 0 0 1px ${f.status==='error'?'rgba(220,38,38,0.2)':f.status==='ready'?'rgba(22,163,74,0.2)':'var(--border)'}`,
                            color:'var(--text)',
                          }}>
                          {f.status==='uploading'?<Loader2 size={9} style={{ animation:'spin 1s linear infinite' }}/>:<FileText size={9}/>}
                          <span style={{ maxWidth:100, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.name}</span>
                          <button onClick={() => setFiles(fs=>fs.filter(x=>x.name!==f.name))} style={{ background:'none', border:'none', cursor:'pointer', opacity:0.5, padding:0, color:'var(--text)' }}><X size={9}/></button>
                        </motion.div>
                      ))
                  }
                </div>

                {/* Suggested questions */}
                {suggestedQs.length > 0 && (
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginTop:8 }}>
                    {suggestedQs.map((q,i) => (
                      <motion.button key={i} initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}
                        whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                        onClick={() => handleSend(q)} disabled={loading}
                        style={{
                          fontSize:11, fontFamily:"'Syne',sans-serif", padding:'0.3rem 0.7rem', borderRadius:8,
                          background:`${currentMode.color}10`, color:'var(--text)',
                          boxShadow:`inset 0 0 0 1px ${currentMode.color}33`,
                          border:'none', cursor:'pointer',
                        }}>
                        {q}
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Input ── */}
        <div style={{ flexShrink:0, padding:'0.75rem 1rem 1rem' }}>
          <div style={{ maxWidth:720, margin:'0 auto' }}>
            <div
              style={{
                display:'flex', alignItems:'flex-end', gap:8,
                padding:'0.5rem 0.6rem 0.5rem 0.9rem',
                borderRadius:16,
                background:'var(--input-bg)',
                boxShadow: dark
                  ? `0 0 0 1px rgba(255,255,255,0.07), 0 8px 32px rgba(0,0,0,0.3)${dragOver?`, 0 0 0 2px ${currentMode.color}`:''}`
                  : `0 0 0 1px rgba(0,0,0,0.07), 0 4px 20px rgba(0,0,0,0.06)${dragOver?`, 0 0 0 2px ${currentMode.color}`:''}`,
                transition:'box-shadow 0.2s',
              }}
              onDragOver={e => { if (mode==='rag') { e.preventDefault(); setDragOver(true) } }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); if (mode==='rag') Array.from(e.dataTransfer.files).forEach(uploadFile) }}
            >
              {mode === 'rag' && (
                <motion.button whileHover={{ scale:1.07 }} whileTap={{ scale:0.93 }}
                  onClick={() => fileRef.current?.click()}
                  style={{ width:32, height:32, borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, background:'rgba(79,82,184,0.1)', color:'#4f52b8', border:'none', cursor:'pointer' }}>
                  <Upload size={13} />
                </motion.button>
              )}

              <textarea ref={taRef} value={input} rows={1}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key==='Enter'&&!e.shiftKey) { e.preventDefault(); handleSend() } }}
                placeholder={currentMode.placeholder}
                disabled={loading}
                style={{
                  flex:1, resize:'none', background:'transparent', border:'none', outline:'none',
                  fontSize:14, fontFamily:"'Inter',sans-serif", lineHeight:1.55,
                  color:'var(--text)', maxHeight:140, scrollbarWidth:'none',
                  padding:'0.4rem 0',
                }}
              />

              <motion.button
                whileHover={input.trim()&&!loading?{ scale:1.07 }:{}}
                whileTap={input.trim()&&!loading?{ scale:0.93 }:{}}
                onClick={() => handleSend()} disabled={loading||!input.trim()}
                style={{
                  width:34, height:34, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center',
                  flexShrink:0, border:'none', cursor:input.trim()&&!loading?'pointer':'default',
                  background: input.trim()&&!loading
                    ? `linear-gradient(135deg,${currentMode.color},${currentMode.color}bb)`
                    : (dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)'),
                  color: input.trim()&&!loading ? 'white' : 'var(--text-muted)',
                  transition:'all 0.2s',
                }}>
                {loading ? <Loader2 size={15} style={{ animation:'spin 1s linear infinite' }} /> : <Send size={15} />}
              </motion.button>
            </div>

            <p style={{ textAlign:'center', fontSize:10.5, color:'var(--text-muted)', marginTop:6, fontFamily:"'Syne',sans-serif" }}>
              Enter to send · Shift+Enter for newline{mode==='rag'?' · Drop files to upload':''}
              {user && <span> · <span style={{ color:currentMode.color }}>Memory on</span></span>}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────

function Root() {
  const [showAuth, setShowAuth]       = useState(false)
  const [showChat, setShowChat]       = useState(false)
  const [splashSeen, setSplashSeen]   = useState(false)

  const mouse = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const h = (e: MouseEvent) => {
      mouse.current.x = e.clientX / window.innerWidth  - 0.5
      mouse.current.y = e.clientY / window.innerHeight - 0.5
    }
    window.addEventListener('mousemove', h, { passive: true })
    return () => window.removeEventListener('mousemove', h)
  }, [])

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#04000f' }}>
      {/* Canvas always mounted — prevents blank-page flash on transition */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        <LandscapeCanvas
          mouse={mouse}
          interactive={!showChat}
          frozen={showChat}
          dimOverlay={showChat ? 'rgba(4,0,15,0.62)' : undefined}
        />
      </div>

      {/* Content layer */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
        <AnimatePresence mode="wait">
          {showChat ? (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              style={{ position: 'fixed', inset: 0 }}
            >
              <ChatApp onShowAuth={() => setShowAuth(true)} onHome={() => { setShowChat(false) }} />
            </motion.div>
          ) : (
            <IntroScreen
              key="intro"
              onDone={() => { setSplashSeen(true); setShowChat(true) }}
              onAuth={() => setShowAuth(true)}
              skipSplash={splashSeen}
            />
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showAuth && <AuthModal key="auth" onClose={() => setShowAuth(false)} />}
      </AnimatePresence>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <CustomCursor />
        <Root />
      </ThemeProvider>
    </AuthProvider>
  )
}
