// Thin wrapper around the Python API (backend/server.py).
async function request(path, options) {
  let res
  try {
    res = await fetch(path, options)
  } catch {
    throw new Error('Cannot reach the prediction server. Start it with:  python backend/server.py')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const errs = body?.detail?.errors
    throw new Error(errs ? errs.join(' · ') : body?.detail || `Server error (${res.status})`)
  }
  return body
}

export const getMeta = () => request('/api/meta')
let dataPromise
export const getData = () => (dataPromise ??= request('/api/data').catch((e) => { dataPromise = undefined; throw e }))
export const predict = (answers) =>
  request('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(answers) })
