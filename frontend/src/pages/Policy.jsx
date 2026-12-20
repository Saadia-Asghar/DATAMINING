import { useEffect, useState } from 'react'
import { getData } from '../lib/api'
import { groupRate, rate, pct } from '../lib/format'

// For NGOs, scholarship programmes, policymakers and survey organisations:
// which groups fall behind, what programmes the data points to, and how to reuse the survey.
export default function Policy({ go }) {
  const [rows, setRows] = useState(null)
  useEffect(() => { getData().then(setRows).catch(() => setRows([])) }, [])

  const gaps = rows && rows.length ? [
    {
      title: 'First in family to attend university',
      bars: groupRate(rows, (r) => r.first_gen, ['No', 'Yes']).map((g) => ({ ...g, label: g.group === 'Yes' ? 'First generation' : 'Parents attended university' })),
    },
    {
      title: 'Family income',
      bars: groupRate(rows, (r) => r.hh_income, ['Above 300,000', '150,001 – 300,000', '50,000 – 150,000', 'Below 50,000'])
        .map((g) => ({ ...g, label: g.group === 'Above 300,000' ? 'Above PKR 300,000' : g.group === 'Below 50,000' ? 'Below PKR 50,000' : `PKR ${g.group.replace(' – ', '–')}` })),
    },
    {
      title: 'Where they grew up',
      bars: groupRate(rows, (r) => r.city, ['Major city', 'Smaller city / town'])
        .map((g) => ({ ...g, label: g.group === 'Smaller city / town' ? 'Smaller city or town' : 'Major city' })),
    },
    {
      title: 'Experience, by family income',
      bars: [
        ['High-experience, higher-income', 'Experience, higher income'],
        ['High-experience, lower-income', 'Experience, lower income'],
        ['Low-experience, higher-income', 'Little experience, higher income'],
        ['Low-experience, lower-income', 'Little experience, lower income'],
      ].map(([seg, label]) => ({ label, rate: rate(rows.filter((r) => r.segment === seg)), n: rows.filter((r) => r.segment === seg).length })),
    },
  ] : null

  const programmes = [
    {
      title: 'Paid internship and project funds for lower-income students',
      text: 'Experience is the gap that funding can close. Lower-income students who build it get offers about as often as higher-income students who do not.',
      who: 'Scholarship programmes, youth employment NGOs, provincial skills departments',
    },
    {
      title: 'Mentoring and referral networks for first-generation students',
      text: 'First-generation students have fewer people to recommend them, and referrals from alumni and teachers are among the strongest links to an offer.',
      who: 'NGOs, alumni associations, professional bodies',
    },
    {
      title: 'English communication programmes',
      text: 'English is the largest difference between experienced students from lower- and higher-income families.',
      who: 'Education NGOs, language programmes, universities',
    },
    {
      title: 'Placement support beyond computing and business',
      text: 'Social science, natural science and other graduates are much less likely to get an offer than Business graduates with similar profiles, though their grades are the same.',
      who: 'Higher education regulators, industry bodies, employer networks',
    },
  ]

  return (
    <div className="fade-in mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 lg:pt-20">
      <header className="grid gap-8 lg:grid-cols-12">
        <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl lg:col-span-7">
          For NGOs, scholarship programmes and policymakers
        </h1>
        <div className="prose-serif lg:col-span-5 lg:pt-2">
          <p>Which students fall behind in getting their first job, and which kinds of programme the survey suggests would help them most.</p>
        </div>
      </header>

      <section className="mt-14 border-t-2 border-ink pt-10">
        <h2 className="text-2xl font-bold tracking-tight text-ink">Who falls behind</h2>
        <p className="mt-2 max-w-2xl text-muted">Share of students with at least one job offer, calculated live from the survey.</p>
        {!gaps ? <p className="mt-8 text-muted">Loading the survey data…</p> : (
          <div className="mt-10 grid gap-x-14 gap-y-12 md:grid-cols-2">
            {gaps.map((g) => (
              <figure key={g.title}>
                <figcaption className="text-lg font-bold text-ink">{g.title}</figcaption>
                <div className="mt-4 space-y-3">
                  {g.bars.map((b) => (
                    <div key={b.label} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-3 text-sm">
                      <span className="text-ink">{b.label}</span>
                      <span className="h-3 bg-panel" aria-hidden><span className="block h-full bg-plum" style={{ width: `${(b.rate || 0) * 100}%`, opacity: 0.55 + 0.45 * (b.rate || 0) }} /></span>
                      <span className="text-right font-semibold tabular-nums text-ink">{pct(b.rate)}</span>
                    </div>
                  ))}
                </div>
              </figure>
            ))}
          </div>
        )}
        <p className="mt-10 max-w-2xl text-sm text-muted">
          Province made no significant difference once other factors were considered, so programmes can be planned nationally.
        </p>
      </section>

      <section className="mt-16 border-t-2 border-ink pt-10">
        <h2 className="text-2xl font-bold tracking-tight text-ink">Programmes the data points to</h2>
        <ul className="mt-6">
          {programmes.map((p) => (
            <li key={p.title} className="grid gap-3 border-b border-rule py-7 lg:grid-cols-12 lg:gap-8">
              <h3 className="text-xl font-bold leading-snug tracking-tight text-ink lg:col-span-5">{p.title}</h3>
              <p className="text-[0.95rem] leading-relaxed text-ink lg:col-span-4">{p.text}</p>
              <p className="text-sm text-muted lg:col-span-3"><span className="font-semibold text-plum">Who can run it: </span>{p.who}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 border-t-2 border-ink pt-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold tracking-tight text-ink">Run the survey with us</h2>
            <p className="prose-serif mt-4">
              The patterns on this site come mostly from simulated respondents built around 43 real ones. Survey organisations, universities and NGOs can reuse our 34 questions (they are the columns of the data file),
              cleaning code and models on their own students, and replace the simulated data with real responses.
            </p>
          </div>
          <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end lg:justify-end">
            <a href="https://github.com/Saadia-Asghar/DATAMINING" target="_blank" rel="noreferrer" className="bg-plum px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover">Get the data and code</a>
            <button onClick={() => go('/models')} className="border border-ink px-5 py-3 text-sm font-semibold text-ink hover:bg-panel">See the method</button>
          </div>
        </div>
      </section>
    </div>
  )
}
