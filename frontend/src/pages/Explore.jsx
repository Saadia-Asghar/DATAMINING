import { useEffect, useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList } from 'recharts'
import { Filter, RotateCcw } from 'lucide-react'
import { getData } from '../lib/api'
import { ChartCard, Card, SectionHeading, Spinner, Stat, Note } from '../components/ui'
import { C, axisProps, TooltipBox, Legend } from '../components/chartTheme'
import { groupRate, rate, pct, num, shortField, shortStanding, shortStage, shortUni } from '../lib/format'

const FILTERS = [
  { key: 'source', label: 'Data', all: 'Real + simulated', fmt: (v) => (v === 'Real' ? 'Real responses only' : 'Simulated only') },
  { key: 'stage', label: 'Career stage', all: 'All stages', fmt: shortStage },
  { key: 'field', label: 'Field', all: 'All fields', fmt: shortField },
  { key: 'uni_type', label: 'University type', all: 'All types', fmt: shortUni },
  { key: 'gender', label: 'Gender', all: 'All', fmt: (v) => v },
]

export default function Explore() {
  const [rows, setRows] = useState(null)
  const [err, setErr] = useState(null)
  const [f, setF] = useState({})
  useEffect(() => { getData().then(setRows).catch((e) => setErr(e.message)) }, [])
  const data = useMemo(() => (rows || []).filter((r) => Object.entries(f).every(([k, v]) => !v || r[k] === v)), [rows, f])

  if (err) return <div className="mx-auto max-w-3xl px-6 py-20"><Note tone="warn">{err}</Note></div>
  if (!rows) return <div className="flex min-h-[60vh] items-center justify-center text-muted"><Spinner className="mr-3" /> Loading data…</div>

  const opts = (k) => [...new Set(rows.map((r) => r[k]))].filter(Boolean).sort()
  const worked = data.filter((r) => r.salary)
  const small = data.length < 30

  return (
    <div className="fade-in mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <SectionHeading eyebrow="Explore the data" title="What the survey data shows">
        Every number is calculated live from the cleaned dataset the models were trained on ({rows.length.toLocaleString()} respondents). Use the filters to compare groups; hover any bar for details, or switch a chart to a table.
      </SectionHeading>

      {/* filters */}
      <Card className="sticky top-16 z-30 mt-8 flex flex-wrap items-center gap-3 p-3 sm:p-4">
        <Filter className="h-4 w-4 text-faint" aria-hidden />
        {FILTERS.map((fl) => (
          <select key={fl.key} value={f[fl.key] || ''} onChange={(e) => setF((p) => ({ ...p, [fl.key]: e.target.value || undefined }))} aria-label={fl.label}
            className={`rounded-lg border bg-navy-900 px-3 py-2 text-sm focus:border-accent focus:outline-none ${f[fl.key] ? 'border-accent/60 text-ink' : 'border-navy-500 text-muted'}`}>
            <option value="">{fl.all}</option>
            {opts(fl.key).map((o) => <option key={o} value={o}>{fl.fmt(o)}</option>)}
          </select>
        ))}
        {Object.values(f).some(Boolean) && <button onClick={() => setF({})} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-muted hover:text-ink"><RotateCcw className="h-3.5 w-3.5" /> Reset</button>}
        <span className="ml-auto text-sm tabular-nums text-muted">{data.length.toLocaleString()} respondents</span>
      </Card>

      {small && <Note tone="warn" className="mt-4">Fewer than 30 respondents match these filters, so the percentages below can swing a lot from one person.</Note>}

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5"><Stat value={data.length.toLocaleString()} label="Student records" sub={`${data.filter((r) => r.source === 'Real').length} real`} /></Card>
        <Card className="p-5"><Stat value={pct(rate(data))} label="Received ≥ 1 job offer" /></Card>
        <Card className="p-5"><Stat value={pct(rate(data, 'job_6m'))} label="Graduates in work within 6 months" sub={`of ${data.filter((r) => r.job_6m === 0 || r.job_6m === 1).length} with a known outcome`} /></Card>
        <Card className="p-5"><Stat value={num(median(data.map((r) => r.cgpa)), 2)} label="Median CGPA" sub={`${num(median(data.map((r) => r.internships)), 0)} internship median`} /></Card>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Outcomes data={data} />
        <RateChart title="CGPA and job offers" data={data}
          groups={groupRate(data, (r) => cgpaBand(r.cgpa), ['< 2.5', '2.5–2.99', '3.0–3.49', '3.5+'])} xLabel="CGPA" />
        <RateChart title="Internships and job offers" data={data}
          groups={groupRate(data, (r) => (r.internships >= 5 ? '5+' : String(r.internships)), ['0', '1', '2', '3', '4', '5+'])} xLabel="Internships" />
        <RateChart title="University standing and job offers" data={data}
          groups={groupRate(data, (r) => shortStanding(r.standing), ['Top 10', 'Top 11–30', 'Mid-tier', 'Not sure'])} xLabel="Standing" />
        <Skills data={data} />
        <SalaryDist worked={worked} />
        <RateChart title="Referral sources and job offers" data={data}
          groups={groupRate(data, (r) => String(r.n_ref_sources), ['0', '1', '2', '3'])} xLabel="Number of referral sources (family, friends, alumni/teachers)" />
        <RateChart title="Field of study and job offers" data={data} horizontal
          groups={groupRate(data, (r) => shortField(r.field)).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))} />
        <RateChart title="Profile groups (K-Means, k = 4) and job offers" data={data} horizontal
          groups={groupRate(data, (r) => r.segment).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))} />
        <Correlations data={data} />
      </div>
    </div>
  )
}

