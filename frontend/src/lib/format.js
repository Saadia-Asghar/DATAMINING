export const pct = (v, d = 0) => (v == null || Number.isNaN(v) ? '–' : `${(v * 100).toFixed(d)}%`)
export const pts = (v, d = 1) => `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(d)} pts`
export const num = (v, d = 2) => (v == null || Number.isNaN(v) ? '–' : Number(v).toFixed(d))
export const shortStage = (s) =>
  ({ 'Final-year student': 'Final-year', 'Graduated within the last 2 years': 'Graduated < 2 yrs', 'Graduated 2–5 years ago': 'Graduated 2–5 yrs' }[s] || s)
export const shortField = (s) =>
  ({
    'Computer Science / IT / Data Science': 'CS / IT / Data',
    'Business / Commerce / Economics': 'Business',
    'Medicine / Health Sciences': 'Medicine',
    'Social Sciences / Humanities / Arts': 'Social Sci. / Arts',
    'Natural Sciences': 'Natural Sci.',
  }[s] || s)
export const shortStanding = (s) =>
  ({ 'Top 10 in Pakistan': 'Top 10', 'Well-known (top 11–30)': 'Top 11–30', 'Mid-tier or lesser-known': 'Mid-tier', 'Not sure': 'Not sure' }[s] || s)
export const shortUni = (s) => ({ 'Semi-government / military-affiliated': 'Semi-govt / military' }[s] || s)

// Share of rows with outcome = 1, ignoring missing outcomes
export function rate(rows, key = 'got_offer') {
  const v = rows.filter((r) => r[key] === 0 || r[key] === 1)
  return v.length ? v.reduce((s, r) => s + r[key], 0) / v.length : null
}
export function groupRate(rows, by, order, key = 'got_offer') {
  const keys = order || [...new Set(rows.map(by))].filter((x) => x != null)
  return keys.map((k) => {
    const g = rows.filter((r) => by(r) === k)
    return { group: k, rate: rate(g, key), n: g.filter((r) => r[key] === 0 || r[key] === 1).length }
  })
}
