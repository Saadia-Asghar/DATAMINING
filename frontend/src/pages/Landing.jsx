import { useEffect, useState } from 'react'
import { getData } from '../lib/api'
import { groupRate, rate, pct } from '../lib/format'

// The home page is the data story: what the survey found, and who can use it for what.
export default function Landing({ meta, go }) {
  const m = meta.metrics
  const [rows, setRows] = useState(null)
  useEffect(() => { getData().then(setRows).catch(() => setRows([])) }, [])

  const seg = (name) => {
    if (!rows) return null
    const g = rows.filter((r) => r.segment === name)
    return { rate: rate(g), n: g.length }
  }
  const cells = {
    expHigh: seg('High-experience, higher-income'),
    expLow: seg('High-experience, lower-income'),
    noExpHigh: seg('Low-experience, higher-income'),
    noExpLow: seg('Low-experience, lower-income'),
  }

  const findings = rows && rows.length ? [
    {
      title: 'Where you study matters most',
      text: 'Of everything we asked, the university you attend makes the biggest difference. Even comparing students with similar grades and experience, those at a top-10 university are far more likely to get an offer than those at a mid-tier one.',
      bars: groupRate(rows, (r) => r.standing, ['Top 10 in Pakistan', 'Well-known (top 11–30)', 'Mid-tier or lesser-known'])
        .map((g, i) => ({ ...g, label: ['Top-10 university', 'Top 11–30', 'Mid-tier'][i] })),
    },
    {
      title: 'Grades count, and so does what you do outside class',
      text: 'Higher grades and more internships each help on their own. Students with a CGPA of 3.3 or more and at least two internships got an offer 8 times out of 10.',
      bars: groupRate(rows, (r) => (r.cgpa == null ? null : r.cgpa >= 3.5 ? 'a' : r.cgpa >= 3 ? 'b' : r.cgpa >= 2.5 ? 'c' : 'd'), ['a', 'b', 'c', 'd'])
        .map((g, i) => ({ ...g, label: ['CGPA 3.5 and above', '3.0 to 3.49', '2.5 to 2.99', 'Below 2.5'][i] })),
    },
    {
      title: 'Referrals open doors',
      text: 'The more people who can recommend you (family, friends, alumni or teachers), the more likely an offer. Referrals from alumni and teachers help most.',
      bars: groupRate(rows, (r) => Math.min(r.n_ref_sources, 3), [3, 2, 1, 0])
        .map((g) => ({ ...g, label: g.group === 0 ? 'No referrals' : g.group === 1 ? '1 referral source' : `${g.group} referral sources` })),
    },
    {
      title: 'Family income works through other things',
      text: 'Richer students get more offers, but once grades, experience, referrals and university are taken into account, income on its own no longer makes a difference. The gap comes from access, which can be widened.',
      bars: groupRate(rows, (r) => r.hh_income, ['Above 300,000', '150,001 – 300,000', '50,000 – 150,000', 'Below 50,000'])
        .map((g) => ({ ...g, label: `PKR ${g.group.replace(' – ', '–')}`.replace('PKR Above', 'Above PKR').replace('PKR Below', 'Below PKR') })),
    },
  ] : null

  return (
    <div className="fade-in">
      {/* Opening: the question and the one result that answers it */}
      <section className="mx-auto max-w-7xl px-5 pt-14 pb-16 sm:px-8 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink sm:text-6xl">
              What gets a Pakistani graduate their first job?
            </h1>
            <div className="prose-serif mt-7 max-w-md">
              <p>We asked final-year students and recent graduates about their studies, experience, family and networks, then traced which of those things go with getting hired.</p>
              <p>The clearest answer: experience can close most of the gap that family income opens.</p>
            </div>
            <div className="mt-9 flex flex-wrap gap-3">
              <button onClick={() => go('/predict?for=student')} className="bg-plum px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover">Check your own profile</button>
              <button onClick={() => go('/universities')} className="border border-ink px-5 py-3 text-sm font-semibold text-ink hover:bg-panel">Recommendations for universities</button>
            </div>
          </div>

          <figure className="lg:col-span-7 lg:pl-6">
            <figcaption className="mb-4 max-w-lg text-sm text-muted">
              Share of students with at least one job offer, by experience and family income
            </figcaption>
            <div className="grid grid-cols-[auto_1fr_1fr] border-t-2 border-ink">
              <div />
              <div className="border-b border-rule px-4 py-3 text-sm font-semibold text-ink">Higher family income</div>
              <div className="border-b border-rule px-4 py-3 text-sm font-semibold text-ink">Lower family income</div>
              <RowHead>Built experience</RowHead>
              <Cell c={cells.expHigh} />
              <Cell c={cells.expLow} />
              <RowHead>Little experience</RowHead>
              <Cell c={cells.noExpHigh} />
              <Cell c={cells.noExpLow} />
            </div>
            <p className="mt-4 max-w-lg text-sm text-ink">
              Lower-income students who build experience reach the same offer rate as higher-income students who don't, and almost three times the rate of lower-income students who don't.
            </p>
          </figure>
        </div>
      </section>

      {/* Who the survey is for: the first thing after the opening result */}
      <section className="border-t-2 border-ink bg-panel">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-14">
          <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Who this survey helps</h2>
          <div className="mt-8 grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-4">
            <Use
              who="Students and recent graduates"
              what="See your chance of a job within six months, what helps or holds you back, and what to work on first."
              action="Check my chances" onClick={() => go('/predict?for=student')}
            />
            <Use
              who="Universities and career offices"
              what="Eight actions, each backed by a result: internships, alumni referrals, English training and help for weaker fields."
              action="See recommendations" onClick={() => go('/universities')}
            />
            <Use
              who="NGOs, scholarship programmes and policymakers"
              what="Which students fall behind, by family income, first-generation status and where they grew up, and which programmes would help."
              action="See the evidence" onClick={() => go('/policy')}
            />
            <Use
              who="Teachers, researchers and survey teams"
              what="How the data was collected and cleaned, how each model compares with guessing, and the questionnaire and code to reuse."
              action="See the method" onClick={() => go('/models')}
            />
          </div>
        </div>
      </section>

      <Section title="The survey">
        <div className="prose-serif max-w-2xl">
          <p>
            We designed a 34-question Google Form for final-year students and graduates of the last five years. It covers academics, internships and projects,
            household income and parental education, where people grew up, and who helped them find work, then asks about interview calls, offers, salary and how long the job search took.
          </p>
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4">
          <Figure value={m.dataset.rows_analysed.toLocaleString()} label="respondents analysed" />
          <Figure value="24" label="factors per person" />
          <Figure value={pct(m.dataset.offer_rate)} label="have at least one offer" />
          <Figure value={`${Math.round(m.offer.models.find((x) => x.model === m.offer.best).accuracy * 100)}%`} label="of test cases where the model guessed right about an offer" />
        </dl>
        <p className="mt-10 max-w-2xl border-l-4 border-ochre bg-ochre-soft px-4 py-3 text-sm text-ink">
          We received 43 real responses, {m.dataset.real} of them complete and in scope. To reach the 1,000-row minimum for the course, we added {m.dataset.synthetic.toLocaleString()} simulated respondents,
          each labelled in the data. The patterns show how the method works; they need more real responses before anyone acts on them.
        </p>
      </Section>

      <Section title="What the data says">
        {!findings ? <p className="text-muted">Loading the survey data…</p> : (
          <div className="grid gap-x-14 gap-y-14 md:grid-cols-2">
            {findings.map((f) => (
              <article key={f.title}>
                <h3 className="text-xl font-bold leading-snug tracking-tight text-ink">{f.title}</h3>
                <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-muted">{f.text}</p>
                <Bars bars={f.bars} />
              </article>
            ))}
          </div>
        )}
        <p className="mt-12 text-sm text-muted">
          Bars show the share of students with at least one job offer.{' '}
          <a href="#/explore" className="font-semibold text-ink underline decoration-rule hover:decoration-ink">Explore the full data</a>
        </p>
      </Section>


      <Section title="Read before using">
        <ul className="max-w-2xl space-y-3 text-[0.95rem] leading-relaxed text-ink">
          <li>These are patterns in survey answers, not causes. A factor that goes with getting hired may not be the reason someone was hired.</li>
          <li>Predictions describe people with profiles like yours, not you. They are estimates, never a guarantee.</li>
          <li>Family income and province describe the data, not personal limits. The improvement plan only suggests things you can change.</li>
          <li>Most respondents are simulated, so treat every number here as a demonstration until more real responses are collected.</li>
        </ul>
      </Section>
    </div>
  )
}

