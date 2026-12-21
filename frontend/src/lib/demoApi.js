// Live demo endpoints (backend/demo.py). Every call trains or computes on the survey data.
async function call(path, body) {
  const res = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined)
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.detail || `Server error (${res.status})`)
  return json
}
export const demo = {
  static: () => call('/api/demo/static'),
  respondent: (i) => call(`/api/demo/respondent?i=${i}`),
  eda: (factor) => call(`/api/demo/eda?factor=${encodeURIComponent(factor)}`),
  train: (body) => call('/api/demo/train', body),
  compare: (body) => call('/api/demo/compare', body),
  realcheck: () => call('/api/demo/realcheck'),
  cluster: (k) => call(`/api/demo/cluster?k=${k}`),
  rules: (body) => call('/api/demo/rules', body),
  fairness: (a) => call(`/api/demo/fairness?attribute=${a}`),
}
