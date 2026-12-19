import { useEffect, useState } from 'react'
import { ArrowRight, GraduationCap, Briefcase, Building2, Wallet, Network, ClipboardList, Cpu, Lightbulb, ShieldCheck, Database } from 'lucide-react'
import { getData } from '../lib/api'
import { groupRate, pct } from '../lib/format'
import { Button, Card, SectionHeading, Stat, Badge } from '../components/ui'

export default function Landing({ meta, go }) {
  const m = meta.metrics
  const [rows, setRows] = useState(null)
  useEffect(() => { getData().then(setRows).catch(() => setRows([])) }, [])

  // Each theme card shows a contrast computed from the cleaned dataset.
  const contrast = (by, a, b) => {
    if (!rows?.length) return null
    const g = groupRate(rows, by, [a, b])
    return g.map((x) => x.rate)
  }
  const themes = [
    { icon: GraduationCap, title: 'Academic performance', body: 'CGPA and pre-university route.',
      c: contrast((r) => (r.cgpa == null ? null : r.cgpa >= 3.3 ? 'hi' : r.cgpa < 2.9 ? 'lo' : 'mid'), 'hi', 'lo'), la: 'CGPA ≥ 3.3', lb: 'CGPA < 2.9' },
    { icon: Briefcase, title: 'Skills & experience', body: 'Internships, projects, certifications and self-rated skills.',
      c: contrast((r) => (r.internships >= 3 ? 'hi' : r.internships === 0 ? 'lo' : 'mid'), 'hi', 'lo'), la: '3+ internships', lb: 'No internships' },
    { icon: Building2, title: 'University background', body: 'Standing (HEC ranking or reputation), type and field.',
      c: contrast((r) => r.standing, 'Top 10 in Pakistan', 'Mid-tier or lesser-known'), la: 'Top-10 university', lb: 'Mid-tier' },
    { icon: Wallet, title: 'Socioeconomic factors', body: 'Household income, parent education, first-generation status.',
      c: contrast((r) => r.hh_income, 'Above 300,000', 'Below 50,000'), la: 'Income > 300k', lb: 'Income < 50k' },
    { icon: Network, title: 'Professional networks', body: 'Referrals from family, friends, alumni or teachers; career services.',
      c: contrast((r) => (r.n_ref_sources >= 2 ? 'hi' : r.n_ref_sources === 0 ? 'lo' : 'mid'), 'hi', 'lo'), la: '2+ referral sources', lb: 'No referrals' },
  ]
  const best = m.offer.models.find((x) => x.model === m.offer.best)

  return (
    <div className="fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-navy-600/60">
        <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(60rem_30rem_at_70%_-10%,rgba(79,124,255,.18),transparent),radial-gradient(40rem_24rem_at_10%_10%,rgba(139,124,246,.12),transparent)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:py-28">
          <div>
            <Badge tone="violet">DS-341 Data Mining project · Pakistan</Badge>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">What Decides Career Success?</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">Understand your career prospects through data-driven insights.</p>
            <p className="mt-4 max-w-xl text-ink/80">
              Answer a short questionnaire about your studies, experience and background. Our trained models estimate your chance of starting work within six months of graduating, a likely salary band, and which parts of your profile push that estimate up or down.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => go('/predict')} className="px-5 py-3 text-base">Predict My Career Success <ArrowRight className="h-4 w-4" /></Button>
              <Button variant="secondary" onClick={() => go('/explore')} className="px-5 py-3 text-base">Explore the data</Button>
            </div>
            <p className="mt-4 text-xs text-faint">Takes about 3 minutes · Answers stay on your computer and are not stored</p>
          </div>
          <Card className="self-center p-6 sm:p-7">
            <div className="text-sm font-medium text-muted">Dataset at a glance</div>
            <div className="mt-5 grid grid-cols-2 gap-6">
              <Stat value={m.dataset.rows_analysed.toLocaleString()} label="Respondents analysed" sub={`${m.dataset.real} real + ${m.dataset.synthetic.toLocaleString()} simulated`} />
              <Stat value={pct(m.dataset.offer_rate)} label="Received ≥ 1 job offer" />
              <Stat value={best.roc_auc.toFixed(2)} label="Best test ROC-AUC" sub={`${m.offer.best}, offer model`} />
              <Stat value="4" label="Prediction tasks" sub="6-month job · offer · salary · time" />
            </div>
            <div className="mt-6 rounded-xl border border-warning/25 bg-warning/5 p-3 text-xs text-ink/75">
              Most records are simulated to augment a small survey ({m.dataset.real} complete real responses). Results demonstrate the method and should not be read as facts about all Pakistani graduates.
            </div>
          </Card>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeading eyebrow="How it works" title="From your answers to a personal career outlook" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: ClipboardList, t: '1. Tell us about yourself', d: 'Five short steps: education, academics, skills and experience, background, and network. Only questions our models were trained on.' },
            { icon: Cpu, t: '2. Models score your profile', d: `Your answers go through the same cleaning and encoding used in training, then into the best model for each task, chosen by cross-validation.` },
            { icon: Lightbulb, t: '3. Understand and act', d: 'SHAP values show what raised or lowered your estimate; what-if runs of the model rank the changes most likely to help.' },
          ].map(({ icon: I, t, d }) => (
            <Card key={t} className="p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/12 text-accent"><I className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold text-ink">{t}</h3>
              <p className="mt-2 text-sm text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Themes */}
      <section className="border-y border-navy-600/60 bg-navy-850">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <SectionHeading eyebrow="What the models look at" title="Five areas that shape early career outcomes">
            Each card compares the share of respondents with at least one job offer in two contrasting groups of the dataset.
          </SectionHeading>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {themes.map(({ icon: I, title, body, c, la, lb }) => (
              <Card key={title} className="flex flex-col p-5">
                <I className="h-5 w-5 text-violet" />
                <h3 className="mt-3 font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 flex-1 text-sm text-muted">{body}</p>
                <div className="mt-5 space-y-2.5">
                  {[[la, c?.[0], true], [lb, c?.[1], false]].map(([lab, v, hi]) => (
                    <div key={lab}>
                      <div className="flex justify-between text-xs"><span className="text-muted">{lab}</span><span className="tabular-nums text-ink">{v == null ? '…' : pct(v)}</span></div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-navy-600">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(v || 0) * 100}%`, background: hi ? 'var(--color-series-1)' : 'var(--color-faint)' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Methodology */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Methodology" title="How the predictions are made" />
            <ul className="mt-6 space-y-4 text-sm text-ink/85">
              {[
                ['Data', `Google Form survey of final-year students and graduates (≤5 years), augmented to 1,500 rows; ${m.dataset.rows_analysed.toLocaleString()} pass cleaning (screening, duplicates, attention check, consistency rules).`],
                ['Preparation', 'Ordinal and one-hot encoding, median imputation with missing-value flags, scaling — all fitted inside the model pipeline to avoid leakage. Outcomes are never used as inputs.'],
                ['Models compared', 'Majority and random baselines, Logistic Regression, Naive Bayes, KNN, Decision Tree and Random Forest, tuned with stratified 5-fold cross-validation.'],
                ['Model choice', `Each task uses the model with the best cross-validated score: ${m.job_6m.best} for the 6-month estimate (ROC-AUC ${m.job_6m.models.find((x) => x.model === m.job_6m.best).roc_auc.toFixed(2)}), ${m.salary.best} for salary, ${m.months.best} for time to job.`],
                ['Explanations', 'SHAP values split each prediction into the contribution of every answer; what-if runs re-score your profile after changing one answer.'],
              ].map(([k, v]) => (
                <li key={k} className="flex gap-3"><Database className="mt-0.5 h-4 w-4 shrink-0 text-accent" /><div><span className="font-medium text-ink">{k}. </span>{v}</div></li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-8" onClick={() => go('/models')}>See model evaluation</Button>
          </div>
          <Card className="p-6 sm:p-8">
            <ShieldCheck className="h-6 w-6 text-good" />
            <h3 className="mt-3 text-lg font-semibold">Read this before you use the results</h3>
            <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm text-ink/80">
              <li>Results are estimates based on patterns in the available dataset, not a guarantee that you will or won't get a job.</li>
              <li>Correlation is not causation: a factor linked to offers in the data may not cause them.</li>
              <li>Socioeconomic and geographic answers describe patterns in the data. They are not personal limitations, and the plan only suggests things you can change.</li>
              <li>Estimates are less reliable for profiles that are rare in the dataset; the dashboard tells you when that applies.</li>
              <li>Most of the dataset is simulated from a small real survey.</li>
            </ul>
          </Card>
        </div>
      </section>
    </div>
  )
}
