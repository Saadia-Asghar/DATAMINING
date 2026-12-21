import Diagram from '../components/Diagram'

// ---------- Where we are: the project steps, with the current one marked ----------
export const STAGES = ['Problem', 'Data', 'Preprocessing', 'EDA', 'Prediction', 'Clustering', 'Rules', 'Ethics', 'Conclusions']
export const STAGE_OF = { idea: 0, collect: 1, clean: 2, eda: 3, setup: 4, lab: 4, compare: 4, cluster: 5, rules: 6, fair: 7, expect: 8, chain: 8, conclude: 8, recs: 8 }

export function StepMap({ id }) {
  const cur = STAGE_OF[id]
  if (cur == null) return null
  return (
    <ol className="mt-4 flex flex-wrap items-center gap-y-2 text-xs" aria-label="Project steps">
      {STAGES.map((s, k) => (
        <li key={s} className="flex items-center">
          <span className={`whitespace-nowrap px-2 py-1 ${k === cur ? 'bg-plum font-semibold text-white' : k < cur ? 'text-ink' : 'text-faint'}`}>{s}</span>
          {k < STAGES.length - 1 && <span className={`mx-1 inline-block h-px w-5 ${k < cur ? 'bg-ink' : 'bg-rule'}`} />}
        </li>
      ))}
    </ol>
  )
}

// ---------- Title slide: the whole project on one page ----------
export function ProjectMap() {
  const L = 20, R = 740, W = 240, H = 78
  const nodes = [
    { id: 'c', x: 375, y: 190, w: 250, h: 100, label: 'What decides career success?', sub: '1,183 students, 28 inputs, 1 main target: got a job offer', tone: 'main', size: 17 },
    { id: 'd', x: L, y: 10, w: W, h: H, label: '1. Data', sub: 'Our own Google Form: 55 real responses, augmented to 1,512 rows' },
    { id: 'p', x: L, y: 135, w: W, h: H, label: '2. Preprocessing', sub: '4 cleaning rules, fill missing, encode, scale: 66 model columns' },
    { id: 'e', x: L, y: 260, w: W, h: H, label: '3. Exploration (EDA)', sub: '20 statistical tests and odds ratios' },
    { id: 'f', x: L, y: 385, w: W, h: H, label: '7. Fairness and ethics', sub: 'Anonymous survey, model checked for each group', tone: 'soft' },
    { id: 'm', x: R, y: 10, w: W, h: H, label: '4. Prediction', sub: '5 models against a baseline, best ROC-AUC 0.86' },
    { id: 'k', x: R, y: 135, w: W, h: H, label: '5. Clustering', sub: 'K-Means: k = 2 best fit, k = 4 tells the story' },
    { id: 'r', x: R, y: 260, w: W, h: H, label: '6. Association rules', sub: 'Apriori and FP-Growth: which traits go together with an offer' },
    { id: 'o', x: R, y: 385, w: W, h: H, label: '8. Conclusions', sub: 'What we assumed, what we found, what we recommend', tone: 'alt' },
  ]
  return <Diagram width={1000} height={475} nodes={nodes} edges={['d', 'p', 'e', 'f', 'm', 'k', 'r', 'o'].map((x) => ['c', x, null, { noArrow: true }])} />
}

// ---------- Idea slide: the question broken into parts ----------
export function IdeaMap() {
  const nodes = [
    { id: 'q', x: 20, y: 150, w: 230, h: 110, label: 'Which factors go with getting a first job offer?', sub: 'and can students with fewer resources catch up?', tone: 'main', size: 15 },
    { id: 'a', x: 330, y: 0, w: 260, h: 80, label: 'Who is likely to get an offer?', sub: 'Which factors matter most', size: 15, subSize: 13 },
    { id: 'b', x: 330, y: 110, w: 260, h: 80, label: 'What types of students exist?', sub: 'By experience and family background', size: 15, subSize: 13 },
    { id: 'c', x: 330, y: 220, w: 260, h: 80, label: 'Which traits go together with an offer?', sub: 'Combinations, not single factors', size: 15, subSize: 13 },
    { id: 'd', x: 330, y: 330, w: 260, h: 80, label: 'What should be done?', sub: 'For universities, students, NGOs', size: 15, subSize: 13 },
    { id: 'a2', x: 680, y: 10, w: 300, h: 60, label: 'Classification', sub: 'Logistic Regression, Naive Bayes, KNN, Decision Tree, Random Forest', tone: 'soft', size: 15, subSize: 12 },
    { id: 'b2', x: 680, y: 120, w: 300, h: 60, label: 'Clustering', sub: 'K-Means, checked with K-Prototypes and Gower', tone: 'soft', size: 15, subSize: 12 },
    { id: 'c2', x: 680, y: 230, w: 300, h: 60, label: 'Association rules', sub: 'Apriori and FP-Growth', tone: 'soft', size: 15, subSize: 12 },
    { id: 'd2', x: 680, y: 340, w: 300, h: 60, label: 'Recommendations', sub: 'Each one tied to a result', tone: 'alt', size: 15, subSize: 12 },
  ]
  return <Diagram horizontal width={1000} height={415} nodes={nodes} edges={[['q', 'a'], ['q', 'b'], ['q', 'c'], ['q', 'd'], ['a', 'a2'], ['b', 'b2'], ['c', 'c2'], ['d', 'd2']]} />
}

