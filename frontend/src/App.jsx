import { useEffect, useState, useCallback } from 'react'
import { Menu, X } from 'lucide-react'
import { getMeta } from './lib/api'
import { Spinner } from './components/ui'
import Landing from './pages/Landing'
import Predict from './pages/Predict'
import Results from './pages/Results'
import Explore from './pages/Explore'
import Models from './pages/Models'
import Universities from './pages/Universities'
import Policy from './pages/Policy'
import Demo from './pages/Demo'

const ROUTES = [
  { path: '/', label: 'Findings' },
  { path: '/predict', label: 'For students' },
  { path: '/universities', label: 'For universities' },
  { path: '/policy', label: 'For NGOs and policy' },
  { path: '/explore', label: 'Explore the data' },
  { path: '/models', label: 'Method' },
  { path: '/demo', label: 'Presentation' },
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
  else if (!meta) page = <div className="flex min-h-[60vh] items-center justify-center text-muted"><Spinner className="mr-3 h-5 w-5" /> Loading the models…</div>
  else if (route === '/predict') page = <Predict meta={meta} initial={answers} onResult={onResult} />
  else if (route === '/results') page = result ? <Results meta={meta} answers={answers} result={result} go={go} /> : <Predict meta={meta} initial={answers} onResult={onResult} />
  else if (route === '/explore') page = <Explore meta={meta} />
  else if (route === '/models') page = <Models meta={meta} />
  else if (route === '/demo') page = <Demo />
  else if (route === '/universities') page = <Universities go={go} />
  else if (route === '/policy') page = <Policy go={go} />
  else page = <Landing meta={meta} go={go} />

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink bg-paper">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#/" className="text-[1.05rem] font-extrabold tracking-[-0.02em] text-ink">
            What Decides Career Success?
          </a>
          <div className="hidden items-center gap-6 lg:flex">
            {ROUTES.map((r) => (
              <a key={r.path} href={`#${r.path}`}
                className={`border-b-2 py-1 text-sm font-medium ${route === r.path ? 'border-plum text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
                {r.label}
              </a>
            ))}
            {result && <a href="#/results" className={`border-b-2 py-1 text-sm font-semibold ${route === '/results' ? 'border-plum text-plum' : 'border-transparent text-plum hover:border-plum'}`}>Your results</a>}
          </div>
          <button className="p-2 text-ink lg:hidden" onClick={() => setMenu((v) => !v)} aria-label={menu ? 'Close menu' : 'Open menu'}>
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
        {menu && (
          <div className="border-t border-rule px-5 py-2 lg:hidden">
            {ROUTES.map((r) => <a key={r.path} href={`#${r.path}`} className={`block py-2.5 ${route === r.path ? 'font-semibold text-ink' : 'text-muted'}`}>{r.label}</a>)}
            {result && <a href="#/results" className="block py-2.5 font-semibold text-plum">Your results</a>}
          </div>
        )}
      </header>
      <main className="flex-1">{page}</main>
      <footer className="border-t border-ink">
        <div className="mx-auto grid max-w-7xl gap-4 px-5 py-10 text-sm sm:px-8 md:grid-cols-2">
          <div>
            <div className="font-bold text-ink">DS341 Data Mining, Fall 2026</div>
            <div className="mt-1 text-muted">Saadia Asghar, Zakarya Ahmad and Ali Abbas Rehmani</div>
          </div>
          <p className="text-muted md:text-right">Estimates from patterns in survey data, not a guarantee of employment.</p>
        </div>
      </footer>
    </div>
  )
}

function ServerDown({ message }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">The prediction server is not running</h1>
      <p className="mt-3 text-muted">{message}</p>
      <pre className="mt-6 border border-ink bg-panel p-4 text-left text-sm text-ink">python backend/server.py</pre>
    </div>
  )
}
