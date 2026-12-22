import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, RotateCcw, Shuffle } from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart,
  Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts'
import { demo } from '../lib/demoApi'
import { WHY, FEATURE_WHY, EXPECT } from './demoWhy'
import { StepMap, ProjectMap, IdeaMap, PipelineMap, FeatureMap, ChainMap } from './demoMaps'
import { pct } from '../lib/format'
import { Spinner } from '../components/ui'
import { C, axisProps, TooltipBox } from '../components/chartTheme'

// The presentation: one slide per step of the project, each with what to say and a live demo on the survey data.
const PEOPLE = {
  S: 'Saadia Asghar',
  Z: 'Zakarya Ahmad',
  A: 'Ali Abbas Rehmani',
  ALL: 'All three',
}
const SLIDES = [
  { id: 'title', who: 'S', title: 'What Decides Career Success?', part: 'Start' },
  { id: 'idea', who: 'S', title: 'Our idea and the question', part: '1 · Problem' },
  { id: 'collect', who: 'S', title: 'How we collected the data', part: '2 · Data' },
  { id: 'clean', who: 'S', title: 'Preprocessing, step by step', part: '3 · Preprocessing' },
  { id: 'eda', who: 'S', title: 'Exploring the data', part: '4 · EDA' },
  { id: 'setup', who: 'Z', title: 'How we set up prediction', part: '5 · Prediction' },
  { id: 'lab', who: 'Z', title: 'Live model lab', part: '5 · Prediction' },
  { id: 'compare', who: 'Z', title: 'All models compared, and a check on real people', part: '5 · Prediction' },
  { id: 'cluster', who: 'A', title: 'Clustering students into groups', part: '6 · Clustering' },
  { id: 'rules', who: 'A', title: 'Association rules', part: '7 · Pattern mining' },
  { id: 'fair', who: 'A', title: 'Fairness and ethics', part: '8 · Ethics' },
  { id: 'expect', who: 'ALL', title: 'What we expected, and what we found', part: '' },
  { id: 'chain', who: 'ALL', title: 'From results to conclusions', part: '' },
  { id: 'conclude', who: 'ALL', title: 'What we can and cannot say', part: '' },
  { id: 'recs', who: 'ALL', title: 'What we recommend', part: '9 · Recommendations' },
  { id: 'end', who: 'ALL', title: 'Try it yourself', part: 'End' },
]
const VAR = { cgpa: 'CGPA', tech_skill: 'Technical skill', standing: 'University standing', internships: 'Internships', n_ref_sources: 'Referral sources', certs_ord: 'Certifications', projects_ord: 'Projects', english: 'English', hh_income_ord: 'Household income', parent_edu_ord: 'Parent education', field: 'Field of study', first_gen: 'First in family', career_services: 'Career services', pre_uni: 'Pre-university route', city: 'City size', paid_work: 'Paid work', province: 'Province', gender: 'Gender', uni_type: 'University type', 'cgpa ~ field': 'CGPA across fields' }
const CL = ['#4a1f3d', '#b7791f', '#2f6f73', '#a23b2a', '#5b6b2a', '#7a5c9e', '#3d5a80', '#8c6d46']

export default function Demo() {
  const start = Math.max(0, SLIDES.findIndex((s) => window.location.hash.includes(`s=${s.id}`)))
  const [i, setI] = useState(start)
  const [st, setSt] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    demo.static().then((v) => {
      setSt(v)
      // Warm the live demos in the background so each slide answers quickly during the talk.
      const quiet = () => {}
      demo.cluster(4).catch(quiet); demo.realcheck().catch(quiet); demo.rules({ max_len: 2 }).catch(quiet)
    }).catch((e) => setErr(e.message))
  }, [])
  const go = useCallback((n) => {
    const k = Math.min(SLIDES.length - 1, Math.max(0, n))
    setI(k); window.history.replaceState(null, '', `#/demo?s=${SLIDES[k].id}`); window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    const on = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(i + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(i - 1)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [i, go])

  const s = SLIDES[i]
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <div className="sticky top-16 z-30 border-b border-rule bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-2.5 sm:px-8">
          <select value={i} onChange={(e) => go(Number(e.target.value))} aria-label="Go to slide"
            className="max-w-[16rem] border border-rule bg-paper px-2 py-1.5 text-sm text-ink">
            {SLIDES.map((x, k) => <option key={x.id} value={k}>{k + 1}. {x.title}</option>)}
          </select>
          <div className="text-sm text-muted">Presented by <span className="font-semibold text-ink">{PEOPLE[s.who]}</span></div>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm tabular-nums text-muted">{i + 1} / {SLIDES.length}</span>
            <button onClick={() => go(i - 1)} disabled={i === 0} className="border border-ink p-1.5 disabled:opacity-30" aria-label="Previous slide"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => go(i + 1)} disabled={i === SLIDES.length - 1} className="bg-plum p-1.5 text-white disabled:opacity-30" aria-label="Next slide"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="h-1 bg-panel"><div className="h-1 bg-plum transition-all" style={{ width: `${((i + 1) / SLIDES.length) * 100}%` }} /></div>
      </div>

      <section className="mx-auto w-full max-w-7xl flex-1 px-5 pb-16 pt-10 sm:px-8">
        <h1 className=" text-3xl font-extrabold tracking-[-0.025em] text-ink sm:text-4xl">{s.title}</h1>
        <StepMap id={s.id} />
        <div className="mt-8">
          {err ? <p className="text-brick">The demo server did not answer: {err}</p>
            : !st ? <div className="flex items-center gap-3 text-muted"><Spinner /> Loading the data…</div>
            : <Slide id={s.id} st={st} />}
        </div>
      </section>
      <div className="border-t border-rule">
        <div className="mx-auto flex max-w-7xl justify-between px-5 py-4 text-sm sm:px-8">
          <button onClick={() => go(i - 1)} disabled={i === 0} className="font-semibold text-ink disabled:opacity-30">{i > 0 ? `Previous: ${SLIDES[i - 1].title}` : ''}</button>
          <span className="hidden text-muted sm:block">Use the arrow keys to move between slides</span>
          <button onClick={() => go(i + 1)} disabled={i === SLIDES.length - 1} className="font-semibold text-plum disabled:opacity-30">{i < SLIDES.length - 1 ? `Next: ${SLIDES[i + 1].title}` : ''}</button>
        </div>
      </div>
    </div>
  )
}

function Slide({ id, st }) {
  const map = { title: Title, idea: Idea, collect: Collect, clean: Clean, eda: Eda, setup: Setup, lab: Lab, compare: Compare,
    cluster: Cluster, rules: Rules, fair: Fair, recs: Recs, end: End, expect: Expect, chain: Chain, conclude: Conclude }
  const S = map[id]
  return <><S st={st} />{WHY[id] && <Why rows={WHY[id]} />}</>
}