// ---------- Preprocessing: from the file to the model ----------
export function PipelineMap({ st }) {
  const s = st.cleaning.steps
  const nodes = [
    { id: 'f', x: 0, y: 70, w: 150, h: 76, label: `${st.cleaning.start.toLocaleString()} rows`, sub: 'in the survey file' },
    { id: 's', x: 190, y: 70, w: 160, h: 76, label: `${s[0].left.toLocaleString()} rows`, sub: `screened-out group removed (−${s[0].removed})` },
    { id: 'c', x: 390, y: 70, w: 160, h: 76, label: `${s[3].left.toLocaleString()} rows`, sub: `duplicates, attention, consistency (−${s[1].removed + s[2].removed + s[3].removed})`, tone: 'main' },
    { id: 'tr', x: 600, y: 0, w: 170, h: 66, label: 'Training set, 80%', sub: 'used to fit and tune' },
    { id: 'te', x: 600, y: 160, w: 170, h: 66, label: 'Test set, 20%', sub: 'locked until the end', tone: 'alt' },
    { id: 'pp', x: 820, y: 0, w: 180, h: 100, label: 'Fitted on training only', sub: 'fill missing (median + flag), ordinal codes, one-hot, scaling: 66 columns', tone: 'soft' },
    { id: 'ev', x: 820, y: 150, w: 180, h: 76, label: 'Final score', sub: 'model applied once to the test set' },
  ]
  return <Diagram width={1000} height={235} nodes={nodes} edges={[['f', 's'], ['s', 'c'], ['c', 'tr', 'stratified'], ['c', 'te'], ['tr', 'pp'], ['pp', 'ev', null, { dash: true }], ['te', 'ev']]} />
}

// ---------- Prediction setup: what goes in, what comes out ----------
export function FeatureMap() {
  const g = [
    ['Studies (6)', 'CGPA, field, degree, university type, standing, pre-university route'],
    ['Experience (6)', 'Internships, projects, certifications, paid work, technical skill, English'],
    ['Background (8)', 'Gender, household income, parent education, first in family, older sibling, where they lived, province, city size'],
    ['Network (5)', 'Family, friend and alumni referrals, number of referral sources, career services'],
    ['Time (3)', 'Career stage, months since graduation, age'],
  ]
  const nodes = [
    ...g.map(([l, s], k) => ({ id: `g${k}`, x: 0, y: k * 92, w: 300, h: 80, label: l, sub: s, align: 'left' })),
    { id: 'pp', x: 360, y: 150, w: 170, h: 110, label: 'Preprocessing', sub: 'fill missing, encode, scale: 28 inputs become 66 columns', tone: 'soft' },
    { id: 'm', x: 580, y: 165, w: 150, h: 80, label: '5 models', sub: 'plus a baseline', tone: 'main' },
    { id: 'o1', x: 790, y: 20, w: 210, h: 80, label: 'Got a job offer', sub: 'main target: ROC-AUC 0.86 (baseline 0.50)', tone: 'main' },
    { id: 'o2', x: 790, y: 125, w: 210, h: 70, label: 'Job within 6 months', sub: 'graduates only: ROC-AUC 0.80' },
    { id: 'o3', x: 790, y: 220, w: 210, h: 70, label: 'Starting salary band', sub: 'macro-F1 0.34 (baseline 0.14)' },
    { id: 'o4', x: 790, y: 315, w: 210, h: 70, label: 'Months to first job', sub: 'could not beat the median', tone: 'off' },
  ]
  const edges = [...g.map((_, k) => [`g${k}`, 'pp']), ['pp', 'm', null, { strong: true }], ['m', 'o1', null, { strong: true }], ['m', 'o2'], ['m', 'o3'], ['m', 'o4', null, { dash: true }]]
  return <Diagram width={1000} height={455} nodes={nodes} edges={edges} horizontal />
}

// ---------- From results to conclusions to recommendations ----------
export const CHAIN = [
  ['CGPA 3.3+ with 2+ internships: 80% got offers (lift 1.82)', 'Grades and experience work together', 'Push internships alongside grades'],
  ['Income odds ratio 1.04, not significant once experience is in; experienced lower-income students 45% vs 42%', 'Income works through experience, not directly', 'Fund internships and English training for lower-income students'],
  ['Referral sources odds ratio 1.7; alumni referral plus top-10 university, lift 1.82', 'Connections open doors', 'Alumni referral programmes, especially outside top-10 universities'],
  ['Social and natural sciences odds 0.26–0.35 vs Business, with the same CGPA', 'The field gap is not about grades', 'Targeted placement help for those fields'],
  ['Recall 50% for the lowest income band; 10 of 19 real people right', 'The model is not ready to decide for individuals', 'Early-warning only, and collect more real data'],
]
export function ChainMap() {
  const nodes = [], edges = []
  CHAIN.forEach(([a, b, c], k) => {
    const y = 40 + k * 96
    nodes.push({ id: `a${k}`, x: 0, y, w: 360, h: 78, label: a, size: 12, align: 'left' })
    nodes.push({ id: `b${k}`, x: 420, y: y + 9, w: 260, h: 60, label: b, tone: 'main', size: 13 })
    nodes.push({ id: `c${k}`, x: 740, y: y + 9, w: 260, h: 60, label: c, tone: 'alt', size: 12 })
    edges.push([`a${k}`, `b${k}`], [`b${k}`, `c${k}`])
  })
  nodes.push({ id: 'h1', x: 0, y: 0, w: 360, h: 28, label: 'What the data showed', tone: 'off', size: 12 })
  nodes.push({ id: 'h2', x: 420, y: 0, w: 260, h: 28, label: 'What we conclude', tone: 'off', size: 12 })
  nodes.push({ id: 'h3', x: 740, y: 0, w: 260, h: 28, label: 'What we recommend', tone: 'off', size: 12 })
  return <Diagram width={1000} height={520} nodes={nodes} edges={edges} />
}
