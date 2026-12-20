import { pct } from '../lib/format'

// The method, for teachers and examiners: a little text, mostly pictures, every number one click away.
export default function Models({ meta }) {
  const m = meta.metrics
  const offerModels = m.offer.models
  const segs = m.segments || {}
  const segOrder = Object.entries(segs).sort((a, b) => b[1].offer_rate - a[1].offer_rate)

  return (
    <div className="fade-in mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 lg:pt-20">
      <header className="grid gap-8 lg:grid-cols-12">
        <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl lg:col-span-7">How we did it</h1>
        <div className="prose-serif lg:col-span-5 lg:pt-2">
          <p>The full data mining pipeline from the DS341 brief, applied to our own survey. Every model is compared with a baseline that ignores the answers.</p>
        </div>
      </header>

      <Block title="The pipeline">
        <Pipeline m={m} />
      </Block>

      <Block title="Which model predicts a job offer best"
        text={`Test score (ROC-AUC) on ${m.offer.test_size} students the models never saw. 0.5 means guessing; 1.0 means perfect.`}>
        <Bars rows={offerModels.map((r) => ({ label: r.model, value: r.roc_auc, best: r.model === m.offer.best, base: r.model.startsWith('Baseline') }))} max={1} fmt={(v) => v.toFixed(2)} />
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="text-lg font-bold text-ink">Why {m.offer.best} won</h3>
            <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-muted">
              The factors in this data mostly add up (better university, higher CGPA, more internships each push the chance up), which is exactly what it models. It also explains itself with odds ratios. It was chosen on cross-validation, then confirmed once on the test set.
            </p>
          </div>
          <ConfusionMatrix cm={m.offer.confusion_matrix} />
        </div>
        <Numbers cols={['model', 'cv_roc_auc', 'accuracy', 'precision', 'recall', 'f1', 'roc_auc']}
          heads={['Model', 'CV ROC-AUC', 'Accuracy', 'Precision', 'Recall', 'F1', 'Test ROC-AUC']} rows={offerModels} best={m.offer.best} />
      </Block>

      <Block title="The other predictions" text="Each best model against its baseline.">
        <div className="grid gap-12 md:grid-cols-3">
          <Duel title="Job within 6 months" metric="ROC-AUC, higher is better" best={m.job_6m.best}
            a={m.job_6m.models.find((r) => r.model === m.job_6m.best).roc_auc} b={0.5} fmt={(v) => v.toFixed(2)}
            note={`${m.job_6m.n} graduates, 5-fold cross-validation.`} />
          <Duel title="Starting salary range" metric="Macro-F1, higher is better" best={m.salary.best}
            a={m.salary.models.find((r) => r.model === m.salary.best).macro_f1} b={m.salary.models.find((r) => r.model.startsWith('Baseline')).macro_f1} fmt={(v) => v.toFixed(2)}
            note={`${m.salary.n} people who found work. Within one range ${pct(m.salary.models.find((r) => r.model === m.salary.best).within_one)} of the time.`} />
          <Duel title="Months to first job" metric="Average error in months, lower is better" best={m.months.best} lowerBetter
            a={m.months.models.find((r) => r.model === m.months.best).mae} b={m.months.models.find((r) => r.model.startsWith('Baseline')).mae} fmt={(v) => v.toFixed(2)}
            note="No model beat guessing the median. We report this as a negative finding and the website shows the typical range instead." />
        </div>
        <Numbers cols={['model', 'accuracy', 'precision', 'recall', 'f1', 'roc_auc']} heads={['6 months: model', 'Accuracy', 'Precision', 'Recall', 'F1', 'ROC-AUC']} rows={m.job_6m.models} best={m.job_6m.best} label="Show the 6-month numbers" />
        <Numbers cols={['model', 'macro_f1', 'accuracy', 'within_one', 'mean_band_error']} heads={['Salary: model', 'Macro-F1', 'Accuracy', 'Within one range', 'Mean range error']} rows={m.salary.models} best={m.salary.best} label="Show the salary numbers" />
        <Numbers cols={['model', 'mae', 'rmse', 'r2']} heads={['Months: model', 'MAE', 'RMSE', 'R²']} rows={m.months.models} best={m.months.best} label="Show the months numbers" />
      </Block>

      <Block title="Groups of students" text="K-Means clustering on grades, experience and family background, without looking at outcomes. Silhouette chose k = 2; this k = 4 view separates experience from income. Students form a continuum, so these are summaries, not natural types.">
        <Bars rows={segOrder.map(([name, v]) => ({ label: `${name} (${v.size})`, value: v.offer_rate }))} max={1} fmt={(v) => pct(v)} caption="Share with at least one job offer" />
      </Block>

      <Block title="Combinations that go with an offer" text="Association rules (Apriori and FP-Growth found the same itemsets). Support at least 5%, confidence at least 60%, lift above 1.2. Lift is how many times more likely an offer is than average.">
        <Bars rows={[
          { label: 'CGPA 3.3+ and 2+ internships', value: 1.83 },
          { label: 'Alumni or teacher referral and a top-10 university', value: 1.83 },
          { label: 'CGPA 3.3+ and an alumni or teacher referral', value: 1.81 },
          { label: 'First in family at university (no offer)', value: 1.30, base: true },
        ]} max={2} fmt={(v) => `${v.toFixed(2)}×`} caption="Lift" />
      </Block>

      <Block title="Checks we made">
        <ul className="grid max-w-4xl gap-x-12 gap-y-4 text-[0.95rem] leading-relaxed text-ink md:grid-cols-2">
          <li><span className="font-semibold">No leakage.</span> Interview calls, offers, salary and timing are never inputs, and all cleaning is fitted inside each training fold.</li>
          <li><span className="font-semibold">Test set used once.</span> Settings were tuned with 5-fold cross-validation on the training data only.</li>
          <li><span className="font-semibold">Fairness.</span> Similar for women and men; the model misses more successful public-university and lower-income students.</li>
          <li><span className="font-semibold">Real responses.</span> Trained on simulated rows, the model got 10 of the 19 real students right, no better than guessing, so the patterns need confirming.</li>
        </ul>
      </Block>
    </div>
  )
}

