import { useEffect, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { Target, Wallet, Clock, Scale, Lightbulb, Users, ShieldCheck, Pencil, RotateCcw, TrendingUp, TrendingDown } from 'lucide-react'
import Gauge from '../components/Gauge'
import { Card, Badge, Note, Button } from '../components/ui'
import { C, axisProps, TooltipBox, Legend } from '../components/chartTheme'
import { pct, pts, num, shortStage, shortField } from '../lib/format'

const NAV = [
  { id: 'outlook', label: 'Job outlook', icon: Target },
  { id: 'salary', label: 'Salary', icon: Wallet },
  { id: 'time', label: 'Time to first job', icon: Clock },
  { id: 'factors', label: 'What influences it', icon: Scale },
  { id: 'plan', label: 'Improvement plan', icon: Lightbulb },
  { id: 'segment', label: 'Your profile group', icon: Users },
  { id: 'reliability', label: 'Reliability & ethics', icon: ShieldCheck },
]

export default function Results({ meta, answers, result: r, go }) {
  const [active, setActive] = useState('outlook')
  useEffect(() => {
    const obs = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-30% 0px -60% 0px' })
    NAV.forEach((n) => { const el = document.getElementById(n.id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [])
  const j = r.job_6m
  const bandTone = j.band.startsWith('Higher') ? 'good' : j.band.startsWith('Lower') ? 'bad' : 'warn'

  return (
    <div className="fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[.14em] text-violet">Your career outlook</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{shortStage(answers.stage)} · {shortField(answers.field)}</h1>
          <p className="mt-1 text-sm text-muted">{answers.uni_type} university · {answers.standing} · {answers.cgpa ? `CGPA ${answers.cgpa}` : 'CGPA not given'} · {answers.internships} internship{Number(answers.internships) === 1 ? '' : 's'}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => go('/predict')}><Pencil className="h-4 w-4" /> Edit answers</Button>
          <Button variant="ghost" onClick={() => { try { sessionStorage.clear() } catch { /* ignore */ } window.location.hash = '/predict'; window.location.reload() }}><RotateCcw className="h-4 w-4" /> Start over</Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">
        {/* sidebar */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {NAV.map(({ id, label, icon: I }) => (
              <a key={id} href={`#/results`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${active === id ? 'bg-navy-700 text-ink' : 'text-muted hover:text-ink'}`}>
                <I className={`h-4 w-4 ${active === id ? 'text-accent' : ''}`} /> {label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-8">
          {/* A. Outlook */}
          <section id="outlook" className="scroll-mt-24">
            <Card className="p-6 sm:p-8">
              <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
                <div className="mx-auto"><Gauge value={j.probability} bands={j.bands} label={`${Math.round(j.probability * 100)} percent chance of a job within 6 months`} /></div>
                <div>
                  <Badge tone={bandTone}>{j.band}</Badge>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                    About {Math.round(j.probability * 10)} in 10 graduates with a profile like yours start work within 6 months
                  </h2>
                  <p className="mt-3 text-muted">
                    The {j.model} model estimates a <span className="text-ink">{pct(j.probability)}</span> chance, compared with{' '}
                    <span className="text-ink">{pct(j.base_rate)}</span> across graduates in the dataset. "{j.band}" means your estimate falls in the{' '}
                    {j.band.startsWith('Higher') ? 'top' : j.band.startsWith('Lower') ? 'bottom' : 'middle'} third of all predictions (cut-offs {pct(j.bands.lower_below)} and {pct(j.bands.higher_above)}, the ticks on the ring).
                  </p>
                  {j.scenario_note && <p className="mt-2 text-sm text-faint">{j.scenario_note}</p>}
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <MiniStat label="Chance of ≥ 1 job offer at your current stage" value={pct(r.offer.probability)} sub={`${r.offer.model} · dataset ${pct(r.offer.base_rate)}`} />
                    <MiniStat label="Model accuracy (6-month task)" value={`ROC-AUC ${j.roc_auc.toFixed(2)}`} sub="5-fold cross-validation; 0.5 = guessing" />
                  </div>
                  {answers.stage === 'Final-year student' && <p className="mt-3 text-xs text-faint">The offer chance is about today: most final-year students have not received offers yet, so it is usually lower than the 6-month estimate.</p>}
                </div>
              </div>
            </Card>
          </section>

          {/* B. Salary */}
          <section id="salary" className="scroll-mt-24"><Salary r={r} /></section>

          {/* C. Time */}
          <section id="time" className="scroll-mt-24"><TimeToJob m={r.months} /></section>

          {/* D. Factors */}
          <section id="factors" className="scroll-mt-24"><Factors f={r.factors} p={j.probability} meta={meta} /></section>

          {/* E. Plan */}
          <section id="plan" className="scroll-mt-24"><Plan recs={r.recommendations} p={j.probability} /></section>

          {/* Segment */}
          <section id="segment" className="scroll-mt-24"><Segment s={r.segment} meta={meta} /></section>

          {/* Reliability */}
          <section id="reliability" className="scroll-mt-24">
            <Card className="p-6 sm:p-8">
              <SecTitle icon={ShieldCheck} title="Reliability & ethics" />
              <div className="mt-4 space-y-3">
                {r.reliability_notes.map((n) => <Note key={n} tone="warn">{n}</Note>)}
              </div>
              <ul className="mt-5 list-disc space-y-2 pl-5 text-sm text-ink/80">
                <li>These are estimates based on patterns in the available dataset. They do not guarantee whether you will get a job.</li>
                <li>Correlation does not imply causation: the plan shows what the model associates with better outcomes, not proven causes.</li>
                <li>Background answers (income, province, family) describe patterns in the data. They are not personal limitations, and the plan never asks you to change them.</li>
                <li>Most training records are simulated from a small real survey; treat every number as illustrative.</li>
                <li>Your answers were used only for this prediction and are not stored.</li>
              </ul>
            </Card>
          </section>
        </div>
      </div>
    </div>
  )
}

function SecTitle({ icon: I, title, children }) {
  return (
    <div>
      <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/12 text-accent"><I className="h-4 w-4" /></span><h2 className="text-xl font-semibold tracking-tight">{title}</h2></div>
      {children && <p className="mt-2 text-sm text-muted">{children}</p>}
    </div>
  )
}

function MiniStat({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-navy-600 bg-navy-900/60 p-3.5">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-faint">{sub}</div>}
    </div>
  )
}

function Salary({ r }) {
  const s = r.salary
  const bands = Object.keys(s.dataset_share)
  const data = bands.map((b) => ({ band: b, you: s.probabilities[b] ?? 0, all: s.dataset_share[b] }))
  const idx = bands.indexOf(s.predicted)
  return (
    <Card className="p-6 sm:p-8">
      <SecTitle icon={Wallet} title="Expected starting salary">
        Most likely band: <span className="font-medium text-ink">PKR {s.predicted}</span> per month ({pct(s.probabilities[s.predicted])} probability), from the {s.model} salary model.
      </SecTitle>
      <div className="mt-6">
        <div className="mb-2 text-xs text-muted">Monthly salary range (PKR, gross)</div>
        <div className="grid grid-cols-4 gap-1">
          {bands.map((b, i) => (
            <div key={b} className={`rounded-md px-2 py-2.5 text-center text-xs ${i === idx ? 'bg-series-1 font-semibold text-white' : 'bg-navy-700 text-muted'}`}>{b}</div>
          ))}
        </div>
      </div>
      <div className="mt-7">
        <Legend items={[['Your estimate', C.s1], ['Everyone in the data who found work', C.s2]]} />
        <div className="h-60">
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barGap={2}>
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="band" {...axisProps} interval={0} tick={{ fill: C.axis, fontSize: 11 }} />
              <YAxis {...axisProps} tickFormatter={(v) => pct(v)} domain={[0, 1]} />
              <Tooltip cursor={{ fill: 'rgba(148,163,184,.08)' }} content={<TooltipBox fmt={(v) => pct(v)} labelFmt={(l) => `PKR ${l}`} />} />
              <Bar dataKey="you" name="Your estimate" fill={C.s1} radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Bar dataKey="all" name="Everyone who found work" fill={C.s2} radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <p className="mt-3 text-xs text-faint">Salary is estimated for when you start work. The model is a rough guide: it picks the exact band correctly about 4 times in 10 and is within one band 8 times in 10 (cross-validation).</p>
    </Card>
  )
}

function TimeToJob({ m }) {
  const max = 12
  const x = (v) => `${(Math.min(v, max) / max) * 100}%`
  return (
    <Card className="p-6 sm:p-8">
      <SecTitle icon={Clock} title="Time to first job">
        Most graduates in the data who found work started within <span className="text-ink">{m.q25}–{m.q75} months</span> of graduating (median {m.median}).
      </SecTitle>
      {!m.beats_baseline && (
        <Note tone="warn" title="Low reliability" className="mt-5">
          No model we trained predicted this better than simply guessing the median. The {m.model} estimate below ({num(m.estimate, 1)} months) is shown for transparency; rely on the typical range instead.
        </Note>
      )}
      <div className="mt-8 px-1">
        <div className="relative h-20">
          <div className="absolute top-8 h-2 w-full rounded-full bg-navy-600" />
          <div className="absolute top-8 h-2 rounded-full bg-series-1/35" style={{ left: x(m.q25), width: `calc(${x(m.q75)} - ${x(m.q25)})` }} title="Middle half of the data" />
          <Marker left={x(m.median)} label={`Median ${m.median} mo`} top />
          <Marker left={x(m.estimate)} label={`Model: ${num(m.estimate, 1)} mo`} accent />
        </div>
        <div className="mt-6 flex justify-between text-xs text-faint">{[0, 3, 6, 9, 12].map((t) => <span key={t}>{t}{t === 12 ? '+' : ''} mo</span>)}</div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-5 rounded-full bg-series-1/35" /> Middle half of graduates who found work</span>
          <span>Dataset average {num(m.mean, 1)} months</span>
        </div>
      </div>
    </Card>
  )
}

function Marker({ left, label, top, accent }) {
  // a tick across the track at y = 24–48px; the median's label sits above it, the model estimate's below
  return (
    <div className="absolute inset-y-0" style={{ left }}>
      <div className={`absolute top-6 h-6 w-1 -translate-x-1/2 rounded-full ${accent ? 'bg-warning' : 'bg-ink/70'}`} />
      <div className={`absolute -translate-x-1/2 whitespace-nowrap text-xs ${top ? 'top-0 text-muted' : 'top-14 text-[#fcd06a]'}`}>{label}</div>
    </div>
  )
}

function Factors({ f, p, meta }) {
  const rows = [...f.positive, ...f.negative.slice().reverse()]
  const maxAbs = Math.max(0.01, ...rows.map((x) => Math.abs(x.impact)))
  const glob = Object.entries(meta.metrics.job_6m.global_importance).slice(0, 8)
  const gmax = glob[0][1]
  const top = f.positive[0], low = f.negative[0]
  return (
    <Card className="p-6 sm:p-8">
      <SecTitle icon={Scale} title="What is influencing your estimate?">
        SHAP values split your {pct(p)} estimate into the push from each answer, starting from the {pct(f.base_value)} average. Bars show percentage points.
      </SecTitle>
      {(top || low) && (
        <p className="mt-4 text-ink/90">
          {top && <>Your strongest point is <span className="font-medium text-[#9dc3ff]">{top.label.toLowerCase()}</span> ({top.value}). </>}
          {low && <>The biggest drag is <span className="font-medium text-[#f59a9b]">{low.label.toLowerCase()}</span> ({low.value}).</>}
        </p>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-ink"><TrendingUp className="h-4 w-4 text-series-1" /> Raising your estimate</h3>
          <FactorList items={f.positive} maxAbs={maxAbs} sign={1} />
        </div>
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-ink"><TrendingDown className="h-4 w-4 text-negative" /> Lowering your estimate</h3>
          <FactorList items={f.negative} maxAbs={maxAbs} sign={-1} />
        </div>
      </div>
      <div className="mt-8 border-t border-navy-600 pt-6">
        <h3 className="text-sm font-medium text-ink">What matters most across everyone in the data</h3>
        <p className="mt-1 text-xs text-muted">Average size of each answer's SHAP contribution in the 6-month model (all graduates).</p>
        <div className="mt-4 space-y-2">
          {glob.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[150px_1fr_48px] items-center gap-3 text-sm sm:grid-cols-[220px_1fr_56px]">
              <span className="truncate text-muted">{meta.labels[k] || k}</span>
              <div className="h-2 rounded-full bg-navy-600"><div className="h-2 rounded-full bg-series-1/70" style={{ width: `${(v / gmax) * 100}%` }} /></div>
              <span className="text-right tabular-nums text-faint">{(v * 100).toFixed(1)}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

function FactorList({ items, maxAbs, sign }) {
  if (!items.length) return <p className="text-sm text-faint">No answer moved the estimate noticeably in this direction.</p>
  return (
    <ul className="space-y-3">
      {items.map((x) => (
        <li key={x.feature} className="rounded-xl border border-navy-600 bg-navy-900/50 p-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm text-ink">{x.label} <span className="text-muted">· {x.value}</span></span>
            <span className={`shrink-0 text-sm font-medium tabular-nums ${sign > 0 ? 'text-[#9dc3ff]' : 'text-[#f59a9b]'}`}>{pts(x.impact)}</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-navy-600">
            <div className="h-1.5 rounded-full" style={{ width: `${(Math.abs(x.impact) / maxAbs) * 100}%`, background: sign > 0 ? C.s1 : C.neg }} />
          </div>
          {x.background && <p className="mt-2 text-xs text-faint">Background factor — reflects a pattern in the data, not a personal limitation.</p>}
        </li>
      ))}
    </ul>
  )
}

function Plan({ recs, p }) {
  return (
    <Card className="p-6 sm:p-8">
      <SecTitle icon={Lightbulb} title="Your personalised improvement plan">
        Ranked by how much each change raises your 6-month estimate when we change that one answer and re-run the model. Only things you can act on are included.
      </SecTitle>
      {!recs.length ? (
        <Note className="mt-5">Your profile is already strong on every factor you can change; no single change raises the estimate noticeably.</Note>
      ) : (
        <ol className="mt-6 space-y-3">
          {recs.map((x, i) => (
            <li key={x.key} className="grid gap-3 rounded-xl border border-navy-600 bg-navy-900/50 p-4 sm:grid-cols-[32px_1fr_auto] sm:items-center">
              <span className={`grid h-8 w-8 place-items-center rounded-lg text-sm font-semibold ${i < 3 ? 'bg-accent text-white' : 'bg-navy-700 text-muted'}`}>{i + 1}</span>
              <div>
                <div className="font-medium text-ink">{x.action}</div>
                <div className="mt-0.5 text-sm text-muted">{x.why}</div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-sm font-semibold tabular-nums text-[#5fd873]">{pts(x.gain)}</div>
                <div className="text-xs tabular-nums text-faint">{pct(p)} → {pct(x.new_probability)}</div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-faint">Gains are model estimates from patterns in the data, not promises; several changes together do not simply add up.</p>
    </Card>
  )
}

function Segment({ s, meta }) {
  const segs = meta.metrics.segments
  const order = Object.entries(segs).sort((a, b) => b[1].offer_rate - a[1].offer_rate)
  return (
    <Card className="p-6 sm:p-8">
      <SecTitle icon={Users} title="Your profile group">
        K-Means clustering (k = 4) on grades, experience, skills, background and referrals places you in: <span className="font-medium text-ink">{s.name}</span>.
      </SecTitle>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr><th className="pb-2 font-medium">Group</th><th className="pb-2 text-right font-medium">People</th><th className="pb-2 text-right font-medium">Avg CGPA</th><th className="pb-2 text-right font-medium">Internships</th><th className="pb-2 text-right font-medium">English</th><th className="pb-2 font-medium pl-4">Offer rate</th></tr>
          </thead>
          <tbody>
            {order.map(([name, v]) => (
              <tr key={name} className={`border-t border-navy-600 ${name === s.name ? 'text-ink' : 'text-muted'}`}>
                <td className="py-2.5">{name === s.name && <Badge tone="blue" className="mr-2">You</Badge>}{name}</td>
                <td className="py-2.5 text-right tabular-nums">{v.size}</td>
                <td className="py-2.5 text-right tabular-nums">{num(v.cgpa)}</td>
                <td className="py-2.5 text-right tabular-nums">{num(v.internships, 1)}</td>
                <td className="py-2.5 text-right tabular-nums">{num(v.english, 1)}</td>
                <td className="py-2.5 pl-4">
                  <div className="flex items-center gap-2"><div className="h-2 w-24 rounded-full bg-navy-600"><div className="h-2 rounded-full" style={{ width: `${v.offer_rate * 100}%`, background: name === s.name ? C.s1 : C.muted }} /></div><span className="tabular-nums">{pct(v.offer_rate)}</span></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {segs['High-experience, lower-income'] && segs['Low-experience, higher-income'] && (
        <p className="mt-4 text-sm text-muted">
          In the data, lower-income students who built experience reached a {pct(segs['High-experience, lower-income'].offer_rate)} offer rate, close to the {pct(segs['Low-experience, higher-income'].offer_rate)} of higher-income students who did not — experience is the part you control.
        </p>
      )}
    </Card>
  )
}
