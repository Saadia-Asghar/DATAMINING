// Box-and-line diagrams (mind maps, flows) drawn in SVG so they scale with the page.
// nodes: { id, x, y, w, h, label, sub, tone }   (x, y = top-left in viewBox units)
// edges: [fromId, toId, label?]
const TONE = {
  main: { fill: '#4a1f3d', stroke: '#4a1f3d', text: '#ffffff', sub: '#eadde6' },
  alt: { fill: '#f6ecda', stroke: '#b7791f', text: '#1a1918', sub: '#5f5b55' },
  soft: { fill: '#f2f1ee', stroke: '#1a1918', text: '#1a1918', sub: '#5f5b55' },
  plain: { fill: '#ffffff', stroke: '#1a1918', text: '#1a1918', sub: '#5f5b55' },
  off: { fill: '#ffffff', stroke: '#b9b4ab', text: '#857f76', sub: '#857f76', dash: '4 3' },
}

function anchor(a, b, horizontal) {
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 }
  const dx = bc.x - ac.x, dy = bc.y - ac.y
  if (horizontal || Math.abs(dx) * 0.6 >= Math.abs(dy)) {
    const s = dx > 0 ? 1 : -1
    return [{ x: s > 0 ? a.x + a.w : a.x, y: ac.y }, { x: s > 0 ? b.x : b.x + b.w, y: bc.y }, 'h']
  }
  const s = dy > 0 ? 1 : -1
  return [{ x: ac.x, y: s > 0 ? a.y + a.h : a.y }, { x: bc.x, y: s > 0 ? b.y : b.y + b.h }, 'v']
}

export default function Diagram({ width, height, nodes, edges, className = '', maxWidth, horizontal }) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`h-auto w-full ${className}`} style={maxWidth ? { maxWidth } : undefined} role="img">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#5f5b55" />
        </marker>
      </defs>
      {edges.map(([f, t, label, opts = {}], k) => {
        const a = byId[f], b = byId[t]
        if (!a || !b) return null
        const [p, q, dir] = anchor(a, b, horizontal)
        const d = dir === 'h'
          ? `M ${p.x} ${p.y} C ${(p.x + q.x) / 2} ${p.y}, ${(p.x + q.x) / 2} ${q.y}, ${q.x} ${q.y}`
          : `M ${p.x} ${p.y} C ${p.x} ${(p.y + q.y) / 2}, ${q.x} ${(p.y + q.y) / 2}, ${q.x} ${q.y}`
        return (
          <g key={k}>
            <path d={d} fill="none" stroke={opts.strong ? '#4a1f3d' : '#8a847b'} strokeWidth={opts.strong ? 2 : 1.3} markerEnd={opts.noArrow ? undefined : 'url(#arr)'} strokeDasharray={opts.dash ? '4 3' : undefined} />
            {label && <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 - 5} textAnchor="middle" fontSize="11" fill="#5f5b55">{label}</text>}
          </g>
        )
      })}
      {nodes.map((n) => {
        const t = TONE[n.tone || 'plain']
        return (
          <g key={n.id}>
            <rect x={n.x} y={n.y} width={n.w} height={n.h} fill={t.fill} stroke={t.stroke} strokeWidth={n.tone === 'main' ? 0 : 1.2} strokeDasharray={t.dash} rx="2" />
            <foreignObject x={n.x} y={n.y} width={n.w} height={n.h}>
              <div xmlns="http://www.w3.org/1999/xhtml" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '4px 8px', textAlign: n.align || 'center', fontFamily: 'Schibsted Grotesk, sans-serif' }}>
                <div style={{ color: t.text, fontWeight: 700, fontSize: n.size || 13, lineHeight: 1.2 }}>{n.label}</div>
                {n.sub && <div style={{ color: t.sub, fontSize: n.subSize || 11, lineHeight: 1.3, marginTop: 3 }}>{n.sub}</div>}
              </div>
            </foreignObject>
          </g>
        )
      })}
    </svg>
  )
}
