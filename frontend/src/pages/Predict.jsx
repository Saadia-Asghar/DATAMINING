import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Wand2, CircleHelp } from 'lucide-react'
import { predict } from '../lib/api'
import { STEPS, QUESTIONS, DISPLAY, EMPTY, EXAMPLE, optionsFor, validateStep } from '../lib/questions'
import { Button, Card, Note, Spinner } from '../components/ui'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function Predict({ meta, initial, onResult }) {
  const [a, setA] = useState(() => ({ ...EMPTY, ...(initial || {}) }))
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [phase, setPhase] = useState(0)
  const [serverError, setServerError] = useState(null)
  // Visitors first say who they are; only students fill in the form.
  const [role, setRole] = useState(initial || window.location.hash.includes('for=student') ? 'student' : null)
  const set = (k, v) => { setA((p) => ({ ...p, [k]: v })); setErrors((p) => ({ ...p, [k]: undefined, ...(k.startsWith('grad') ? { grad: undefined } : {}) })) }

  const next = () => {
    const e = validateStep(step, a)
    setErrors(e)
    if (Object.keys(e).length) return
    if (step < STEPS.length - 1) { setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) } else submit()
  }

  async function submit() {
    // full re-check before sending
    for (let s = 0; s < STEPS.length; s++) {
      const e = validateStep(s, a)
      if (Object.keys(e).length) { setStep(s); setErrors(e); return }
    }
    setLoading(true); setServerError(null); setPhase(0)
    const timers = [setTimeout(() => setPhase(1), 450), setTimeout(() => setPhase(2), 950)]
    const payload = { ...a, age: Number(a.age), cgpa: a.cgpa === '' ? null : Number(a.cgpa), internships: Number(a.internships),
      tech_skill: Number(a.tech_skill), english: Number(a.english), grad_month: Number(a.grad_month), grad_year: Number(a.grad_year) }
    try {
      const [r] = await Promise.all([predict(payload), new Promise((res) => setTimeout(res, 1400))])
      onResult(a, r)
    } catch (err) {
      setServerError(err.message); setLoading(false)
    } finally { timers.forEach(clearTimeout) }
  }

  if (loading) return <Loading phase={phase} />
  if (!role) return <WhoAreYou onStudent={() => setRole('student')} />

  const qs = QUESTIONS.filter((q) => q.step === step)
  const years = Array.from({ length: 2032 - 2015 + 1 }, (_, i) => 2032 - i)

  return (
    <div className="fade-in mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold tracking-[-0.03em]">Check your profile</h1>
          <p className="mt-2 text-muted">Step {step + 1} of {STEPS.length} · {STEPS[step].title}</p>
        </div>
        <Button variant="ghost" onClick={() => { setA({ ...EXAMPLE }); setErrors({}) }} title="Fill every step with a sample student for a demo">
          <Wand2 className="h-4 w-4" /> Fill with example
        </Button>
      </div>

      {/* progress */}
      <ol className="mt-8 grid grid-cols-5 gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s.id}>
            <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step} className="w-full text-left disabled:cursor-default">
              <div className={`h-1.5 rounded-full transition-colors ${i <= step ? 'bg-accent' : 'bg-navy-600'}`} />
              <div className={`mt-2 hidden items-center gap-1.5 text-xs sm:flex ${i === step ? 'text-ink' : i < step ? 'text-muted' : 'text-faint'}`}>
                {i < step ? <Check className="h-3.5 w-3.5 text-good" /> : <span className="tabular-nums">{i + 1}</span>} {s.short}
              </div>
            </button>
          </li>
        ))}
      </ol>

      <Card className="mt-6 p-5 sm:p-8">
        <p className="text-sm text-muted">{STEPS[step].blurb}</p>
        <div className="mt-6 space-y-7">
          {qs.map((q) => (
            <Field key={q.key} q={q} error={errors[q.key === 'grad' ? 'grad' : q.key]}>
              {q.type === 'monthyear' ? (
                <div className="grid grid-cols-2 gap-3">
                  <Select value={a.grad_month} onChange={(v) => set('grad_month', v)} label="Month" options={MONTHS.map((m, i) => [i + 1, m])} />
                  <Select value={a.grad_year} onChange={(v) => set('grad_year', v)} label="Year" options={years.map((y) => [y, y])} />
                </div>
              ) : q.type === 'number' ? (
                <input type="number" inputMode="decimal" min={q.min} max={q.max} step={q.inc} value={a[q.key]} placeholder={q.placeholder}
                  onChange={(e) => set(q.key, e.target.value)} aria-label={q.label}
                  className="w-full max-w-xs rounded-xl border border-navy-500 bg-navy-900 px-3.5 py-2.5 text-ink placeholder:text-faint focus:border-accent focus:outline-none" />
              ) : q.type === 'select' ? (
                <Select value={a[q.key]} onChange={(v) => set(q.key, v)} label={q.label} options={optionsFor(q.key, meta).map((o) => [o, DISPLAY[q.key]?.[o] || o])} />
              ) : q.type === 'cards' ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {optionsFor(q.key, meta).map((o) => (
                    <button key={o} type="button" onClick={() => set(q.key, o)} aria-pressed={a[q.key] === o}
                      className={`rounded-xl border p-4 text-left text-sm transition-colors ${a[q.key] === o ? 'border-accent bg-accent/10 text-ink' : 'border-navy-500 bg-navy-900 text-muted hover:border-navy-500 hover:text-ink'}`}>
                      {DISPLAY[q.key]?.[o] || o}
                    </button>
                  ))}
                </div>
              ) : q.type === 'rating' ? (
                <Segmented value={a[q.key] === '' ? '' : Number(a[q.key])} onChange={(v) => set(q.key, v)} options={[1, 2, 3, 4, 5].map((n) => [n, String(n)])} />
              ) : q.type === 'stepper' ? (
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => set(q.key, Math.max(q.min, Number(a[q.key]) - 1))} className="h-10 w-10 rounded-xl border border-navy-500 text-lg hover:border-accent" aria-label="Fewer">−</button>
                  <div className="w-16 text-center text-2xl font-semibold tabular-nums">{a[q.key]}{Number(a[q.key]) === q.max ? '+' : ''}</div>
                  <button type="button" onClick={() => set(q.key, Math.min(q.max, Number(a[q.key]) + 1))} className="h-10 w-10 rounded-xl border border-navy-500 text-lg hover:border-accent" aria-label="More">+</button>
                </div>
              ) : q.type === 'multi' ? (
                <div className="flex flex-wrap gap-2">
                  {optionsFor(q.key, meta).map((o) => {
                    const on = a.referrals.includes(o)
                    return (
                      <button key={o} type="button" aria-pressed={on}
                        onClick={() => set('referrals', on ? a.referrals.filter((x) => x !== o) : [...a.referrals, o])}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition-colors ${on ? 'border-accent bg-accent/10 text-ink' : 'border-navy-500 text-muted hover:text-ink'}`}>
                        <span className={`grid h-4 w-4 place-items-center rounded border ${on ? 'border-accent bg-accent' : 'border-navy-500'}`}>{on && <Check className="h-3 w-3 text-white" />}</span>{o}
                      </button>
                    )
                  })}
                  {!a.referrals.length && <span className="self-center text-xs text-faint">None selected = no one</span>}
                </div>
              ) : (
                <Segmented value={a[q.key]} onChange={(v) => set(q.key, v)} options={optionsFor(q.key, meta).map((o) => [o, DISPLAY[q.key]?.[o] || o])} />
              )}
            </Field>
          ))}
        </div>

        {serverError && <Note tone="warn" title="Prediction failed" className="mt-6">{serverError}</Note>}

        <div className="mt-10 flex items-center justify-between border-t border-navy-600 pt-6">
          <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowLeft className="h-4 w-4" /> Back</Button>
          <Button onClick={next}>{step === STEPS.length - 1 ? 'Get my prediction' : 'Continue'} <ArrowRight className="h-4 w-4" /></Button>
        </div>
      </Card>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Note title="Your privacy">Answers are sent only to the prediction server running on this computer and are not saved. Sensitive questions are optional.</Note>
        <details className="group rounded-xl border border-navy-600 bg-navy-800 p-3.5 text-sm text-muted">
          <summary className="flex cursor-pointer items-center gap-2 text-ink"><CircleHelp className="h-4 w-4 text-accent" /> Why no university name, LinkedIn or soft skills?</summary>
          <p className="mt-2">We only ask questions the models were trained on. Our survey did not collect those items, so the models cannot use them — asking would add no information to your estimate.</p>
        </details>
      </div>
    </div>
  )
}

function Field({ q, error, children }) {
  return (
    <div>
      <div className="mb-2.5 flex flex-wrap items-baseline gap-2">
        <label className="font-medium text-ink">{q.label}</label>
        {q.optional && <span className="text-xs text-faint">Optional</span>}
      </div>
      {children}
      {q.help && !error && <p className="mt-2 text-xs text-faint">{q.help}</p>}
      {error && <p className="mt-2 text-sm text-negative" role="alert">{error}</p>}
    </div>
  )
}

function Select({ value, onChange, options, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
      className="w-full rounded-xl border border-navy-500 bg-navy-900 px-3.5 py-2.5 text-ink focus:border-accent focus:outline-none">
      <option value="" disabled>Select…</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`min-w-11 rounded-xl border px-3.5 py-2 text-sm transition-colors ${value === v ? 'border-accent bg-accent/10 text-ink' : 'border-navy-500 bg-navy-900 text-muted hover:text-ink'}`}>
          {l}
        </button>
      ))}
    </div>
  )
}

function Loading({ phase }) {
  const steps = ['Reading your answers', 'Comparing you with similar students', 'Working out what helps you most']
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-navy-600" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-accent" />
      </div>
      <h2 className="mt-8 text-xl font-semibold">Analysing your profile</h2>
      <ul className="mt-6 space-y-3 text-left text-sm">
        {steps.map((s, i) => (
          <li key={s} className={`flex items-center gap-3 transition-colors ${i <= phase ? 'text-ink' : 'text-faint'}`}>
            {i < phase ? <Check className="h-4 w-4 text-good" /> : i === phase ? <Spinner className="h-4 w-4" /> : <span className="h-4 w-4 rounded-full border border-navy-500" />}
            {s}
          </li>
        ))}
      </ul>
    </div>
  )
}

function WhoAreYou({ onStudent }) {
  const options = [
    { who: 'I am a final-year student or a recent graduate', what: 'Answer five short sets of questions and see your chance of a job, your likely salary, and what to work on. About 3 minutes.', action: 'Check my chances', go: onStudent },
    { who: 'I work at a university or career office', what: 'See what the survey suggests universities can do to help more students get hired.', action: 'See recommendations', go: () => { window.location.hash = '/universities' } },
    { who: 'I work for an NGO, scholarship programme or in policy', what: 'See which students fall behind and which programmes the survey suggests would help them.', action: 'See the evidence', go: () => { window.location.hash = '/policy' } },
    { who: 'I am a teacher or examiner', what: 'See how the data was cleaned, which methods were used, and how well each one works.', action: 'See the method', go: () => { window.location.hash = '/models' } },
  ]
  return (
    <div className="fade-in mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-ink sm:text-5xl">Who are you?</h1>
      <p className="prose-serif mt-4 max-w-xl">Choose the one that fits, so we show you the part of the survey that is useful to you.</p>
      <ul className="mt-10 border-t-2 border-ink">
        {options.map((o) => (
          <li key={o.who} className="border-b border-rule">
            <button onClick={o.go} className="group grid w-full gap-2 py-7 text-left sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
              <span>
                <span className="block text-xl font-bold tracking-tight text-ink">{o.who}</span>
                <span className="mt-1.5 block max-w-lg text-[0.95rem] leading-relaxed text-muted">{o.what}</span>
              </span>
              <span className="justify-self-start border-b-2 border-plum pb-0.5 text-sm font-semibold text-plum group-hover:border-ink group-hover:text-ink sm:justify-self-end">{o.action}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