function RowHead({ children }) {
  return <div className="flex items-center border-b border-rule py-4 pr-5 text-sm font-semibold text-ink">{children}</div>
}

function Cell({ c }) {
  const v = c?.rate
  // Darker plum for higher rates; numbers switch to white on the dark fill.
  const strength = v == null ? 0 : Math.min(1, Math.max(0.08, (v - 0.1) / 0.7))
  const dark = strength > 0.55
  return (
    <div className="flex min-h-[9.5rem] flex-col justify-between border-b border-l border-rule p-4 sm:min-h-[11rem] sm:p-5"
      style={{ background: `rgba(74, 31, 61, ${strength})` }}>
      <span className={`text-5xl font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:text-7xl ${dark ? 'text-white' : 'text-ink'}`}>
        {v == null ? '…' : Math.round(v * 100)}<span className="text-2xl sm:text-4xl">%</span>
      </span>
      <span className={`text-xs ${dark ? 'text-white/80' : 'text-muted'}`}>{c ? `${c.n} respondents` : ''}</span>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="mx-auto max-w-7xl px-5 sm:px-8">
      <div className="grid gap-6 border-t border-ink py-14 lg:grid-cols-12 lg:py-20">
        <h2 className="text-lg font-bold text-ink lg:col-span-3">{title}</h2>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </section>
  )
}

