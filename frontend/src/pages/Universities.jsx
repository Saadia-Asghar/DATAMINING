import { useEffect, useState } from 'react'
import { getData } from '../lib/api'
import { rate, pct } from '../lib/format'

// Recommendations for universities and career offices, each tied to a result.
export default function Universities({ go }) {
  const [rows, setRows] = useState(null)
  useEffect(() => { getData().then(setRows).catch(() => setRows([])) }, [])

  const r = (f) => (rows ? rate(rows.filter(f)) : null)
  const live = {
    lowExp: r((x) => x.segment === 'Low-experience, lower-income'),
    lowExpBuilt: r((x) => x.segment === 'High-experience, lower-income'),
    usedServices: r((x) => x.career_services === 'Yes, used them'),
    skippedServices: r((x) => x.career_services === 'Available but not used'),
    firstGen: r((x) => x.first_gen === 'Yes'),
    notFirstGen: r((x) => x.first_gen === 'No'),
  }

  const recs = [
    {
      title: 'Fund early experience for students on need-based support',
      do: 'Paid internships, funded final-year projects and project-based courses from the second year, aimed first at scholarship holders.',
      evidence: `Lower-income students with experience reach a ${pct(live.lowExpBuilt)} offer rate, against ${pct(live.lowExp)} for those without. That matches higher-income students without experience.`,
    },
    {
      title: 'Pair grade support with internships',
      do: 'Advise students not to choose between grades and internships. Time internships for summers and offer tutoring to students who take them.',
      evidence: 'Students with a CGPA of 3.3 or more and at least two internships got an offer 80% of the time (lift 1.83). Each factor is significant on its own after adjustment.',
    },
    {
      title: 'Build an alumni referral network, especially outside top-10 universities',
      do: 'A mentoring and referral scheme that links final-year students with alumni in industry, with first-generation students offered places first.',
      evidence: `Each extra referral source raises the odds of an offer about 1.6 times. First-generation students have a ${pct(live.firstGen)} offer rate against ${pct(live.notFirstGen)} for others.`,
    },
    {
      title: 'Add English communication training to career services',
      do: 'Interview practice, presentation and workplace writing workshops, offered free and timed before placement season.',
      evidence: 'English goes with higher odds of an offer (odds ratio 1.4). It is the largest difference between experienced students from lower- and higher-income families.',
    },
    {
      title: 'Get students to actually use career services',
      do: 'Make one CV review and one mock interview part of the final-year timetable instead of an optional visit.',
      evidence: `Students who used career services have a ${pct(live.usedServices)} offer rate; those who had them but did not use them, ${pct(live.skippedServices)}.`,
    },
    {
      title: 'Give targeted placement help to social sciences, natural sciences and other fields',
      do: 'Industry links and employer days for these departments, not only for computing and business.',
      evidence: 'Their odds of an offer are a quarter to a third of Business graduates\u2019 after adjustment, with no difference in CGPA, so the gap is not about grades.',
    },
    {
      title: 'Use the prediction model to offer support, never to screen students out',
      do: 'Flag students with low estimates early and invite them to support. Do not use the estimate in admissions, scholarships or recruitment.',
      evidence: 'The model finds students who go on to get offers less often if they are at public universities (recall 0.61) or in the PKR 50,000–150,000 income band (0.59).',
    },
    {
      title: 'Collect more real responses before acting',
      do: 'Run the survey across more universities and repeat the analysis on real data only.',
      evidence: 'Trained on simulated rows, the model scored ROC-AUC 0.61 on the 12 real respondents. The patterns need confirming.',
    },
  ]

  return (
    <div className="fade-in mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 lg:pt-20">
      <header className="grid gap-8 lg:grid-cols-12">
        <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl lg:col-span-7">
          What universities and career offices can do
        </h1>
        <div className="prose-serif lg:col-span-5 lg:pt-2">
          <p>Eight recommendations from the survey. Each one names the result it rests on, so it can be checked and challenged.</p>
        </div>
      </header>

      <ol className="mt-14 border-t-2 border-ink">
        {recs.map((x, i) => (
          <li key={x.title} className="grid gap-4 border-b border-rule py-9 lg:grid-cols-12 lg:gap-8">
            <span className="text-4xl font-extrabold leading-none tracking-[-0.03em] text-plum tabular-nums lg:col-span-1">{i + 1}</span>
            <div className="lg:col-span-6">
              <h2 className="text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl">{x.title}</h2>
              <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-ink">{x.do}</p>
            </div>
            <div className="lg:col-span-5">
              <h3 className="text-sm font-semibold text-plum">Evidence</h3>
              <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted">{x.evidence}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-14 grid gap-8 lg:grid-cols-12">
        <p className="max-w-2xl text-sm leading-relaxed text-muted lg:col-span-8">
          Offer rates on this page are calculated live from the survey data. Odds ratios come from a logistic regression that holds the other factors constant, and the referral and grades results from association rule mining. All are associations, not proof of cause.
        </p>
        <div className="flex gap-3 lg:col-span-4 lg:justify-end">
          <button onClick={() => go('/explore')} className="border border-ink px-5 py-3 text-sm font-semibold text-ink hover:bg-panel">Explore the data</button>
        </div>
      </div>
    </div>
  )
}
