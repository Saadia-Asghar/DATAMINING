import { useState } from 'react'
import { Info, AlertTriangle, Table2, BarChart3 } from 'lucide-react'

export function Card({ className = '', children, ...rest }) {
  return (
    <div className={`rounded-2xl border border-navy-600 bg-navy-800 ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function Button({ variant = 'primary', className = '', children, ...rest }) {
  const styles = {
    primary: 'bg-accent text-white hover:bg-accent-hover shadow-[0_8px_24px_-8px_rgba(79,124,255,.6)]',
    secondary: 'border border-navy-500 bg-navy-800 text-ink hover:border-accent/60 hover:bg-navy-700',
    ghost: 'text-muted hover:text-ink hover:bg-navy-700',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Badge({ tone = 'neutral', children, className = '' }) {
  const tones = {
    neutral: 'bg-navy-700 text-muted border-navy-500',
    blue: 'bg-accent/10 text-[#9db5ff] border-accent/30',
    violet: 'bg-violet/10 text-[#c2b9ff] border-violet/30',
    good: 'bg-good/10 text-[#5fd873] border-good/30',
    warn: 'bg-warning/10 text-[#fcd06a] border-warning/30',
    bad: 'bg-negative/10 text-[#f59a9b] border-negative/30',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>{children}</span>
}

export function Note({ tone = 'info', title, children, className = '' }) {
  const Icon = tone === 'warn' ? AlertTriangle : Info
  const c = tone === 'warn' ? 'border-warning/30 bg-warning/5 text-[#fcd06a]' : 'border-accent/25 bg-accent/5 text-[#9db5ff]'
  return (
    <div className={`flex gap-3 rounded-xl border p-3.5 text-sm ${c} ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="text-ink/85">
        {title && <div className="mb-0.5 font-medium text-ink">{title}</div>}
        {children}
      </div>
    </div>
  )
}

export function SectionHeading({ eyebrow, title, children, id }) {
  return (
    <div id={id} className="scroll-mt-24">
      {eyebrow && <div className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-violet">{eyebrow}</div>}
      <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h2>
      {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
    </div>
  )
}

export function Stat({ label, value, sub }) {
  return (
    <div>
      <div className="text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-3xl">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-faint">{sub}</div>}
    </div>
  )
}

// A chart card with a title, a one-line finding, and a table view toggle (accessibility).
export function ChartCard({ title, finding, table, children, className = '', footer }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card className={`flex flex-col p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink">{title}</h3>
          {finding && <p className="mt-1 text-sm text-muted">{finding}</p>}
        </div>
        {table && (
          <button
            onClick={() => setAsTable((v) => !v)}
            className="shrink-0 rounded-lg p-1.5 text-faint hover:bg-navy-700 hover:text-ink"
            aria-label={asTable ? 'Show chart' : 'Show as table'}
            title={asTable ? 'Show chart' : 'Show as table'}
          >
            {asTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1">
        {asTable && table ? (
          <div className="max-h-72 overflow-auto rounded-lg border border-navy-600">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-navy-700 text-xs text-muted">
                <tr>{table.columns.map((c) => <th key={c} className="px-3 py-2 font-medium">{c}</th>)}</tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-t border-navy-600">
                    {r.map((c, j) => <td key={j} className="px-3 py-1.5 tabular-nums text-ink/90">{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
      {footer && <div className="mt-3 text-xs text-faint">{footer}</div>}
    </Card>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-white/25 border-t-white ${className}`} aria-hidden />
}
