import { useEffect, useState, useCallback } from 'react'
import { Compass, Menu, X } from 'lucide-react'
import { getMeta } from './lib/api'
import { Spinner } from './components/ui'
import Landing from './pages/Landing'
import Predict from './pages/Predict'
import Results from './pages/Results'
import Explore from './pages/Explore'
import Models from './pages/Models'

const ROUTES = [
  { path: '/', label: 'Home' },
  { path: '/predict', label: 'Predict' },
  { path: '/explore', label: 'Explore the Data' },
  { path: '/models', label: 'Models & Method' },
]

const readHash = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0]

function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(sessionStorage.getItem(key) || 'null')
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    return null
  }
}

export default function App() {
  const [route, setRoute] = useState(readHash())
  const [meta, setMeta] = useState(null)
  const [metaError, setMetaError] = useState(null)
  const [answers, setAnswers] = useState(() => store('cs-answers'))
  const [result, setResult] = useState(() => store('cs-result'))
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    const on = () => { setRoute(readHash()); setMenu(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { getMeta().then(setMeta).catch((e) => setMetaError(e.message)) }, [])

  const go = useCallback((p) => { window.location.hash = p }, [])
  const onResult = (a, r) => { setAnswers(a); setResult(r); store('cs-answers', a); store('cs-result', r); go('/results') }

  let page
  if (metaError) page = <ServerDown message={metaError} />
  else if (!meta) page = <div className="flex min-h-[60vh] items-center justify-center text-muted"><Spinner className="mr-3 h-5 w-5" /> Loading models…</div>
  else if (route === '/predict') page = <Predict meta={meta} initial={answers} onResult={onResult} />
  else if (route === '/results') page = result ? <Results meta={meta} answers={answers} result={result} go={go} /> : <Predict meta={meta} initial={answers} onResult={onResult} />
  else if (route === '/explore') page = <Explore meta={meta} />
  else if (route === '/models') page = <Models meta={meta} />
  else page = <Landing meta={meta} go={go} />

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-navy-600/70 bg-navy-900/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <a href="#/" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/15 text-accent"><Compass className="h-4.5 w-4.5" /></span>
            <span className="hidden sm:inline">What Decides Career Success?</span>
            <span className="sm:hidden">Career Success</span>
          </a>
          <div className="hidden items-center gap-1 md:flex">
            {ROUTES.map((r) => (
              <a key={r.path} href={`#${r.path}`}
                className={`rounded-lg px-3 py-2 text-sm transition-colors ${route === r.path ? 'bg-navy-700 text-ink' : 'text-muted hover:text-ink'}`}>
                {r.label}
              </a>
            ))}
            {result && <a href="#/results" className={`ml-1 rounded-lg px-3 py-2 text-sm ${route === '/results' ? 'bg-navy-700 text-ink' : 'text-violet hover:text-ink'}`}>My results</a>}
          </div>
          <button className="rounded-lg p-2 text-muted hover:bg-navy-700 md:hidden" onClick={() => setMenu((v) => !v)} aria-label="Menu">
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
        {menu && (
          <div className="border-t border-navy-600 px-4 py-2 md:hidden">
            {ROUTES.map((r) => <a key={r.path} href={`#${r.path}`} className="block rounded-lg px-3 py-2.5 text-muted hover:bg-navy-700 hover:text-ink">{r.label}</a>)}
            {result && <a href="#/results" className="block rounded-lg px-3 py-2.5 text-violet">My results</a>}
          </div>
        )}
      </header>
      <main className="flex-1">{page}</main>
      <footer className="border-t border-navy-600/70 py-8 text-sm text-faint">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:justify-between sm:px-6">
          <span>DS-341 Data Mining · Saadia Asghar, Zakarya Ahmad, Ali Abbas Rehmani</span>
          <span>Estimates from patterns in survey data — not a guarantee of employment.</span>
        </div>
      </footer>
    </div>
  )
}

function ServerDown({ message }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">The prediction server isn't running</h1>
      <p className="mt-3 text-muted">{message}</p>
      <pre className="mt-6 rounded-xl border border-navy-600 bg-navy-800 p-4 text-left text-sm text-ink/90">python backend/server.py</pre>
    </div>
  )
}