/* ---------- building blocks ---------- */
function Layout({ points, children, wide }) {
  return (
    <div className={`grid gap-10 ${wide ? '' : 'lg:grid-cols-12'}`}>
      <div className={wide ? '' : 'lg:col-span-4'}>
        <div className="space-y-3">
          {points.filter(Boolean).map((p, k) => Array.isArray(p) ? (
            <div key={k} className="border-b border-rule pb-3 last:border-0">
              <div className="text-[1.05rem] font-bold leading-snug text-ink">{p[0]}</div>
              <div className="mt-0.5 text-[0.95rem] leading-relaxed text-ink/80">{p[1]}</div>
            </div>
          ) : (
            <p key={k} className="text-[0.98rem] leading-relaxed text-ink/85">{p}</p>
          ))}
        </div>
      </div>
      <div className={wide ? '' : 'lg:col-span-8'}>{children}</div>
    </div>
  )
}
function Why({ rows }) {
  return (
    <details className="mt-14 border-t-2 border-ink pt-4">
      <summary className="cursor-pointer text-lg font-bold text-ink">Method choices and alternatives considered</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-ink text-xs text-muted"><th className="w-[24%] py-2 pr-4 font-semibold">What we did</th><th className="w-[40%] py-2 pr-4 font-semibold">Why</th><th className="py-2 font-semibold">Why not the alternative</th></tr></thead>
          <tbody>{rows.map(([a, b, c]) => (
            <tr key={a} className="border-b border-rule align-top"><td className="py-2 pr-4 font-semibold text-ink">{a}</td><td className="py-2 pr-4 text-ink">{b}</td><td className="py-2 text-muted">{c}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </details>
  )
}
function Expect() {
  const tone = { Yes: 'bg-plum text-white', Partly: 'bg-ochre-soft text-ink', No: 'border border-ink text-ink' }
  return (
    <div>
      <p className="max-w-3xl text-lg leading-relaxed text-ink">These were our assumptions at the start of the project, based on the advice students usually hear. This is how each one turned out in the data.</p>
      <div className="mt-6 divide-y divide-rule border-y border-ink">
        {EXPECT.map(([a, f, v]) => (
          <div key={a} className="grid gap-2 py-4 md:grid-cols-12">
            <div className="font-semibold text-ink md:col-span-4">{a}</div>
            <div className="md:col-span-2"><span className={`inline-block whitespace-nowrap px-2 py-0.5 text-xs font-bold ${tone[v]}`}>{v === 'Yes' ? 'Confirmed' : v === 'Partly' ? 'Partly' : 'Not confirmed'}</span></div>
            <div className="text-ink/85 md:col-span-6">{f}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
function Story({ steps, title = 'What we did, in order' }) {
  return (
    <div className="mb-10">
      <div className="mb-2 text-sm font-semibold text-muted">{title}</div>
      <ol className="grid gap-px border border-ink bg-ink" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map(([t, d], k) => (
          <li key={t} className={`flex flex-col bg-paper px-3 py-3 ${k === steps.length - 1 ? 'bg-plum-soft' : ''}`}>
            <span className="text-xs font-bold tabular-nums text-plum">{k + 1}</span>
            <span className="mt-1 text-[0.98rem] font-bold leading-snug text-ink">{t}</span>
            <span className="mt-1 text-sm leading-snug text-ink/80">{d}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
function Takeaway({ children }) {
  return <p className="mt-4 border-t border-rule pt-3 text-[1.02rem] leading-relaxed text-ink"><span className="font-bold">What this shows: </span>{children}</p>
}
function Panel({ title, children, note }) {
  return (
    <div className="border-t border-ink pt-3">
      {title && <h3 className="mb-3 text-base font-bold text-ink">{title}</h3>}
      {children}
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </div>
  )
}
function useLoad(fn, deps) {
  const [v, setV] = useState(null)
  const [busy, setBusy] = useState(false)
  const [e, setE] = useState(null)
  const run = useCallback(async (...a) => {
    setBusy(true); setE(null)
    try { setV(await fn(...a)) } catch (x) { setE(x.message) } finally { setBusy(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return [v, run, busy, e]
}
function Busy({ busy, e }) {
  if (e) return <p className="text-sm text-brick">{e}</p>
  return busy ? <span className="inline-flex items-center gap-2 text-sm text-muted"><Spinner className="h-4 w-4" /> Running on the data…</span> : null
}
function Table({ head, rows, highlight }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-ink text-xs text-muted">{head.map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, k) => (
          <tr key={k} className={`border-b border-rule ${highlight?.(k) ? 'bg-plum-soft' : ''}`}>{r.map((c, j) => <td key={j} className="py-1.5 pr-3 tabular-nums text-ink">{c}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  )
}
function Slider({ label, value, min, max, step, onChange, fmt = (v) => v }) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between text-ink"><span>{label}</span><span className="font-semibold tabular-nums">{fmt(value)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[#4a1f3d]" />
    </label>
  )
}
function Big({ value, label }) {
  return <div className="border-t border-ink pt-2"><div className="text-3xl font-bold tabular-nums text-ink">{value}</div><div className="text-sm text-muted">{label}</div></div>
}
function HBars({ data, x = 'rate', y = 'group', fmt = pct, height, color = C.s1, overall }) {
  return (
    <ResponsiveContainer width="100%" height={height || Math.max(160, data.length * 34 + 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 40 }}>
        <CartesianGrid horizontal={false} stroke={C.grid} />
        <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => pct(v)} {...axisProps} />
        <YAxis type="category" dataKey={y} width={170} {...axisProps} />
        <Tooltip content={<TooltipBox fmt={(v) => fmt(v)} />} />
        {overall != null && <ReferenceLine x={overall} stroke={C.s2} strokeDasharray="4 3" label={{ value: `average ${pct(overall)}`, fill: C.axis, fontSize: 11, position: 'top' }} />}
        <Bar dataKey={x} name="Offer rate" fill={color} label={{ position: 'right', formatter: (v) => fmt(v), fill: '#1a1918', fontSize: 12 }} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ---------- slides ---------- */
function Title({ st }) {
  return (
    <div>
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="max-w-2xl font-serif text-xl leading-relaxed text-ink">
          Which factors go with a Pakistani student getting a first job offer, and can students from lower-income families catch up through skills and experience?
        </p>
        <p className="mt-6 text-muted">DS341 Data Mining, Fall 2026. GIK Institute, Group 12</p>
        <div className="mt-8 grid max-w-xl grid-cols-3 gap-6">
          <Big value={st.collection.real_total} label="real survey responses" />
          <Big value={st.rows.toLocaleString()} label="rows analysed" />
          <Big value="5" label="models compared" />
        </div>
      </div>
      <div className="lg:col-span-5">
        <Panel title="Who presents what">
          <Table head={['Part', 'Presenter']} rows={[
            ['Problem, data collection, preprocessing, EDA', PEOPLE.S],
            ['Prediction models and evaluation', PEOPLE.Z],
            ['Clustering, association rules, fairness', PEOPLE.A],
            ['Recommendations and live demo', PEOPLE.ALL],
          ]} />
        </Panel>
      </div>
    </div>
      <div className="mt-12 border-t border-ink pt-4">
        <h3 className="text-base font-bold text-ink">The project on one page</h3>
        <p className="mt-1 text-sm text-muted">Every branch is one part of the presentation, in the order we present it.</p>
        <div className="mt-4"><ProjectMap /></div>
      </div>
    </div>
  )
}

function Idea() {
  return (
    <>
    <Story title="The project in four lines" steps={[
      ['The question', 'Which factors go with a Pakistani student getting a first job offer?'],
      ['Why it matters', 'Students get mixed advice; universities and NGOs need evidence.'],
      ['What we predict', 'Got at least one job offer: yes or no.'],
      ['How', 'Survey, clean, explore, predict, group, find rules, recommend.'],
    ]} />
    <Layout wide
      points={[
        ['Mixed advice', 'CGPA, a top university, internships or contacts: which really matters?'],
        ['Gap in existing studies', 'One university\'s records, grades only; no income, city or referrals.'],
        ['Our approach', 'Collect evidence directly from Pakistani students.'],
        ['Main target', 'Got at least one job offer (yes/no). Also: job in 6 months, salary, months to job.'],
      ]}>
      <Panel title="How the question breaks down, and the method for each part">
        <IdeaMap />
      </Panel>
    </Layout>
    </>
  )
}

function Collect({ st }) {
  const c = st.collection
  const stages = Object.entries(c.real_by_stage).map(([k, v]) => ({ group: k.startsWith('Other') ? 'Other (screened out)' : k, n: v }))
  return (
    <>
    <Story steps={[
      ['Designed the form', `${c.questions} questions in 3 parts, built from our proposal.`],
      ['Shared it', 'With final-year students and recent graduates.'],
      [`${c.real_total} people answered`, `${c.real_other} were 1st–3rd year ("Other", screened out); ${c.real_in_scope} in scope.`],
      ['Added simulated rows', `${c.simulated_total.toLocaleString()} rows from a rule-based model, to pass the 1,000-row rule.`],
      ['Labelled every row', `"Data source" = Real or Simulated. ${c.rows_total.toLocaleString()} rows in total.`],
    ]} />
    <Layout
      points={[
        ['Own survey', 'No public dataset had background, referrals and job outcomes together.'],
        [`${c.questions} questions, 3 parts`, 'Studies, background, job outcomes; each maps to the proposal.'],
        ['Screening question', '1st–3rd years and 5+ year graduates exit after Q1.'],
        ['Quality and privacy', 'Attention check, key questions required, fully anonymous.'],
        [`${c.real_total} real responses`, 'Augmented to 1,512 rows to meet the 1,000-row rule; every row labelled Real or Simulated.'],
      ]}>
      <div className="grid gap-8 md:grid-cols-2">
        <Panel title="Who answered (real responses)" note="'Other' respondents answered only the first page.">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stages} layout="vertical" margin={{ left: 10, right: 30 }}>
              <XAxis type="number" {...axisProps} allowDecimals={false} />
              <YAxis type="category" dataKey="group" width={190} {...axisProps} />
              <Tooltip content={<TooltipBox />} />
              <Bar dataKey="n" name="People" fill={C.s1} label={{ position: 'right', fill: '#1a1918', fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="The final file">
          <div className="space-y-3">
            <Bar2 label="Real" n={c.real_total} total={c.rows_total} color={C.s1} />
            <Bar2 label="Simulated" n={c.simulated_total} total={c.rows_total} color={C.s2} />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <Big value={c.real_in_scope} label="real people in scope" />
            <Big value={st.real} label="real people left after cleaning" />
          </div>
        </Panel>
      </div>
      <Panel title="The form, part by part">
        <Table head={['Part', 'What it asks', 'Used for']} rows={[
          ['Screening', 'Which best describes you', 'Keeps only final-year students and recent graduates'],
          ['1. Your studies', 'Field, degree, CGPA, university type and standing, internships, projects, certifications, paid work, skills', 'Predictors'],
          ['2. Your background', 'Household income, parent education, first in family, older sibling, where you lived, province, city, laptop, career services, referrals', 'Predictors and fairness'],
          ['3. Your outcomes', 'Interview calls, job offers, job status, months to first job, starting salary', 'Targets only, never inputs'],
        ]} />
      </Panel>
      <Panel title="How the simulated rows relate to the real ones" note="Section 2.2 of the notebook compares them. Results for non-CS fields and public universities rest on simulated rows.">
        <Table head={['', 'Real (19 after cleaning)', 'Simulated (1,164)']} rows={[
          ['Computer Science', '74%', '40%'], ['Private university', '74%', '45%'], ['Top-10 university', '63%', '34%'],
          ['Average CGPA', '3.04', '3.09'], ['Got an offer', '63%', '44%'],
        ]} />
      </Panel>
    </Layout>
    </>
  )
}
function Bar2({ label, n, total, color }) {
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="text-ink">{label}</span><span className="tabular-nums text-ink">{n.toLocaleString()}</span></div>
      <div className="mt-1 h-3 bg-panel"><div className="h-3" style={{ width: `${(n / total) * 100}%`, background: color }} /></div>
    </div>
  )
}

function Clean({ st }) {
  const [k, setK] = useState(18)
  const [r, load, busy, e] = useLoad((i) => demo.respondent(i), [])
  useEffect(() => { load(k) }, [k, load])
  const short = ['Screened out', 'Duplicates', 'Attention check', 'Consistency']
  const funnel = [{ step: 'In the file', left: st.cleaning.start }, ...st.cleaning.steps.map((s, k) => ({ step: `After: ${short[k]}`, left: s.left }))]
  return (
    <div className="space-y-10">
      <Story steps={[
        ['Removed out-of-scope', '326 "Other" rows.'],
        ['Checked quality', '0 duplicates, 0 failed attention checks, 3 impossible rows removed.'],
        ['Filled blanks', 'Median + a "was missing" column.'],
        ['Created columns', 'Months since graduation, 4 referral columns, 4 ordered scores, the target.'],
        ['Encoded and scaled', '28 inputs became 66 model columns.'],
        ['Split', '80% train, 20% test; all fitted on train only.'],
      ]} />
      <div className="grid gap-8 md:grid-cols-2">
        <Panel title="What was missing, and what we did">
          <Table head={['Question', 'Blank', 'Filled with']} rows={[
            ['CGPA (optional)', st.missing.cgpa, 'Median 3.10 + flag'],
            ['Household income ("Prefer not to say")', st.missing.hh_income_ord, 'Median band + flag'],
            ['Parent education', st.missing.parent_edu_ord, 'Median level + flag'],
          ]} />
        </Panel>
        <Panel title="Columns we created">
          <Table head={['New column', 'Made from', 'Meaning']} rows={[
            ['months_since_grad', 'Graduation month and year', 'Time since graduating (negative = not yet)'],
            ['ref_family, ref_friends, ref_alumni', 'Referral tick boxes', '1 if ticked, else 0'],
            ['n_ref_sources', 'Referral tick boxes', 'How many sources (0–3)'],
            ['projects_ord, certs_ord', 'Projects, certifications', 'Ordered score 0, 1, 2'],
            ['hh_income_ord, parent_edu_ord', 'Income, parent education', 'Ordered score 0–3'],
            ['got_offer (target)', 'Job offers', '1 if at least one offer'],
          ]} />
        </Panel>
      </div>
      <Panel title="From the survey file to the model" note="The test set is separated before anything is fitted, so it never influences preprocessing or training.">
        <PipelineMap st={st} />
      </Panel>
      <Layout
        points={[
        ['4 cleaning rules', '1,512 → 1,183 rows; each rule logged with its reason.'],
        ['Missing values', `CGPA ${st.missing.cgpa} blank, income ${st.missing.hh_income_ord} "Prefer not to say": median + a missing flag.`],
        ['Encoding', 'Ordered answers → 0, 1, 2, 3; categories → one-hot; numbers scaled. 28 inputs → 66 columns.'],
        ['No leakage', 'Fitted on training data only; outcome questions never used as inputs.'],
      ]}>
        <Panel title="Rows left after each step">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={funnel} margin={{ left: 0, right: 10, top: 20 }}>
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="step" {...axisProps} interval={0} tick={{ fontSize: 11, fill: C.axis }} />
              <YAxis {...axisProps} />
              <Tooltip content={<TooltipBox />} />
              <Bar dataKey="left" name="Rows left" fill={C.s1} label={{ position: 'top', fill: '#1a1918', fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
          <Table head={['Step', 'Removed', 'Why']} rows={st.cleaning.steps.map((s) => [s.step, s.removed, s.why])} />
        </Panel>
      </Layout>

      <div>
        <div className="flex flex-wrap items-center gap-4">
          <h3 className="text-xl font-bold text-ink">One respondent, before and after</h3>
          <button onClick={() => setK((v) => v + 1)} className="inline-flex items-center gap-2 border border-ink px-3 py-1.5 text-sm font-semibold"><Shuffle className="h-4 w-4" /> Show another respondent</button>
          <button onClick={() => setK(Math.floor(Math.random() * st.rows))} className="text-sm font-semibold text-plum underline underline-offset-4">Random</button>
          <Busy busy={busy} e={e} />
        </div>
        {r && (
          <div className="mt-4 grid gap-8 lg:grid-cols-3">
            <Panel title={`1. Raw answers (${r.id}, ${r.source})`}>
              <Table head={['Question', 'Answer']} rows={r.raw.map((x) => [x.question, x.answer ?? <span className="text-faint">blank</span>])} />
            </Panel>
            <Panel title="2. Engineered numbers">
              <Table head={['Feature', 'Value']} rows={r.engineered.map((x) => [x.meaning, x.value ?? <span className="text-brick">missing, filled with median</span>])} />
              <p className="mt-2 text-xs text-muted">Target: got an offer = <b>{r.target ? 'Yes (1)' : 'No (0)'}</b></p>
            </Panel>
            <Panel title={`3. What the model sees (${r.n_columns} columns)`} note="Scaled numbers, missing flags, and only the one-hot columns that are 1 for this person.">
              <div className="max-h-[28rem] overflow-y-auto">
                <Table head={['Column', 'Value']} rows={r.model_input.map((x) => [x.column, x.value])} />
              </div>
            </Panel>
          </div>
        )}
      </div>

      <Panel title="Outliers (IQR rule): reviewed, not deleted" note="Values like 7 internships or 18 months to a job are possible answers, so we kept them. Tree models are not affected by them.">
        <Table head={['Variable', 'Q1', 'Q3', 'Lower fence', 'Upper fence', 'Outliers', 'Min', 'Max']}
          rows={st.iqr.map((q) => [q.variable, q.q1, q.q3, q.low, q.high, q.outliers, q.min, q.max])} />
      </Panel>
    </div>
  )
}

const FACTORS = [
  ['standing', 'University standing'], ['cgpa', 'CGPA'], ['internships', 'Internships'], ['tech_skill', 'Technical skill'],
  ['english', 'English'], ['n_ref_sources', 'Number of referral sources'], ['hh_income', 'Household income'], ['field', 'Field of study'],
  ['first_gen', 'First in family'], ['uni_type', 'University type'], ['gender', 'Gender'], ['province', 'Province'], ['city', 'City size'],
  ['career_services', 'Career services'], ['paid_work', 'Paid work'],
]
function Eda({ st }) {
  const [f, setF] = useState('standing')
  const [r, load, busy, e] = useLoad((x) => demo.eda(x), [])
  useEffect(() => { load(f) }, [f, load])
  const ors = st.odds_ratios.filter((o) => !o.term.startsWith('gender') && o.term !== 'months_since_grad').slice(0, 12)
    .map((o) => ({ ...o, term: o.term.replace(/_/g, ' ').replace(/^(standing|uni type|field) /, '$1: ').replace(' ord', '').replace('n ref sources', 'referral sources') }))
  return (
    <div className="space-y-12">
      <Story steps={[
        ['Offer rate per group', 'Pick a factor; bars are computed live from 1,183 students.'],
        ['Is the difference real?', 'Chi-square for categories, Mann-Whitney for numbers, Holm-corrected.'],
        ['How big is it?', 'Effect size: CGPA 0.49 is the largest; gender 0.03 is none.'],
        ['All factors together', 'Odds ratios: top-10 university 5.7×; income 1.04, not significant.'],
      ]} />
      <Panel title="Key numbers">
        <Table head={['Factor', 'Lowest group', 'Highest group']} rows={[
          ['CGPA', 'up to 2.5: 6%', 'above 3.4: 73%'], ['University standing', 'Mid-tier: 20%', 'Top 10: 67%'],
          ['Internships', 'none: 27%', '4 or more: about 73%'], ['Referral sources', 'none: 30%', 'two: 67%'],
          ['Household income', 'below 50k: 26%', 'above 150k: 53%'], ['Gender', 'Male: 43%', 'Female: 45% (no real difference)'],
        ]} />
      </Panel>
      <Layout
        points={[
        ['Strongest factors', 'CGPA, technical skill, university standing, internships, referrals.'],
        ['No real difference', 'Gender, province, university type.'],
        ['Tests', 'Chi-square for categories, Mann-Whitney for numbers, Holm-corrected.'],
        ['Income', 'Matters alone, but not once experience is included (odds ratio 1.04).'],
      ]}>
        <div className="flex flex-wrap items-center gap-3">
          <select value={f} onChange={(x) => setF(x.target.value)} className="border border-ink px-2 py-1.5 text-sm">
            {FACTORS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <Busy busy={busy} e={e} />
        </div>
        {r && (
          <div className="mt-4">
            <HBars data={r.groups.map((g) => ({ ...g, group: `${g.group} (${g.n})` }))} overall={r.overall} />
            {(() => {
              const g = r.groups.filter((x) => x.n >= 20 && x.group !== 'Missing')
              const hi = g.reduce((a, b) => (b.rate > a.rate ? b : a), g[0]); const lo = g.reduce((a, b) => (b.rate < a.rate ? b : a), g[0])
              return hi && lo && <Takeaway>{pct(hi.rate)} of students in "{hi.group}" got an offer, compared with {pct(lo.rate)} in "{lo.group}". The dashed line is the average for everyone ({pct(r.overall)}).</Takeaway>
            })()}
            {r.test && (
              <p className="mt-2 text-sm text-ink">
                {r.test.test} test: {r.test.effect} = <b>{r.test.size}</b>, Holm p = {r.test.p_holm}. {r.test.significant ? 'A real difference.' : 'Not significant: could be chance.'}
              </p>
            )}
          </div>
        )}
      </Layout>
      <div className="grid gap-10 lg:grid-cols-2">
        <Panel title="All tests, strongest first" note="Effect size: rank-biserial r for numbers, Cramér's V for categories.">
          <div className="max-h-96 overflow-y-auto">
            <Table head={['Factor', 'Test', 'Effect size', 'Real difference?']} rows={st.tests.map((t) => [VAR[t.variable] || t.variable, t.test, t.size, t.significant ? 'Yes' : 'No'])}
              highlight={(k) => st.tests[k].significant} />
          </div>
        </Panel>
        <Panel title="Everything at once: odds ratios from logistic regression" note={`Controls for all factors together (n = ${st.n}, pseudo-R² ${st.pseudo_r2}). Above 1 raises the odds of an offer. Household income: OR ${st.odds_ratios.find((o) => o.term.startsWith('income'))?.or}, not significant once experience is included.`}>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={ors} layout="vertical" margin={{ left: 10, right: 40 }}>
              <CartesianGrid horizontal={false} stroke={C.grid} />
              <XAxis type="number" scale="log" domain={[0.2, 8]} ticks={[0.25, 0.5, 1, 2, 4, 8]} {...axisProps} />
              <YAxis type="category" dataKey="term" width={200} {...axisProps} tick={{ fontSize: 11, fill: C.axis }} />
              <ReferenceLine x={1} stroke="#1a1918" />
              <Tooltip content={<TooltipBox />} />
              <Bar dataKey="or" name="Odds ratio">
                {ors.map((o) => <Cell key={o.term} fill={o.or >= 1 ? C.s1 : C.neg} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  )
}

function Setup({ st }) {
  return (
    <div className="space-y-12">
    <div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <Big value="34" label="questions in the survey" />
        <Big value="28" label="used as model inputs" />
        <Big value="66" label="columns after encoding" />
        <Big value="1" label="main target: got an offer" />
      </div>
      <Panel title="What goes in, and what comes out">
        <FeatureMap />
      </Panel>
    </div>
    <Layout
      points={[
        ['Classification', `Target: got an offer, yes/no (${pct(st.offer_rate)} yes).`],
        ['80/20 stratified split', '946 to train, 237 locked away to test once.'],
        ['5-fold cross-validation', 'Used to tune each model on the training part only.'],
        ['Baseline', 'Always guesses "no offer": 56% accuracy, ROC-AUC 0.50.'],
        ['Main score: ROC-AUC', 'Plus precision, recall, F1 and the confusion matrix.'],
      ]}>
      <div className="grid gap-6 sm:grid-cols-2">
        {[
          ['Logistic Regression', 'Adds up the effect of each factor. Gives odds ratios we can explain.', 'C (regularisation)'],
          ['Naive Bayes', 'Assumes factors are independent. Fast, high recall.', 'variance smoothing'],
          ['KNN', 'Looks at the most similar students.', 'k neighbours, weighting'],
          ['Decision Tree', 'If-then splits. Easiest to draw and explain.', 'max depth, min samples per leaf'],
          ['Random Forest', 'Many trees voting. Handles interactions.', 'number of trees, depth, leaf size'],
          ['Baseline', 'Always predicts the most common answer.', 'none'],
        ].map(([t, d, p]) => (
          <div key={t} className="border-t border-ink pt-3">
            <div className="font-bold text-ink">{t}</div>
            <p className="mt-1 text-sm text-ink/85">{d}</p>
            <p className="mt-1 text-xs text-muted">Tuned: {p}</p>
          </div>
        ))}
      </div>
      <Panel title="The 28 inputs every model uses" note="Laptop and the attention check were dropped: after cleaning everyone gave the same answer. Outcome questions are never inputs, so the model cannot cheat.">
        <Table head={['Group', 'Inputs', 'Why we included it']} rows={FEATURE_WHY} />
      </Panel>
      <Panel title="Metrics in one line each">
        <Table head={['Metric', 'Meaning']} rows={[
          ['Accuracy', 'Share of all predictions that are right'],
          ['Precision', 'Of the students we said would get an offer, how many did'],
          ['Recall', 'Of the students who got an offer, how many we found'],
          ['F1', 'Balance of precision and recall'],
          ['ROC-AUC', 'Chance a random yes-student is ranked above a random no-student. 0.5 = guessing'],
        ]} />
      </Panel>
    </Layout>
    </div>
  )
}

const PARAMS = {
  'Logistic Regression': [{ k: 'C', label: 'C (smaller = simpler model)', min: -3, max: 2, step: 1, def: -1, log: true }],
  'Naive Bayes': [{ k: 'log_var_smoothing', label: 'Variance smoothing (10^x)', min: -9, max: 0, step: 1, def: -1 }],
  KNN: [{ k: 'n_neighbors', label: 'k neighbours', min: 1, max: 101, step: 2, def: 51 }, { k: 'weights', label: 'Weighting', options: ['distance', 'uniform'], def: 'distance' }],
  'Decision Tree': [{ k: 'max_depth', label: 'Max depth', min: 1, max: 15, step: 1, def: 8 }, { k: 'min_samples_leaf', label: 'Min samples per leaf', min: 1, max: 60, step: 1, def: 20 }],
  'Random Forest': [{ k: 'n_estimators', label: 'Number of trees', min: 10, max: 300, step: 10, def: 300 }, { k: 'max_depth', label: 'Max depth', min: 2, max: 15, step: 1, def: 6 }, { k: 'min_samples_leaf', label: 'Min samples per leaf', min: 1, max: 30, step: 1, def: 1 }],
}
const defaults = (m) => Object.fromEntries(PARAMS[m].map((p) => [p.k, p.def]))

function Lab() {
  const [model, setModel] = useState('Logistic Regression')
  const [par, setPar] = useState(defaults('Logistic Regression'))
  const [testSize, setTestSize] = useState(0.2)
  const [threshold, setThreshold] = useState(0.5)
  const [target, setTarget] = useState('got_offer')
  const [student, setStudent] = useState(0)
  const [r, run, busy, e] = useLoad((b) => demo.train(b), [])
  const send = useMemo(() => {
    const p = { ...par }
    PARAMS[model].forEach((d) => { if (d.log) p[d.k] = 10 ** p[d.k] })
    return { model, params: p, test_size: testSize, threshold, target, student, cv: model !== 'Random Forest' }
  }, [model, par, testSize, threshold, target, student])
  useEffect(() => { const t = setTimeout(() => run(send), 450); return () => clearTimeout(t) }, [send, run])
  const pick = (m) => { setModel(m); setPar(defaults(m)) }
  return (
    <div>
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-4">
        <div>
          <div className="text-sm font-semibold text-ink">Target</div>
          <div className="mt-1 flex gap-2">
            {[['got_offer', 'Got an offer'], ['job_6m', 'Job within 6 months']].map(([k, l]) => (
              <button key={k} onClick={() => setTarget(k)} className={`border px-3 py-1.5 text-sm ${target === k ? 'border-plum bg-plum text-white' : 'border-ink'}`}>{l}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm font-semibold text-ink">Model</div>
          <div className="mt-1 flex flex-wrap gap-2">
            {Object.keys(PARAMS).map((m) => (
              <button key={m} onClick={() => pick(m)} className={`border px-3 py-1.5 text-sm ${model === m ? 'border-plum bg-plum text-white' : 'border-ink'}`}>{m}</button>
            ))}
          </div>
        </div>
        <div className="space-y-4 border-t border-rule pt-4">
          {PARAMS[model].map((p) => p.options ? (
            <label key={p.k} className="block text-sm">{p.label}
              <select value={par[p.k]} onChange={(x) => setPar({ ...par, [p.k]: x.target.value })} className="ml-2 border border-ink px-2 py-1">{p.options.map((o) => <option key={o}>{o}</option>)}</select>
            </label>
          ) : (
            <Slider key={p.k} label={p.label} value={par[p.k]} min={p.min} max={p.max} step={p.step} onChange={(v) => setPar({ ...par, [p.k]: v })}
              fmt={(v) => p.log ? String(10 ** v) : v} />
          ))}
          <Slider label="Test set size" value={testSize} min={0.1} max={0.4} step={0.05} onChange={setTestSize} fmt={(v) => pct(v)} />
          <Slider label="Decision threshold" value={threshold} min={0.2} max={0.8} step={0.05} onChange={setThreshold} fmt={(v) => v.toFixed(2)} />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => run(send)} disabled={busy} className="inline-flex items-center gap-2 bg-plum px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Play className="h-4 w-4" /> Train again</button>
          <button onClick={() => { setPar(defaults(model)); setTestSize(0.2); setThreshold(0.5) }} className="inline-flex items-center gap-1 text-sm text-muted"><RotateCcw className="h-3.5 w-3.5" /> Tuned settings</button>
        </div>
        <Busy busy={busy} e={e} />
        <p className="text-sm text-ink/85">Every change retrains the model on the survey data within a few seconds. Try a very deep decision tree (overfitting), or a lower threshold (more recall, less precision).</p>
      </div>
      <div className="lg:col-span-8">
        {r && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
              <Big value={r.test.roc_auc.toFixed(3)} label={`test ROC-AUC (baseline ${r.baseline.roc_auc})`} />
              <Big value={pct(r.test.accuracy, 1)} label={`accuracy (baseline ${pct(r.baseline.accuracy, 1)})`} />
              <Big value={r.cv_roc_auc ?? '–'} label="5-fold CV ROC-AUC (train)" />
              <Big value={`${r.train_ms} ms`} label={`trained on ${r.train_size}, tested on ${r.test_size}`} />
            </div>
            <Takeaway>
              Take one student who got an offer and one who did not: {r.model} gives the first a higher chance {pct(r.test.roc_auc)} of the time (guessing gives 50%).
              Of the students who really got an offer, it finds {pct(r.test.recall)}; when it says "offer", it is right {pct(r.test.precision)} of the time.
            </Takeaway>
            <div className="grid gap-8 md:grid-cols-2">
              <Panel title="Model vs baseline on the test set">
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={['accuracy', 'precision', 'recall', 'f1', 'roc_auc'].map((k) => ({ m: k === 'roc_auc' ? 'ROC-AUC' : k[0].toUpperCase() + k.slice(1), model: r.test[k], base: r.baseline[k] }))}>
                    <CartesianGrid vertical={false} stroke={C.grid} />
                    <XAxis dataKey="m" {...axisProps} />
                    <YAxis domain={[0, 1]} {...axisProps} />
                    <Tooltip content={<TooltipBox fmt={(v) => v.toFixed(3)} />} />
                    <Bar dataKey="model" name={r.model} fill={C.s1} />
                    <Bar dataKey="base" name="Baseline" fill={C.muted} />
                  </BarChart>
                </ResponsiveContainer>
              </Panel>
              <Panel title="ROC curve" note="Each point is one possible cut-off. The closer the line runs to the top-left corner, the better; the dashed line is guessing.">
                <ResponsiveContainer width="100%" height={230}>
                  <LineChart data={r.roc} margin={{ right: 10 }}>
                    <CartesianGrid stroke={C.grid} />
                    <XAxis dataKey="fpr" type="number" domain={[0, 1]} {...axisProps} label={{ value: 'False positive rate', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                    <YAxis domain={[0, 1]} {...axisProps} />
                    <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke={C.muted} strokeDasharray="4 3" />
                    <Line dataKey="tpr" name="True positive rate" stroke={C.s1} dot={false} strokeWidth={2} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </Panel>
              <Panel title="Confusion matrix (test set)">
                <Confusion cm={r.confusion} />
              </Panel>
              <Panel title="What the model leans on" note="Share of the model's weight by survey question (coefficients or tree importance).">
                {r.importance ? <HBars data={r.importance} x="weight" y="feature" fmt={(v) => pct(v)} /> : <p className="text-sm text-muted">{r.model} has no built-in importance; it compares students directly.</p>}
              </Panel>
            </div>

          </div>
        )}
      </div>
    </div>
      {r?.explain && <div className="mt-14"><Explain x={r.explain} model={r.model} next={() => setStudent((v) => v + 1)} /></div>}
    </div>
  )
}
const HOW = {
  'Logistic Regression': 'Gives each factor a weight. It adds up the weights for a student and turns the total into a chance between 0 and 1. A positive weight raises the chance of an offer, a negative one lowers it.',
  'Naive Bayes': 'Learns how each factor is spread out among students who got an offer and those who did not. For a new student it asks: which group do these answers look more like? It treats every factor as independent.',
  KNN: 'Finds the k students in the training data whose answers are most similar, and lets them vote. The share of neighbours who got an offer is the predicted chance.',
  'Decision Tree': 'Asks one yes/no question at a time, always the question that best separates offer from no offer. Each box shows how many students reach it and what share of them got an offer.',
  'Random Forest': 'Builds many decision trees, each on a random sample of students and questions, and averages their votes. More trees make it steadier, up to a point.',
}
function Explain({ x, model, next }) {
  return (
    <div className="border-t-2 border-ink pt-4">
      <h3 className="text-xl font-bold text-ink">How {model} decides</h3>
      <p className="mt-1 max-w-3xl text-[0.98rem] leading-relaxed text-ink/85">{HOW[model]}</p>
      <div className="mt-5">
        {x.kind === 'lr' && (
          <Panel title="The weights the model learned (top and bottom)" note="Odds ×: how many times the odds of an offer are multiplied for one standard deviation more (numbers) or for being in that group (categories). Changing C changes these live: a small C shrinks every weight toward zero.">
            <ResponsiveContainer width="100%" height={Math.max(260, x.coefs.length * 26)}>
              <BarChart data={x.coefs} layout="vertical" margin={{ left: 10, right: 50 }}>
                <CartesianGrid horizontal={false} stroke={C.grid} />
                <XAxis type="number" {...axisProps} />
                <YAxis type="category" dataKey="term" width={290} {...axisProps} tick={{ fontSize: 11, fill: C.axis }} />
                <ReferenceLine x={0} stroke="#1a1918" />
                <Tooltip content={<TooltipBox fmt={(v, p) => `${v} (odds × ${p.payload.odds})`} />} />
                <Bar dataKey="coef" name="Weight" label={{ position: 'right', fontSize: 11, fill: '#1a1918', formatter: (v) => `×${Math.exp(v).toFixed(2)}` }}>
                  {x.coefs.map((c) => <Cell key={c.term} fill={c.coef >= 0 ? C.s1 : C.neg} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        )}
        {x.kind === 'nb' && (
          <Panel title="What the model assumes about each group" note={`Bell curves the model fitted for students without an offer (ochre) and with an offer (plum). Where the plum curve is higher, that value points toward an offer. ${pct(x.prior_yes)} of training students got an offer (the prior).`}>
            <div className="grid gap-6 sm:grid-cols-2">
              {x.features.map((f) => (
                <div key={f.feature}>
                  <div className="text-sm font-semibold text-ink">{f.feature} <span className="font-normal text-muted">(average {f.mean_no} without an offer, {f.mean_yes} with one)</span></div>
                  <ResponsiveContainer width="100%" height={150}>
                    <LineChart data={f.curve}><XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} {...axisProps} tickFormatter={(v) => v.toFixed(1)} /><YAxis hide />
                      <Line dataKey="no" name="No offer" stroke={C.s2} dot={false} strokeWidth={2} isAnimationActive={false} />
                      <Line dataKey="yes" name="Offer" stroke={C.s1} dot={false} strokeWidth={2} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ))}
            </div>
          </Panel>
        )}
        {x.kind === 'knn' && (
          <div className="grid gap-8 md:grid-cols-5">
            <div className="md:col-span-3">
              <Panel title={`Test student ${x.student + 1} of ${x.n_test} and their ${x.k} nearest neighbours`} note="Students drawn in 2D (PCA of all 66 columns). Light dots: training students. Bold dots: the neighbours. Black square: the student being predicted. Plum = got an offer, ochre = did not.">
                <ResponsiveContainer width="100%" height={300}>
                  <ScatterChart>
                    <CartesianGrid stroke={C.grid} />
                    <XAxis dataKey="x" type="number" {...axisProps} /><YAxis dataKey="y" type="number" {...axisProps} width={35} />
                    <ZAxis range={[16, 16]} />
                    <Scatter data={x.points.filter((p) => p.o)} fill={C.s1} fillOpacity={0.15} isAnimationActive={false} />
                    <Scatter data={x.points.filter((p) => !p.o)} fill={C.s2} fillOpacity={0.15} isAnimationActive={false} />
                    <Scatter data={x.neighbours} isAnimationActive={false} shape={(p) => <circle cx={p.cx} cy={p.cy} r={5} fill={p.payload.o ? '#4a1f3d' : '#b7791f'} stroke="#fff" />} />
                    <Scatter data={[x.me]} isAnimationActive={false} shape={(p) => <rect x={p.cx - 7} y={p.cy - 7} width={14} height={14} fill="#1a1918" stroke="#fff" strokeWidth={2} />} />
                  </ScatterChart>
                </ResponsiveContainer>
              </Panel>
            </div>
            <div className="space-y-4 md:col-span-2">
              <Panel title="The vote">
                <div className="flex h-8 w-full">
                  <div className="flex items-center justify-center bg-plum text-sm font-semibold text-white" style={{ width: `${(x.yes / x.k) * 100}%` }}>{x.yes} offer</div>
                  <div className="flex items-center justify-center bg-ochre-soft text-sm font-semibold text-ink" style={{ width: `${(x.no / x.k) * 100}%` }}>{x.no} no</div>
                </div>
                <p className="mt-2 text-sm text-ink">Predicted chance <b>{pct(x.chance)}</b> (distance-weighted). Actually: <b>{x.actual ? 'got an offer' : 'no offer'}</b>.</p>
              </Panel>
              <Table head={['This student', '']} rows={Object.entries(x.profile).map(([k, v]) => [k, v ?? '–'])} />
              <button onClick={next} className="inline-flex items-center gap-2 border border-ink px-3 py-1.5 text-sm font-semibold"><Shuffle className="h-4 w-4" /> Next student</button>
            </div>
          </div>
        )}
        {x.kind === 'tree' && (
          <Panel title={`The tree (first 3 levels of ${x.depth}, ${x.leaves} leaves)`} note={`Each box: the question, how many training students reach it, and the share with an offer (darker = higher). Training accuracy ${pct(x.train_acc, 1)} vs test ${pct(x.test_acc, 1)}: a big gap means the tree memorised the training data (overfitting). Change the depth to see it.`}>
            <div className="overflow-x-auto pb-2"><div className="mx-auto w-max"><TreeNode n={x.root} /></div></div>
          </Panel>
        )}
        {x.kind === 'rf' && (
          <div className="grid gap-8 md:grid-cols-5">
            <div className="md:col-span-3">
              <Panel title="Test ROC-AUC as trees are added" note="One tree alone is weak; averaging many makes the forest stronger until it levels off.">
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={x.curve}><CartesianGrid stroke={C.grid} /><XAxis dataKey="trees" type="number" {...axisProps} /><YAxis domain={[0.6, 0.9]} {...axisProps} width={40} />
                    <Tooltip content={<TooltipBox fmt={(v) => v.toFixed(3)} />} />
                    <Line dataKey="auc" name="ROC-AUC" stroke={C.s1} strokeWidth={2} isAnimationActive={false} /></LineChart>
                </ResponsiveContainer>
              </Panel>
            </div>
            <div className="space-y-4 md:col-span-2">
              <Panel title="One test student: how the trees voted">
                <div className="flex h-8 w-full">
                  <div className="flex items-center justify-center bg-plum text-sm font-semibold text-white" style={{ width: `${(x.votes_yes / x.votes) * 100}%` }}>{x.votes_yes}</div>
                  <div className="flex items-center justify-center bg-ochre-soft text-sm font-semibold text-ink" style={{ width: `${(1 - x.votes_yes / x.votes) * 100}%` }}>{x.votes - x.votes_yes}</div>
                </div>
                <p className="mt-2 text-sm text-ink">{x.votes_yes} of {x.votes} trees say offer.</p>
              </Panel>
              <Table head={['Accuracy', '']} rows={[['Training data', pct(x.train_acc, 1)], ['Test data', pct(x.test_acc, 1)]]} />
              <button onClick={next} className="inline-flex items-center gap-2 border border-ink px-3 py-1.5 text-sm font-semibold"><Shuffle className="h-4 w-4" /> Next student</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
function TreeNode({ n }) {
  const shade = `rgba(74,31,61,${0.12 + n.rate * 0.75})`
  const box = (
    <div className="w-[8.6rem] border border-ink px-1.5 py-1.5 text-center text-xs" style={{ background: shade, color: n.rate > 0.55 ? '#fff' : '#1a1918' }}>
      {n.rule && <div className="font-semibold">{n.rule}</div>}
      <div>{n.samples} students, {pct(n.rate)} got an offer</div>
      {n.leaf && n.more && <div className="opacity-75">deeper levels hidden</div>}
    </div>
  )
  if (n.leaf) return box
  return (
    <div className="flex flex-col items-center">
      {box}
      <div className="mt-2 flex gap-2">
        <div className="flex flex-col items-center"><span className="mb-1 text-[11px] font-semibold text-muted">{n.left_label}</span><TreeNode n={n.left} /></div>
        <div className="flex flex-col items-center"><span className="mb-1 text-[11px] font-semibold text-muted">{n.right_label}</span><TreeNode n={n.right} /></div>
      </div>
    </div>
  )
}

function Confusion({ cm }) {
  const cells = [['No offer predicted, really no', cm[0][0], true], ['Offer predicted, really no', cm[0][1], false], ['No offer predicted, really offer', cm[1][0], false], ['Offer predicted, really offer', cm[1][1], true]]
  return (
    <div>
      <div className="grid grid-cols-[auto_1fr_1fr] text-sm">
        <div />
        <div className="pb-1 text-center text-xs text-muted">Predicted no</div>
        <div className="pb-1 text-center text-xs text-muted">Predicted offer</div>
        {[0, 1].map((row) => (
          <div key={row} className="contents">
            <div className="flex items-center pr-2 text-xs text-muted">{row ? 'Actually offer' : 'Actually no'}</div>
            {[0, 1].map((col) => {
              const [label, v, ok] = cells[row * 2 + col]
              return <div key={col} title={label} className={`m-0.5 py-5 text-center text-2xl font-bold tabular-nums ${ok ? 'bg-plum text-white' : 'bg-ochre-soft text-ink'}`}>{v}</div>
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Dark = correct. {cm[1][0]} students who got an offer were missed; {cm[0][1]} were false alarms.</p>
    </div>
  )
}

function Compare() {
  const [r, run, busy, e] = useLoad(() => demo.compare({}), [])
  const [rc, runRc, busyRc, eRc] = useLoad(() => demo.realcheck(), [])
  useEffect(() => { run(); runRc() }, [run, runRc])
  return (
    <div className="space-y-12">
      <Layout
        points={[
        ['All beat the baseline', 'Retrained live on the same split.'],
        ['Logistic Regression wins', 'ROC-AUC 0.86, best on cross-validation, easy to explain.'],
        ['Naive Bayes', 'Highest recall: finds the most students who got offers.'],
        ['Decision Tree', 'Weakest, but readable as if-then rules.'],
      ]}>
        <div className="flex items-center gap-3"><button onClick={() => run()} className="inline-flex items-center gap-2 border border-ink px-3 py-1.5 text-sm font-semibold"><Play className="h-4 w-4" /> Train all again</button><Busy busy={busy} e={e} /></div>
        {r && (
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={r.rows} layout="vertical" margin={{ left: 10, right: 40 }}>
                <CartesianGrid horizontal={false} stroke={C.grid} />
                <XAxis type="number" domain={[0, 1]} {...axisProps} />
                <YAxis type="category" dataKey="model" width={150} {...axisProps} />
                <Tooltip content={<TooltipBox fmt={(v) => v.toFixed(3)} />} />
                <Bar dataKey="roc_auc" name="Test ROC-AUC" label={{ position: 'right', fill: '#1a1918', fontSize: 12, formatter: (v) => v.toFixed(3) }}>
                  {r.rows.map((x) => <Cell key={x.model} fill={x.model.startsWith('Baseline') ? C.muted : x.model === 'Logistic Regression' ? C.s1 : C.s2} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <Table head={['Model', 'Accuracy', 'Precision', 'Recall', 'F1', 'ROC-AUC']} rows={r.rows.map((x) => [x.model, x.accuracy, x.precision, x.recall, x.f1, x.roc_auc])}
              highlight={(k) => r.rows[k].model === 'Logistic Regression'} />
            {(() => {
              const m = r.rows.filter((x) => !x.model.startsWith('Baseline')); const best = m.reduce((a, b) => (b.roc_auc > a.roc_auc ? b : a)); const rec = m.reduce((a, b) => (b.recall > a.recall ? b : a))
              return <Takeaway>{best.model} ranks students best (ROC-AUC {best.roc_auc}). {rec.model} finds the most students who got offers (recall {pct(rec.recall)}). Every model beats the baseline, which never predicts an offer.</Takeaway>
            })()}
          </div>
        )}
      </Layout>
      <Layout
        points={[
        ['Check on real people', 'Trained on simulated rows only, then predicted the real respondents.'],
        rc && [`${rc.correct} of ${rc.n} correct`, `ROC-AUC ${rc.roc_auc}: no better than guessing.`],
        rc && ['Why', `Real respondents report more offers (${pct(rc.real_offer_rate)} vs ${pct(rc.sim_offer_rate)}).`],
        ['Conclusion', 'The method works; the patterns need more real data.'],
      ]}>
        <Busy busy={busyRc} e={eRc} />
        {rc && (
          <div className="max-h-96 overflow-y-auto">
            <Table head={['ID', 'Stage', 'CGPA', 'Internships', 'Actual', 'Model chance', 'Right?']}
              rows={rc.rows.map((x) => [x.id, x.stage, x.cgpa ?? '–', x.internships, x.actual ? 'Offer' : 'No', pct(x.chance), x.actual === x.predicted ? 'Yes' : 'No'])}
              highlight={(k) => rc.rows[k].actual !== rc.rows[k].predicted} />
          </div>
        )}
      </Layout>
    </div>
  )
}

function Cluster() {
  const [k, setK] = useState(4)
  const [r, load, busy, e] = useLoad((x) => demo.cluster(x), [])
  useEffect(() => { load(k) }, [k, load])
  return (
    <div className="space-y-10">
      <Layout
        points={[
        ['K-Means, 9 features', 'Background and experience only; job outcomes left out.'],
        ['Best k = 2', 'Highest silhouette (0.18); Gower and K-Prototypes agree.'],
        ['k = 4 for the story', 'Separates experience from income.'],
        ['Key finding', 'Experienced lower-income students ≈ less experienced higher-income students (45% vs 42%).'],
      ]}>
        <Slider label="Number of clusters (k)" value={k} min={2} max={8} step={1} onChange={setK} />
        <div className="mt-2"><Busy busy={busy} e={e} /></div>
        {r && (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <Panel title="Elbow: inertia by k">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={r.elbow}><CartesianGrid stroke={C.grid} /><XAxis dataKey="k" {...axisProps} /><YAxis {...axisProps} width={50} />
                  <Tooltip content={<TooltipBox />} /><ReferenceLine x={k} stroke={C.s2} />
                  <Line dataKey="inertia" name="Inertia" stroke={C.s1} strokeWidth={2} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </Panel>
            <Panel title={`Silhouette by k (this k: ${r.silhouette})`}>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={r.elbow}><CartesianGrid stroke={C.grid} /><XAxis dataKey="k" {...axisProps} /><YAxis {...axisProps} width={50} domain={[0, 0.25]} ticks={[0, 0.05, 0.1, 0.15, 0.2, 0.25]} />
                  <Tooltip content={<TooltipBox />} /><ReferenceLine x={k} stroke={C.s2} />
                  <Line dataKey="silhouette" name="Silhouette" stroke={C.s1} strokeWidth={2} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </Panel>
          </div>
        )}
      </Layout>
      {r && (
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
          <Panel title="Students in 2D (PCA), coloured by cluster" note={`500 students shown. The two axes keep ${pct(r.explained[0] + r.explained[1])} of the variation. Large dots are cluster centres.`}>
              <ResponsiveContainer width="100%" height={320}>
                <ScatterChart margin={{ right: 10 }}>
                  <CartesianGrid stroke={C.grid} />
                  <XAxis dataKey="x" type="number" {...axisProps} name="PC1" />
                  <YAxis dataKey="y" type="number" {...axisProps} name="PC2" width={40} />
                  <ZAxis range={[18, 18]} />
                  {[...Array(r.k).keys()].map((c) => (
                    <Scatter key={c} data={r.points.filter((p) => p.c === c)} fill={CL[c]} fillOpacity={0.55} isAnimationActive={false} />
                  ))}
                  <Scatter data={r.centers} isAnimationActive={false} shape={(p) => <circle cx={p.cx} cy={p.cy} r={9} fill={CL[p.payload.c]} stroke="#fff" strokeWidth={2} />} />
                </ScatterChart>
              </ResponsiveContainer>
          </Panel>
          </div>
          <div className="lg:col-span-7">
            <Panel title="What each cluster looks like" note="Averages. Income is 0 (below 50k) to 3 (above 300k).">
              {(() => {
                const ps = [...r.profiles].sort((a, b) => b.offer_rate - a.offer_rate)
                return <p className="mb-3 text-[1.02rem] leading-relaxed text-ink"><span className="font-bold">What this shows: </span>with k = {r.k}, the group "{ps[0].name}" got offers {pct(ps[0].offer_rate)} of the time and "{ps[ps.length - 1].name}" only {pct(ps[ps.length - 1].offer_rate)}. Groups were made without looking at offers, so this difference is a finding, not an input.</p>
              })()}
              <Table head={['', 'Cluster', 'Size', 'Offer rate', 'CGPA', 'Internships', 'English', 'Income', 'First-gen']}
                rows={[...r.profiles].sort((a, b) => b.offer_rate - a.offer_rate).map((p) => [
                  <span key="c" className="inline-block h-3 w-3" style={{ background: CL[p.cluster] }} />, p.name, p.size, pct(p.offer_rate), p.cgpa, p.internships, p.english, p.income, pct(p.first_gen)])} />
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}

function Rules() {
  const [sup, setSup] = useState(0.05)
  const [conf, setConf] = useState(0.6)
  const [lift, setLift] = useState(1.2)
  const [only, setOnly] = useState(true)
  const [len, setLen] = useState(2)
  const [r, run, busy, e] = useLoad((b) => demo.rules(b), [])
  useEffect(() => { run({ min_support: sup, min_confidence: conf, min_lift: lift, only_offer: only, max_len: len }) }, [sup, conf, lift, only, len, run])
  return (
    <div className="space-y-10">
      <Layout
        points={[
        ['Students as baskets', '14 traits + OFFER as yes/no items.'],
        ['Support, confidence, lift', 'How common, how often it ends in an offer, how much above average.'],
        ['Thresholds', 'Support 5% (about 60 students), confidence 60%, lift 1.2.'],
        ['Apriori = FP-Growth', 'Same itemsets; FP-Growth faster at scale.'],
        ['Top rule', 'CGPA ≥ 3.3 + 2+ internships: 80% got offers, lift 1.82.'],
      ]}>
        <div className="space-y-4">
          <Slider label="Minimum support" value={sup} min={0.02} max={0.2} step={0.01} onChange={setSup} fmt={(v) => pct(v)} />
          <Slider label="Minimum confidence" value={conf} min={0.4} max={0.9} step={0.05} onChange={setConf} fmt={(v) => pct(v)} />
          <Slider label="Minimum lift" value={lift} min={1} max={2} step={0.05} onChange={setLift} fmt={(v) => v.toFixed(2)} />
          <Slider label="Most traits in the 'if' part" value={len} min={1} max={4} step={1} onChange={setLen} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={only} onChange={(x) => setOnly(x.target.checked)} className="accent-[#4a1f3d]" /> Only rules that end in OFFER</label>
          <Busy busy={busy} e={e} />
        </div>
      </Layout>
      {r && (
        <>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-5">
            <Big value={r.itemsets} label="frequent itemsets" />
            <Big value={r.rules_total} label="rules pass the thresholds" />
            <Big value={`${r.apriori_ms} ms`} label="Apriori" />
            <Big value={`${r.fpgrowth_ms} ms`} label="FP-Growth" />
            <Big value={r.identical ? 'Yes' : 'No'} label="same itemsets" />
          </div>
          {r.rules[0] && <Takeaway>Students with {r.rules[0].if.replaceAll(' + ', ', ')} ({r.rules[0].people} people) got an offer {pct(r.rules[0].confidence)} of the time, {r.rules[0].lift.toFixed(2)} times the average of {pct(r.base_rate)}.</Takeaway>}
          <Panel title={`Top rules (base offer rate ${pct(r.base_rate)})`}>
            <Table head={['If the student has', 'Then', 'People', 'Support', 'Confidence', 'Lift']}
              rows={r.rules.map((x) => [x.if, x.then, x.people, pct(x.support, 1), pct(x.confidence), x.lift.toFixed(2)])} />
            {!r.rules.length && <p className="mt-2 text-sm text-muted">No rules at these thresholds. Lower the support or confidence.</p>}
          </Panel>
          <Panel title="How common each item is">
            <HBars data={r.items} x="support" y="item" height={420} color={C.s2} />
          </Panel>
        </>
      )}
    </div>
  )
}

function Fair() {
  const [a, setA] = useState('hh_income')
  const [r, load, busy, e] = useLoad((x) => demo.fairness(x), [])
  useEffect(() => { load(a) }, [a, load])
  return (
    <Layout
      points={[
        ['Privacy', 'Anonymous survey: no names, emails or student IDs.'],
        ['Bias check', 'Recall per group: how many successful students the model finds.'],
        ['Result', 'Similar for women and men; only 50% for the lowest income band.'],
        ['Use', 'Early-warning aid only, never to allocate opportunities.'],
      ]}>
      <div className="flex flex-wrap gap-2">
        {[['hh_income', 'Household income'], ['gender', 'Gender'], ['uni_type', 'University type'], ['first_gen', 'First in family'], ['city', 'City size'], ['province', 'Province']].map(([k, l]) => (
          <button key={k} onClick={() => setA(k)} className={`border px-3 py-1.5 text-sm ${a === k ? 'border-plum bg-plum text-white' : 'border-ink'}`}>{l}</button>
        ))}
        <Busy busy={busy} e={e} />
      </div>
      {r && (
        <div className="mt-6">
          <HBars data={r.rows.map((x) => ({ group: `${x.group} (${x.n})`, rate: x.recall }))} fmt={(v) => pct(v)} />
          <p className="-mt-1 text-xs text-muted">Bar = recall: of the students in this group who really got an offer, the share the model found.</p>
          {(() => {
            const g = r.rows.filter((x) => x.recall != null && x.n >= 15); if (g.length < 2) return null
            const hi = g.reduce((a, b) => (b.recall > a.recall ? b : a)); const lo = g.reduce((a, b) => (b.recall < a.recall ? b : a))
            return <Takeaway>The model finds {pct(hi.recall)} of successful students in "{hi.group}" but only {pct(lo.recall)} in "{lo.group}". {hi.recall - lo.recall > 0.15 ? 'That gap is large enough to treat the model with care for this group.' : 'The groups are treated fairly similarly.'}</Takeaway>
          })()}
          <div className="mb-4" />
          <Table head={['Group', 'Test students', 'Actual offer rate', 'Predicted offer rate', 'Recall']}
            rows={r.rows.map((x) => [x.group, x.n, pct(x.actual), pct(x.predicted), pct(x.recall)])} />
        </div>
      )}
    </Layout>
  )
}

function Chain() {
  return (
    <div>
      <p className="max-w-3xl text-lg leading-relaxed text-ink">Each conclusion comes from a specific result, and each recommendation comes from a conclusion. Read every row from left to right.</p>
      <div className="mt-6"><ChainMap /></div>
    </div>
  )
}

function Conclude({ st }) {
  const can = [
    ['University standing, CGPA, internships, technical skill and referrals go with getting an offer.', 'Holm-corrected tests and odds ratios (slide 5)'],
    ['Family income matters mostly through experience: experienced lower-income students do about as well as less experienced higher-income students.', 'Odds ratio 1.04 for income; clusters 45% vs 42% (slides 5 and 9)'],
    ['A model can rank students by their chance of an offer much better than guessing.', 'ROC-AUC 0.86 vs 0.50 on unseen students (slide 8)'],
    ['Certain combinations of traits make an offer far more likely.', 'CGPA 3.3+ and 2+ internships: 80%, lift 1.82 (slide 10)'],
  ]
  const cannot = [
    ['That these factors cause job offers.', 'A survey shows links, not cause and effect.'],
    ['That the results hold for all Pakistani graduates.', `${st.real} complete real responses; the rest are simulated.`],
    ['That the model should decide anything for an individual.', 'It misses half of the successful students in the lowest income band.'],
    ['How long a job search will take.', 'No model beat the median for months to first job.'],
  ]
  return (
    <div className="space-y-10">
      <div className="border-l-4 border-plum bg-panel px-5 py-4">
        <div className="text-sm font-semibold text-muted">Our answer to the project question</div>
        <p className="mt-1 max-w-4xl font-serif text-xl leading-relaxed text-ink">In our data, a first job offer goes with university standing, grades, internships, skills and referrals. Family income matters, but mainly because it changes how much experience students get, so students with fewer resources can close much of the gap by building experience.</p>
      </div>
      <div className="grid gap-10 md:grid-cols-2">
        <Panel title="What we can say">
          <Table head={['Statement', 'Based on']} rows={can} />
        </Panel>
        <Panel title="What we cannot say">
          <Table head={['Statement', 'Because']} rows={cannot} />
        </Panel>
      </div>
      <Panel title="What would make the results stronger">
        <Table head={['Next step', 'Why']} rows={[
          ['Collect 300 or more real responses from several universities', 'So the models can be trained on real data only'],
          ['Retrain and compare with today\'s results', 'To see which simulated patterns hold'],
          ['Follow the same students for a year after graduation', 'To measure time to first job properly'],
        ]} />
      </Panel>
    </div>
  )
}

function Recs() {
  const recs = [
    ['Push internships and grades together', 'Students with CGPA 3.3+ and 2+ internships got an offer 80% of the time (lift 1.82). CGPA (OR 2.0) and internships (OR 1.8) both stay significant together.', 'Universities'],
    ['Build alumni referral programmes, especially outside top-10 universities', 'Referral sources OR 1.7; an alumni referral plus a top-10 university raises the chance 1.82 times.', 'Universities'],
    ['Give lower-income students experience and English training', 'More-experience lower-income cluster: 45% offer rate vs 79% for its higher-income peer; English 3.1 vs 4.1.', 'NGOs and policy'],
    ['Extra placement help for social and natural sciences', 'Adjusted OR 0.26–0.35 vs business, with no CGPA difference across fields.', 'Universities'],
    ['Use the model only as an early warning', 'ROC-AUC 0.86 but recall 50% for the lowest income band.', 'Everyone'],
    ['Collect more real responses before acting', 'On real people the model was no better than guessing (10 of 19).', 'Us, next step'],
  ]
  return (
    <div>
      <p className="max-w-2xl text-muted">Every recommendation points to a result from an earlier slide.</p>
      <div className="mt-6 divide-y divide-rule border-y border-ink">
        {recs.map(([t, ev, who], k) => (
          <div key={t} className="grid gap-2 py-5 md:grid-cols-12">
            <div className="text-2xl font-bold tabular-nums text-plum md:col-span-1">{k + 1}</div>
            <div className="md:col-span-5"><div className="font-bold text-ink">{t}</div><div className="mt-1 text-xs font-semibold text-muted">For: {who}</div></div>
            <div className="text-sm text-ink/85 md:col-span-6">Evidence: {ev}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function End() {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <p className="font-serif text-xl leading-relaxed text-ink">The same models run the public website. A student can enter their profile and see their estimated chance and what would raise it most.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#/predict?for=student" className="bg-plum px-4 py-2.5 text-sm font-semibold text-white">Open the student predictor</a>
          <a href="#/explore" className="border border-ink px-4 py-2.5 text-sm font-semibold text-ink">Explore the data</a>
        </div>
      </div>
      <Panel title="Links">
        <Table head={['', '']} rows={[
          ['Live website', <a key="w" className="text-plum underline" href="https://datamining-brown.vercel.app">datamining-brown.vercel.app</a>],
          ['Code, notebook and data', <a key="g" className="text-plum underline" href="https://github.com/Saadia-Asghar/DATAMINING">github.com/Saadia-Asghar/DATAMINING</a>],
          ['Team', 'Saadia Asghar 2024550, Zakarya Ahmad 2024678, Ali Abbas Rehmani 2024083'],
        ]} />
        <p className="mt-6 text-lg font-bold text-ink">Thank you. Questions?</p>
      </Panel>
    </div>
  )
}