function Figure({ value, label }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="text-4xl font-extrabold tracking-[-0.03em] text-ink tabular-nums sm:text-5xl">{value}</dd>
      <dd className="mt-2 max-w-[12rem] text-sm text-muted">{label}</dd>
    </div>
  )
}

function Bars({ bars }) {
  const top = Math.max(...bars.map((b) => b.rate || 0))
  // Bars run on an absolute 0–100% scale so groups can be compared across charts.
  return (
    <div className="mt-6 space-y-3">
      {bars.map((b) => (
        <div key={b.label} className="grid grid-cols-[9.5rem_1fr_3rem] items-center gap-3 text-sm">
          <span className="text-ink">{b.label}</span>
          <span className="h-3 bg-panel" aria-hidden>
            <span className="block h-full" style={{ width: `${(b.rate || 0) * 100}%`, background: b.rate === top ? 'var(--color-plum)' : '#8d6a83' }} />
          </span>
          <span className="text-right font-semibold tabular-nums text-ink">{pct(b.rate)}</span>
        </div>
      ))}
    </div>
  )
}

function Use({ who, what, action, onClick }) {
  return (
    <button onClick={onClick} className="group flex flex-col bg-paper p-6 text-left hover:bg-plum-soft">
      <span className="text-lg font-bold leading-snug tracking-tight text-ink">{who}</span>
      <span className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-muted">{what}</span>
      <span className="mt-6 self-start border-b-2 border-plum pb-0.5 text-sm font-semibold text-plum group-hover:border-ink group-hover:text-ink">{action}</span>
    </button>
  )
}