function Block({ title, text, children }) {
  return (
    <section className="mt-14 border-t border-ink pt-10 lg:mt-16">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {text && <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>}
        </div>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </section>
  )
}

function Pipeline({ m }) {
  const steps = [
    { t: 'Survey', d: `Google Form, ${m.dataset.rows_total.toLocaleString()} rows` },
    { t: 'Cleaning', d: `${m.dataset.rows_analysed.toLocaleString()} rows kept` },
    { t: 'Encoding', d: '28 inputs, outcomes never used' },
    { t: 'Analysis', d: 'Tests, prediction, clustering, rules' },
    { t: 'Use', d: 'Recommendations and this website' },
  ]
  return (
    <ol className="grid gap-px bg-ink sm:grid-cols-5">
      {steps.map((s, i) => (
        <li key={s.t} className={`p-5 ${i === steps.length - 1 ? 'bg-plum text-white' : 'bg-paper'}`}>
          <div className={`text-3xl font-extrabold tabular-nums ${i === steps.length - 1 ? 'text-white/70' : 'text-plum'}`}>{i + 1}</div>
          <div className="mt-3 text-lg font-bold">{s.t}</div>
          <div className={`mt-1 text-sm ${i === steps.length - 1 ? 'text-white/85' : 'text-muted'}`}>{s.d}</div>
        </li>
      ))}
    </ol>
  )
}

function Bars({ rows, max, fmt, caption }) {
  return (
    <figure>
      {caption && <figcaption className="mb-3 text-sm text-muted">{caption}</figcaption>}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[minmax(9rem,16rem)_1fr_3.5rem] items-center gap-4 text-sm">
            <span className={r.best ? 'font-semibold text-ink' : r.base ? 'text-muted' : 'text-ink'}>{r.label}</span>
            <span className="h-4 bg-panel" aria-hidden>
              <span className="block h-full" style={{ width: `${(r.value / max) * 100}%`, background: r.best ? 'var(--color-plum)' : r.base ? '#b9b4ab' : '#8d6a83' }} />
            </span>
            <span className={`text-right tabular-nums ${r.best ? 'font-semibold text-ink' : 'text-ink'}`}>{fmt(r.value)}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}

function Duel({ title, metric, best, a, b, fmt, note, lowerBetter }) {
  const top = Math.max(a, b)
  const wins = lowerBetter ? a < b : a > b
  return (
    <div>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 text-sm text-muted">{metric}</p>
      <div className="mt-4 space-y-2.5">
        {[[best, a, true], ['Baseline', b, false]].map(([label, v, isBest]) => (
          <div key={label}>
            <div className="flex justify-between text-sm"><span className={isBest ? 'font-semibold text-ink' : 'text-muted'}>{label}</span><span className="tabular-nums text-ink">{fmt(v)}</span></div>
            <div className="mt-1 h-3 bg-panel"><div className="h-full" style={{ width: `${(v / top) * 100}%`, background: isBest ? (wins ? 'var(--color-plum)' : 'var(--color-ochre)') : '#b9b4ab' }} /></div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{note}</p>
    </div>
  )
}

function Numbers({ cols, heads, rows, best, label = 'Show all the numbers' }) {
  return (
    <details className="mt-8 border-t border-rule pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-ink">{label}</summary>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="border-b border-ink text-left text-xs text-muted">{heads.map((h, i) => <th key={h} className={`pb-2 font-semibold ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.model} className={`border-b border-rule ${r.model === best ? 'font-semibold text-ink' : r.model.startsWith('Baseline') ? 'text-faint' : 'text-ink'}`}>
                {cols.map((c, i) => <td key={c} className={`py-2 tabular-nums ${i ? 'text-right' : ''}`}>{i === 0 ? r[c] : typeof r[c] === 'number' ? r[c].toFixed(3) : r[c]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function ConfusionMatrix({ cm }) {
  const [[tn, fp], [fn, tp]] = cm
  const cell = (v, label, right) => (
    <div className={`p-4 ${right ? 'bg-plum text-white' : 'bg-panel text-ink'}`}>
      <div className="text-3xl font-extrabold tabular-nums">{v}</div>
      <div className={`mt-1 text-xs ${right ? 'text-white/85' : 'text-muted'}`}>{label}</div>
    </div>
  )
  return (
    <figure>
      <figcaption className="mb-3 text-sm text-muted">On the test set: right answers in colour</figcaption>
      <div className="grid max-w-sm grid-cols-2 gap-px bg-paper">
        {cell(tn, 'No offer, predicted no offer', true)}{cell(fp, 'No offer, predicted offer')}
        {cell(fn, 'Offer, predicted no offer')}{cell(tp, 'Offer, predicted offer', true)}
      </div>
    </figure>
  )
}
