// Shared chart styling: recessive grid and axes, text in text inks, dark tooltip.
export const C = {
  s1: 'var(--color-series-1)',
  s2: 'var(--color-series-2)',
  neg: 'var(--color-negative)',
  muted: '#475569',
  grid: '#1f2a44',
  axis: '#94a3b8',
}
export const axisProps = { stroke: C.grid, tick: { fill: C.axis, fontSize: 12 }, tickLine: false, axisLine: { stroke: C.grid } }

export function TooltipBox({ active, payload, label, fmt, labelFmt }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-navy-500 bg-navy-950/95 px-3 py-2 text-xs shadow-xl">
      {label != null && <div className="mb-1 font-medium text-ink">{labelFmt ? labelFmt(label, payload) : label}</div>}
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-muted">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.fill }} />
          <span>{p.name}:</span>
          <span className="tabular-nums text-ink">{fmt ? fmt(p.value, p) : p.value}</span>
        </div>
      ))}
    </div>
  )
}

export function Legend({ items }) {
  return (
    <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted">
      {items.map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />{name}</span>
      ))}
    </div>
  )
}
