import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Code2, ChevronDown } from 'lucide-react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { useTheme } from '../../context/ThemeContext'

interface CodeSnippetProps {
  code: string
  language?: string
}

export default function CodeSnippet({ code, language = 'tsx' }: CodeSnippetProps) {
  const [open, setOpen] = useState(false)
  const { theme } = useTheme()

  return (
    <div className="mt-4">
      <button className="code-snippet-toggle" onClick={() => setOpen(o => !o)}>
        <Code2 size={14} />
        <span>{open ? 'Hide' : 'View'} Code</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={14} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="mt-2 rounded-xl overflow-hidden text-xs" style={{ border: '1px solid var(--border)' }}>
              <SyntaxHighlighter
                language={language}
                style={theme === 'dark' ? oneDark : oneLight}
                customStyle={{ margin: 0, borderRadius: 0, fontSize: '12px', maxHeight: '280px' }}
                showLineNumbers
              >
                {code.trim()}
              </SyntaxHighlighter>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
