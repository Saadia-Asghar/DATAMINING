import { Card, SectionHeading, Badge, Note } from '../components/ui'
import { pct } from '../lib/format'

// Model evaluation results, read from models/metrics.json (written by ml/export_models.py).
export default function Models({ meta }) {
  const m = meta.metrics
  const fx = (v) => (typeof v === 'number' ? v.toFixed(3) : v)
  return (
    <div className="fade-in mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <SectionHeading eyebrow="Models & method" title="How each prediction is made and how well it works">
        Every model is compared with a baseline that ignores your answers. The app uses the model with the best cross-validated score for each task; the numbers below come straight from the evaluation run.
      </SectionHeading>

      <div className="mt-10 space-y-8">
        <Task title="Chance of at least one job offer" best={m.offer.best} how={`Stratified 80/20 split (${m.offer.train_size} train / ${m.offer.test_size} test); hyperparameters tuned with 5-fold cross-validation on the training set; model chosen by ${m.offer.selected_by}. Scores below are on the untouched test set.`}
          cols={['model', 'cv_roc_auc', 'accuracy', 'precision', 'recall', 'f1', 'roc_auc']} heads={['Model', 'CV ROC-AUC', 'Accuracy', 'Precision', 'Recall', 'F1', 'Test ROC-AUC']}
          rows={m.offer.models} fx={fx}>
          <ConfusionMatrix cm={m.offer.confusion_matrix} />
        </Task>
        <Task title="Job within 6 months of graduation (main dashboard estimate)" best={m.job_6m.best}
          how={`${m.job_6m.n} graduates whose outcome is known (${pct(m.job_6m.positive_rate)} started within 6 months). 5-fold cross-validation; chosen by ${m.job_6m.selected_by}. Outcome bands are the thirds of all out-of-fold predictions: below ${pct(m.job_6m.bands.lower_below)} = lower, above ${pct(m.job_6m.bands.higher_above)} = higher.`}
          cols={['model', 'accuracy', 'precision', 'recall', 'f1', 'roc_auc']} heads={['Model', 'Accuracy', 'Precision', 'Recall', 'F1', 'ROC-AUC']} rows={m.job_6m.models} fx={fx} />
        <Task title="Starting salary band (ordinal classification)" best={m.salary.best}
          how={`${m.salary.n} respondents who have worked; 5-fold cross-validation; chosen by ${m.salary.selected_by}. "Within one band" respects the order of the four bands.`}
          cols={['model', 'macro_f1', 'accuracy', 'within_one', 'mean_band_error']} heads={['Model', 'Macro-F1', 'Accuracy', 'Within one band', 'Mean band error']} rows={m.salary.models} fx={fx} />
        <Task title="Months to first job (regression)" best={m.months.best} warn={!m.months.beats_baseline}
          how={`${m.months.n} graduates who found work; 5-fold cross-validation; chosen by ${m.months.selected_by}.`}
          cols={['model', 'mae', 'rmse', 'r2']} heads={['Model', 'MAE (months)', 'RMSE (months)', 'R²']} rows={m.months.models} fx={fx}>
          {!m.months.beats_baseline && <Note tone="warn" className="mt-4">No model beats the median baseline on MAE, so the dashboard marks this estimate as low reliability and shows the typical range ({m.months.q25}–{m.months.q75} months) alongside it.</Note>}
        </Task>
        <Card className="p-6">
          <h3 className="font-semibold">Also in the project</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li><span className="text-ink">Clustering:</span> K-Means (k = 2 by silhouette, k = 4 for interpretation), K-Prototypes and Gower hierarchical clustering. The dashboard places you in one of the four groups.</li>
            <li><span className="text-ink">Association rules:</span> Apriori and FP-Growth (support ≥ 5%, confidence ≥ 60%, lift &gt; 1.2) — used to word the improvement plan.</li>
            <li><span className="text-ink">Interpretability:</span> SHAP (TreeExplainer) for each personal prediction; permutation importance and odds ratios in the notebook.</li>
            <li><span className="text-ink">Leakage control:</span> all preprocessing inside scikit-learn pipelines; interview calls, offers, job status, salary and timing are never inputs.</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}

function Task({ title, best, how, cols, heads, rows, fx, warn, children }) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Badge tone={warn ? 'warn' : 'good'}>Used in app: {best}</Badge>
      </div>
      <p className="mt-2 text-sm text-muted">{how}</p>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-xs text-muted">{heads.map((h, i) => <th key={h} className={`pb-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.model} className={`border-t border-navy-600 ${r.model === best ? 'text-ink' : r.model.startsWith('Baseline') ? 'text-faint' : 'text-muted'}`}>
                {cols.map((c, i) => <td key={c} className={`py-2.5 tabular-nums ${i ? 'text-right' : ''}`}>{i === 0 && r.model === best ? <span className="font-medium">{r[c]} ★</span> : fx(r[c])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {children}
    </Card>
  )
}

function ConfusionMatrix({ cm }) {
  const [[tn, fp], [fn, tp]] = cm
  const cell = (v, label, strong) => (
    <div className={`rounded-lg p-3 text-center ${strong ? 'bg-series-1/25' : 'bg-navy-700'}`}>
      <div className="text-xl font-semibold tabular-nums">{v}</div><div className="text-xs text-muted">{label}</div>
    </div>
  )
  return (
    <div className="mt-5 max-w-sm">
      <div className="mb-2 text-xs text-muted">Confusion matrix on the test set (rows = actual, columns = predicted)</div>
      <div className="grid grid-cols-2 gap-1.5">
        {cell(tn, 'No offer, predicted no', true)}{cell(fp, 'No offer, predicted offer')}
        {cell(fn, 'Offer, predicted no')}{cell(tp, 'Offer, predicted offer', true)}
      </div>
    </div>
  )
}
