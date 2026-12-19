import { useState } from 'react'

// A surface separated from the page by a rule, not a shadow or a rounded card.
export function Card({ className = '', children, ...rest }) {
  return (
    <div className={`border-t border-ink bg-paper ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function Button({ variant = 'primary', className = '', children, ...rest }) {
  const styles = {
    primary: 'bg-plum text-white hover:bg-accent-hover',
    secondary: 'border border-ink bg-paper text-ink hover:bg-panel',
    ghost: 'text-ink underline decoration-rule underline-offset-4 hover:decoration-ink',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Badge({ tone = 'neutral', children, className = '' }) {
  const tones = {
    neutral: 'border-rule text-muted',
    blue: 'border-plum text-plum',
    violet: 'border-plum text-plum',
    good: 'border-plum bg-plum text-white',
    warn: 'border-ochre text-[#7a5010]',
    bad: 'border-brick text-brick',
  }
  return <span className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}>{children}</span>
}

export function Note({ tone = 'info', title, children, className = '' }) {
  const bar = tone === 'warn' ? 'border-ochre bg-ochre-soft' : 'border-plum bg-panel'
  return (
    <div className={`border-l-4 px-4 py-3 text-sm ${bar} ${className}`}>
      {title && <div className="mb-0.5 font-semibold text-ink">{title}</div>}
      <div className="text-ink/85">{children}</div>
    </div>
  )
}

export function SectionHeading({ title, children, id }) {
  return (
    <div id={id} className="scroll-mt-24">
      <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
      {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
    </div>
  )
}

export function Stat({ label, value, sub }) {
  return (
    <div className="border-t border-ink pt-3">
      <div className="text-3xl font-bold tracking-tight text-ink tabular-nums sm:text-4xl">{value}</div>
      <div className="mt-1 text-sm text-ink">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  )
}

// A chart with a title, a one-line finding, and a table view (for screen readers and exact values).
export function ChartCard({ title, finding, table, children, className = '', footer }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <figure className={`flex flex-col border-t border-ink pt-4 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          {finding && <p className="mt-1 max-w-xl text-sm text-muted">{finding}</p>}
        </div>
        {table && (
          <button
            onClick={() => setAsTable((v) => !v)}
            className="shrink-0 text-xs font-semibold text-ink underline decoration-rule underline-offset-4 hover:decoration-ink"
          >
            {asTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1">
        {asTable && table ? (
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-paper text-xs text-muted">
                <tr className="border-b border-ink">{table.columns.map((c) => <th key={c} className="py-2 pr-3 font-semibold">{c}</th>)}</tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-rule">
                    {r.map((c, j) => <td key={j} className="py-1.5 pr-3 tabular-nums text-ink">{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
      {footer && <figcaption className="mt-3 text-xs text-muted">{footer}</figcaption>}
    </figure>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current/25 border-t-current ${className}`} aria-hidden />
}
