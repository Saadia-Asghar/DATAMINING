// Every question here maps to a feature the trained models use (ml/pipeline.py → FEATURES).
// Option lists come from the API (/api/meta → options), i.e. the exact categories seen in training.

export const STEPS = [
  { id: 'background', title: 'Personal & educational background', short: 'Background',
    blurb: 'Where you are in your studies and what you study.' },
  { id: 'academic', title: 'Academic performance', short: 'Academics',
    blurb: 'Your route into university and your grades.' },
  { id: 'skills', title: 'Skills & experience', short: 'Experience',
    blurb: 'Rate yourself honestly — the model learned from self-ratings too.' },
  { id: 'socio', title: 'Socioeconomic background', short: 'Background info',
    blurb: 'Optional where marked. Used only to estimate; never shown as a personal limitation.' },
  { id: 'network', title: 'Professional network & job preparation', short: 'Network',
    blurb: 'Who could refer you, and whether you use career services.' },
]

export const QUESTIONS = [
  // step 1
  { key: 'stage', step: 0, label: 'Where are you now?', type: 'cards', help: 'The tool covers final-year students and graduates of up to 5 years.' },
  { key: 'grad', step: 0, label: 'Graduation month and year', type: 'monthyear', help: 'Actual, or expected if you are still studying.' },
  { key: 'age', step: 0, label: 'Age', type: 'number', min: 18, max: 40, inc: 1, placeholder: 'e.g. 22' },
  { key: 'gender', step: 0, label: 'Gender', type: 'select', optional: true, help: 'Optional — leave as "Prefer not to say" if you wish.' },
  { key: 'province', step: 0, label: 'Province / region where you grew up', type: 'select' },
  { key: 'city', step: 0, label: 'Where did you grow up?', type: 'segmented' },
  { key: 'degree', step: 0, label: 'Degree level', type: 'segmented' },
  { key: 'field', step: 0, label: 'Field of degree', type: 'select' },
  { key: 'uni_type', step: 0, label: 'University type', type: 'segmented' },
  { key: 'standing', step: 0, label: 'University standing (HEC ranking or reputation)', type: 'segmented' },
  // step 2
  { key: 'pre_uni', step: 1, label: 'Pre-university qualification', type: 'segmented' },
  { key: 'cgpa', step: 1, label: 'Current CGPA (out of 4.00)', type: 'number', min: 0, max: 4, inc: 0.01, optional: true, placeholder: 'e.g. 3.25',
    help: 'Optional. If left blank, the model uses the dataset median and notes it was missing — as in training.' },
  // step 3
  { key: 'tech_skill', step: 2, label: 'Technical / job-specific skills', type: 'rating', help: '1 = beginner, 5 = expert' },
  { key: 'english', step: 2, label: 'English communication skills', type: 'rating', help: '1 = basic, 5 = fluent and confident' },
  { key: 'internships', step: 2, label: 'Number of internships completed', type: 'stepper', min: 0, max: 7, help: 'The data covers 0 to 7; enter 7 if you have more.' },
  { key: 'projects', step: 2, label: 'Projects outside regular coursework (incl. FYP, personal)', type: 'segmented' },
  { key: 'certs', step: 2, label: 'Professional certifications or recognised online courses', type: 'segmented' },
  { key: 'paid_work', step: 2, label: 'Paid work during your studies', type: 'segmented' },
  // step 4
  { key: 'hh_income', step: 3, label: 'Monthly household income during your studies (PKR)', type: 'select', optional: true, help: 'Optional — "Prefer not to say" is handled the same way as in training.' },
  { key: 'parent_edu', step: 3, label: 'Highest education of either parent', type: 'select', optional: true },
  { key: 'first_gen', step: 3, label: 'Are you the first in your immediate family to attend university?', type: 'segmented' },
  { key: 'older_sib', step: 3, label: 'Did an older brother or sister attend university?', type: 'segmented' },
  { key: 'living', step: 3, label: 'Where did you mostly live during university?', type: 'segmented' },
  // step 5
  { key: 'referrals', step: 4, label: 'Who has given you (or could give you) a job or internship referral?', type: 'multi', help: 'Select all that apply, or none.' },
  { key: 'career_services', step: 4, label: "Did you use your university's career services (job fairs, placement office, CV help)?", type: 'segmented' },
]

export const DISPLAY = {
  stage: { 'Final-year student': 'Final-year student', 'Graduated within the last 2 years': 'Graduated in the last 2 years', 'Graduated 2–5 years ago': 'Graduated 2–5 years ago' },
  degree: { "Bachelor's (BS / BSc / BBA / BE etc.)": "Bachelor's", "Master's or higher (MS / MPhil / PhD)": "Master's or higher" },
  paid_work: { None: 'None', 'Part-time job': 'Part-time job', Freelancing: 'Freelancing', 'Both part-time job and freelancing': 'Both' },
  uni_type: { 'Semi-government / military-affiliated': 'Semi-govt / military' },
  standing: { 'Top 10 in Pakistan': 'Top 10', 'Well-known (top 11–30)': 'Top 11–30', 'Mid-tier or lesser-known': 'Mid-tier / lesser-known' },
  older_sib: { 'I have no older siblings': 'No older siblings' },
  living: { 'Private hostel or rented accommodation': 'Private hostel / rented' },
}

