import { motion } from 'framer-motion'
import AdoptionBar from './AdoptionBar'
import CodeSnippet from './CodeSnippet'

interface SectionWrapperProps {
  id: string
  title: string
  subtitle: string
  adoptionRate: number
  snippet: string
  snippetLang?: string
  children: React.ReactNode
  className?: string
}

export default function SectionWrapper({
  id, title, subtitle, adoptionRate, snippet, snippetLang, children, className,
}: SectionWrapperProps) {
  return (
    <section
      id={id}
      data-section={id}
      className={`w-full py-20 ${className ?? ''}`}
      style={{ borderBottom: '1px solid var(--border)' }}
    >
      <div className="section-container">
        {/* Header */}
        <motion.div
          className="section-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <h2 className="section-title">{title}</h2>
          <p className="section-subtitle">{subtitle}</p>
          <div className="max-w-xs mx-auto mt-4">
            <AdoptionBar rate={adoptionRate} />
          </div>
        </motion.div>

        {/* Demo content */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, ease: 'easeOut', delay: 0.1 }}
        >
          {children}
        </motion.div>

        {/* Code snippet */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
        >
          <CodeSnippet code={snippet} language={snippetLang} />
        </motion.div>
      </div>
    </section>
  )
}