function median(xs) {
  const v = xs.filter((x) => x != null && !Number.isNaN(x)).sort((a, b) => a - b)
  if (!v.length) return null
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}
const cgpaBand = (c) => (c == null ? null : c < 2.5 ? '< 2.5' : c < 3 ? '2.5–2.99' : c < 3.5 ? '3.0–3.49' : '3.5+')

// Horizontal bars in plain HTML: long category names wrap cleanly and it reflows on phones.
function HBars({ rows, max }) {
  return (
    <div className="space-y-2.5" role="list">
      {rows.map((r) => (
        <div key={r.label} role="listitem" title={r.tip} className="group grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-3 text-sm sm:grid-cols-[minmax(0,13rem)_1fr_3rem]">
          <span className="text-muted group-hover:text-ink">{r.label}</span>
          <div className="h-5 rounded bg-navy-700/60">
            <div className="h-5 rounded-r bg-series-1 transition-[width] duration-500 group-hover:brightness-110" style={{ width: `${((r.value || 0) / max) * 100}%` }} />
          </div>
          <span className="text-right tabular-nums text-ink">{r.text}</span>
        </div>
      ))}
    </div>
  )
}

// One-measure bar chart of offer rate by group (single series → one colour, no legend).
function RateChart({ title, groups, xLabel, horizontal }) {
  const g = groups.filter((x) => x.n > 0)
  const hi = g.reduce((a, b) => ((b.rate ?? -1) > (a?.rate ?? -1) ? b : a), null)
  const lo = g.reduce((a, b) => ((b.rate ?? 2) < (a?.rate ?? 2) ? b : a), null)
  const finding = hi && lo && hi !== lo ? `${pct(hi.rate)} of the "${hi.group}" group got an offer, vs ${pct(lo.rate)} for "${lo.group}".` : null
  const tip = <Tooltip cursor={{ fill: 'rgba(148,163,184,.08)' }} content={<TooltipBox fmt={(v, p) => `${pct(v)} (n = ${p.payload.n})`} />} />
  return (
    <ChartCard title={title} finding={finding} table={{ columns: ['Group', 'Offer rate', 'Respondents'], rows: g.map((x) => [x.group, pct(x.rate, 1), x.n]) }}
      footer={xLabel && !horizontal ? xLabel : null}>
      {horizontal ? <HBars rows={g.map((x) => ({ label: x.group, value: x.rate, text: pct(x.rate), tip: `${x.group}: ${pct(x.rate, 1)} got an offer (n = ${x.n})` }))} max={1} /> : (
      <div className="h-56">
        <ResponsiveContainer>
          <BarChart data={g} margin={{ top: 18, right: 8, bottom: 0, left: -14 }}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="group" {...axisProps} interval={0} />
            <YAxis {...axisProps} domain={[0, 1]} tickFormatter={(v) => pct(v)} />
            {tip}
            <Bar dataKey="rate" name="Offer rate" fill={C.s1} radius={[4, 4, 0, 0]} maxBarSize={48}>
              <LabelList dataKey="rate" position="top" formatter={(v) => pct(v)} style={{ fill: '#cbd5e1', fontSize: 11 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      )}
    </ChartCard>
  )
}

function Outcomes({ data }) {
  const order = ['Have had a full-time job', 'Self-employed / freelancing full-time', 'Still searching', 'Not searching yet / higher studies']
  const short = { 'Have had a full-time job': 'Had a full-time job', 'Self-employed / freelancing full-time': 'Self-employed', 'Still searching': 'Still searching', 'Not searching yet / higher studies': 'Not searching / studies' }
  const total = data.length || 1
  const g = order.map((o) => ({ group: short[o], count: data.filter((r) => r.job_status === o).length })).map((x) => ({ ...x, share: x.count / total }))
  const top = [...g].sort((a, b) => b.count - a.count)[0]
  return (
    <ChartCard title="Employment outcomes" finding={top ? `${pct(top.share)} are "${top.group.toLowerCase()}", the largest group.` : null}
      table={{ columns: ['Status', 'Respondents', 'Share'], rows: g.map((x) => [x.group, x.count, pct(x.share, 1)]) }}>
      <HBars rows={g.map((x) => ({ label: x.group, value: x.share, text: pct(x.share), tip: `${x.group}: ${x.count} respondents (${pct(x.share, 1)})` }))} max={Math.max(...g.map((x) => x.share), 0.01)} />
    </ChartCard>
  )
}

function Skills({ data }) {
  const g = [1, 2, 3, 4, 5].map((lvl) => {
    const t = data.filter((r) => r.tech_skill === lvl), e = data.filter((r) => r.english === lvl)
    return { level: String(lvl), tech: rate(t), english: rate(e), nt: t.length, ne: e.length }
  }).filter((x) => x.nt + x.ne > 0)
  const hiL = g.find((x) => x.level === '5'), loL = g.find((x) => x.level === '2')
  const finding = hiL && loL
    ? `Rated 5: ${pct(hiL.tech)} (technical) and ${pct(hiL.english)} (English) got an offer; rated 2: ${pct(loL.tech)} and ${pct(loL.english)}.`
    : null
  return (
    <ChartCard title="Self-rated skills and job offers" finding={finding}
      table={{ columns: ['Rating', 'Technical: offer rate (n)', 'English: offer rate (n)'], rows: g.map((x) => [x.level, `${pct(x.tech)} (${x.nt})`, `${pct(x.english)} (${x.ne})`]) }}
      footer="Self-rating, 1 = beginner, 5 = expert">
      <Legend items={[['Technical skills', C.s1], ['English communication', C.s2]]} />
      <div className="h-52">
        <ResponsiveContainer>
          <BarChart data={g} margin={{ top: 4, right: 8, bottom: 0, left: -14 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="level" {...axisProps} />
            <YAxis {...axisProps} domain={[0, 1]} tickFormatter={(v) => pct(v)} />
            <Tooltip cursor={{ fill: 'rgba(148,163,184,.08)' }} content={<TooltipBox fmt={(v) => pct(v)} labelFmt={(l) => `Rating ${l}`} />} />
            <Bar dataKey="tech" name="Technical" fill={C.s1} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="english" name="English" fill={C.s2} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

function SalaryDist({ worked }) {
  const bands = ['Below 60,000', '60,000 – 100,000', '100,001 – 150,000', 'Above 150,000']
  const g = bands.map((b) => ({ band: b, count: worked.filter((r) => r.salary === b).length })).map((x) => ({ ...x, share: worked.length ? x.count / worked.length : 0 }))
  const top = [...g].sort((a, b) => b.count - a.count)[0]
  return (
    <ChartCard title="Starting salary distribution" finding={worked.length ? `Among ${worked.length} who found work, the most common band is PKR ${top.band} (${pct(top.share)}).` : 'No one in this selection has found work yet.'}
      table={{ columns: ['Monthly salary (PKR)', 'People', 'Share'], rows: g.map((x) => [x.band, x.count, pct(x.share, 1)]) }} footer="Monthly gross starting income, PKR">
      <div className="h-56">
        <ResponsiveContainer>
          <BarChart data={g} margin={{ top: 18, right: 8, bottom: 0, left: -14 }}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="band" {...axisProps} interval={0} tick={{ fill: C.axis, fontSize: 11 }} />
            <YAxis {...axisProps} tickFormatter={(v) => pct(v)} />
            <Tooltip cursor={{ fill: 'rgba(148,163,184,.08)' }} content={<TooltipBox fmt={(v, p) => `${pct(v)} (${p.payload.count} people)`} labelFmt={(l) => `PKR ${l}`} />} />
            <Bar dataKey="share" name="Share" fill={C.s1} radius={[4, 4, 0, 0]} maxBarSize={56}>
              <LabelList dataKey="share" position="top" formatter={(v) => pct(v)} style={{ fill: '#cbd5e1', fontSize: 11 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

// Spearman rank correlation, computed in the browser on the filtered rows
function ranks(v) {
  const idx = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(v.length)
  for (let i = 0; i < idx.length;) {
    let j = i
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++
    const avg = (i + j) / 2 + 1
    for (let k = i; k <= j; k++) r[idx[k][1]] = avg
    i = j + 1
  }
  return r
}
function spearman(a, b) {
  const pairs = a.map((x, i) => [x, b[i]]).filter(([x, y]) => x != null && y != null && !Number.isNaN(x) && !Number.isNaN(y))
  if (pairs.length < 10) return null
  const ra = ranks(pairs.map((p) => p[0])), rb = ranks(pairs.map((p) => p[1]))
  const n = ra.length, ma = ra.reduce((s, x) => s + x, 0) / n, mb = rb.reduce((s, x) => s + x, 0) / n
  let num_ = 0, da = 0, db = 0
  for (let i = 0; i < n; i++) { num_ += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2 }
  return da && db ? num_ / Math.sqrt(da * db) : null
}
const ORDV = {
  projects: { '0': 0, '1–2': 1, '3 or more': 2 }, certs: { '0': 0, '1–2': 1, '3 or more': 2 },
  hh_income: { 'Below 50,000': 0, '50,000 – 150,000': 1, '150,001 – 300,000': 2, 'Above 300,000': 3 },
  offers: { '0': 0, '1': 1, '2 or more': 2 },
}
function Correlations({ data }) {
  const vars = [
    ['CGPA', (r) => r.cgpa], ['Internships', (r) => r.internships], ['Projects', (r) => ORDV.projects[r.projects]],
    ['Certifications', (r) => ORDV.certs[r.certs]], ['Technical skill', (r) => r.tech_skill], ['English', (r) => r.english],
    ['Household income', (r) => ORDV.hh_income[r.hh_income]], ['Referral sources', (r) => r.n_ref_sources], ['Job offers', (r) => ORDV.offers[r.offers]],
  ]
  const cols = vars.map(([, fn]) => data.map(fn))
  const target = cols[cols.length - 1]
  const list = vars.slice(0, -1).map(([name], i) => ({ name, rho: spearman(cols[i], target) })).filter((x) => x.rho != null).sort((a, b) => b.rho - a.rho)
  const max = Math.max(0.05, ...list.map((x) => Math.abs(x.rho)))
  return (
    <ChartCard title="What moves together with job offers?" className="lg:col-span-2"
      finding={list.length ? `${list[0].name} has the strongest link to the number of offers (Spearman ρ = ${list[0].rho.toFixed(2)}).` : 'Not enough data in this selection.'}
      table={{ columns: ['Variable', 'Spearman ρ with number of offers'], rows: list.map((x) => [x.name, x.rho.toFixed(2)]) }}
      footer="Spearman rank correlation (−1 to 1), calculated on the current selection. Correlation does not imply causation.">
      <div className="grid gap-x-10 gap-y-2.5 sm:grid-cols-2">
        {list.map((x) => (
          <div key={x.name} className="grid grid-cols-[130px_1fr_44px] items-center gap-3 text-sm" title={`ρ = ${x.rho.toFixed(3)}`}>
            <span className="text-muted">{x.name}</span>
            <div className="relative h-2.5 rounded-full bg-navy-600">
              <div className="absolute left-1/2 top-[-3px] h-4 w-px bg-navy-500" />
              <div className="absolute h-2.5 rounded-full" style={{
                left: x.rho >= 0 ? '50%' : `${50 - (Math.abs(x.rho) / max) * 50}%`, width: `${(Math.abs(x.rho) / max) * 50}%`,
                background: x.rho >= 0 ? C.s1 : C.neg }} />
            </div>
            <span className="text-right tabular-nums text-ink">{x.rho.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}