export const ORDER = {
  stage: ['Final-year student', 'Graduated within the last 2 years', 'Graduated 2–5 years ago'],
  standing: ['Top 10 in Pakistan', 'Well-known (top 11–30)', 'Mid-tier or lesser-known', 'Not sure'],
  paid_work: ['None', 'Part-time job', 'Freelancing', 'Both part-time job and freelancing'],
  uni_type: ['Public', 'Private', 'Semi-government / military-affiliated'],
  pre_uni: ['FSc', 'ICS', 'I.Com / FA', 'A-Levels', 'DAE'],
  gender: ['Prefer not to say', 'Female', 'Male'],
  older_sib: ['Yes', 'No', 'I have no older siblings'],
  career_services: ['Yes, used them', 'Available but not used', 'Not available'],
  province: ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory'],
}

export function optionsFor(key, meta) {
  const opts = meta.options[key] || []
  const order = ORDER[key]
  return order ? order.filter((o) => opts.includes(o)).concat(opts.filter((o) => !order.includes(o))) : opts
}

export const EMPTY = {
  stage: '', grad_month: '', grad_year: '', age: '', gender: 'Prefer not to say', province: '', city: '', degree: '', field: '',
  uni_type: '', standing: '', pre_uni: '', cgpa: '', tech_skill: '', english: '', internships: 0, projects: '', certs: '', paid_work: '',
  hh_income: 'Prefer not to say', parent_edu: 'Prefer not to say', first_gen: '', older_sib: '', living: '', referrals: [], career_services: '',
}

export const EXAMPLE = {
  stage: 'Final-year student', grad_month: 6, grad_year: new Date().getFullYear() + 1, age: 22, gender: 'Female', province: 'Punjab',
  city: 'Smaller city / town', degree: "Bachelor's (BS / BSc / BBA / BE etc.)", field: 'Computer Science / IT / Data Science',
  uni_type: 'Public', standing: 'Well-known (top 11–30)', pre_uni: 'FSc', cgpa: 3.2, tech_skill: 3, english: 3, internships: 1,
  projects: '1–2', certs: '0', paid_work: 'Freelancing', hh_income: '50,000 – 150,000', parent_edu: 'Bachelor’s', first_gen: 'No',
  older_sib: 'No', living: 'With family', referrals: [], career_services: 'Available but not used',
}

// months between graduation date and now (negative = not yet graduated)
export function monthsSince(m, y) {
  if (!m || !y) return null
  const now = new Date()
  return ((now - new Date(Number(y), Number(m) - 1, 1)) / 86400000) / 30.44
}
const STAGE_RANGE = {
  'Final-year student': [-18, 1, 'expected within the next 18 months'],
  'Graduated within the last 2 years': [0, 25, 'in the past 2 years'],
  'Graduated 2–5 years ago': [23, 61, 'between 2 and 5 years ago'],
}

export function validateStep(step, a) {
  const e = {}
  const req = (k, msg = 'Please choose an answer') => { if (a[k] === '' || a[k] == null) e[k] = msg }
  if (step === 0) {
    req('stage'); req('province'); req('city'); req('degree'); req('field'); req('uni_type'); req('standing')
    if (!a.grad_month || !a.grad_year) e.grad = 'Choose a month and year'
    else if (a.stage) {
      const ms = monthsSince(a.grad_month, a.grad_year); const [lo, hi, txt] = STAGE_RANGE[a.stage]
      if (ms < lo || ms > hi) e.grad = `For "${a.stage}", the graduation date should be ${txt}.`
    }
    const age = Number(a.age)
    if (a.age === '' || Number.isNaN(age)) e.age = 'Enter your age'
    else if (age < 18 || age > 40) e.age = 'Age must be between 18 and 40'
  }
  if (step === 1) {
    req('pre_uni')
    if (a.cgpa !== '' && a.cgpa != null) {
      const c = Number(a.cgpa)
      if (Number.isNaN(c) || c < 0 || c > 4) e.cgpa = 'CGPA must be between 0.00 and 4.00'
    }
  }
  if (step === 2) { req('tech_skill', 'Choose a rating'); req('english', 'Choose a rating'); req('projects'); req('certs'); req('paid_work') }
  if (step === 3) { req('first_gen'); req('older_sib'); req('living')
    if (a.first_gen === 'Yes' && ['Bachelor’s', 'Master’s or higher'].includes(a.parent_edu))
      e.first_gen = 'You said a parent has a degree — then you are not the first in your family at university.'
  }
  if (step === 4) req('career_services')
  return e
}
