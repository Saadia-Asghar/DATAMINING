// Circular gauge for a probability. Band thresholds are drawn as ticks on the ring.
export default function Gauge({ value, bands, size = 220, label }) {
  const r = 84, cx = 100, cy = 100, stroke = 14
  const start = -220, sweep = 260
  const pt = (deg, rad = r) => {
    const a = (deg * Math.PI) / 180
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]
  }
  const arc = (from, to) => {
    const [x1, y1] = pt(from), [x2, y2] = pt(to)
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`
  }
  const v = Math.max(0, Math.min(1, value))
  const end = start + sweep * v
  const tick = (p) => {
    const d = start + sweep * p
    const [x1, y1] = pt(d, r - stroke / 2 - 3), [x2, y2] = pt(d, r + stroke / 2 + 3)
    return <line key={p} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--color-ink)" strokeOpacity=".55" strokeWidth="2" />
  }
  return (
    <svg viewBox="0 0 200 175" width={size} height={size * 0.875} role="img" aria-label={label || `${Math.round(v * 100)} percent`}>
      <path d={arc(start, start + sweep)} fill="none" stroke="var(--color-navy-600)" strokeWidth={stroke} strokeLinecap="round" />
      {v > 0.005 && <path d={arc(start, end)} fill="none" stroke="var(--color-series-1)" strokeWidth={stroke} strokeLinecap="round" style={{ transition: 'all .8s ease' }} />}
      {bands && [bands.lower_below, bands.higher_above].map(tick)}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="40" fontWeight="600" fill="var(--color-ink)" style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(v * 100)}%</text>
      <text x={cx} y={cy + 28} textAnchor="middle" fontSize="11" fill="var(--color-muted)">job within 6 months</text>
      <text x={pt(start)[0] - 2} y={pt(start)[1] + 22} textAnchor="middle" fontSize="10" fill="var(--color-faint)">0%</text>
      <text x={pt(start + sweep)[0] + 2} y={pt(start + sweep)[1] + 22} textAnchor="middle" fontSize="10" fill="var(--color-faint)">100%</text>
    </svg>
  )
}
