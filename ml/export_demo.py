"""Prepare the data behind the website's step-by-step demo (#/demo).

Writes two files to models/:
  demo_data.json    the cleaned analysis table (1,183 rows) that the live demos train on
  demo_static.json  results that take too long to compute on every click: the cleaning log,
                    outlier check, statistical tests and odds ratios (same code as the notebook)

Run after export_models.py:  python ml/export_demo.py
"""
import json, sys, warnings
from pathlib import Path
import numpy as np, pandas as pd
from scipy import stats
import statsmodels.api as sm
from statsmodels.stats.multitest import multipletests

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml"))
from pipeline import SHORT, OTHER_STAGE, WORKED, load_clean  # noqa: E402

DATA = ROOT / "data" / "Career Success Survey - Augmented 1500.xlsx"
OUT = ROOT / "models"

# ---------- 1. Collection and cleaning log (notebook Section 1.2) ----------
raw = pd.read_excel(DATA); raw.columns = SHORT
real = raw[raw.source == "Real"]
collection = {
    "questions": 34, "rows_total": int(len(raw)), "real_total": int(len(real)), "simulated_total": int((raw.source != "Real").sum()),
    "real_other": int((real.stage == OTHER_STAGE).sum()), "real_in_scope": int((real.stage != OTHER_STAGE).sum()),
    "real_by_stage": {k: int(v) for k, v in real.stage.value_counts().items()},
    "first_real": str(real.timestamp.min())[:10], "last_real": str(real.timestamp.max())[:10],
}
log, d = [], raw.copy()
n0 = len(d)
d = d[d.stage != OTHER_STAGE]; log.append(["Remove the screened-out 'Other' group", n0 - len(d), len(d),
    "1st–3rd year students and graduates of 5+ years. The form ends for them after page 1, so they have no other answers."])
answer_cols = [c for c in SHORT if c not in ("timestamp", "source", "resp_id")]
k = len(d); d = d.drop_duplicates(subset=answer_cols); log.append(["Remove exact duplicate answers", k - len(d), len(d), "A repeated submission would count one person twice."])
k = len(d); d = d[d.attention == "Sometimes"]; log.append(["Remove failed attention checks", k - len(d), len(d), "The check question has one correct answer; a wrong one means the person was not reading."])
k = len(d); clean = load_clean(DATA); log.append(["Remove rows that break consistency rules", k - len(clean), len(clean),
    "Age at graduation outside 19–32, 'first in family' with a graduate parent, or salary given without having worked."])
cleaning = {"start": n0, "steps": [{"step": s, "removed": int(r), "left": int(l), "why": w} for s, r, l, w in log]}

d = clean
missing = {c: int(d[c].isna().sum()) for c in ["cgpa", "hh_income_ord", "parent_edu_ord"]}

# ---------- 2. Outliers (IQR rule) ----------
iqr = []
for c in ["age", "cgpa", "internships", "months_since_grad", "months_to_job"]:
    s = d[c].dropna(); q1, q3 = s.quantile([.25, .75]); i = q3 - q1; lo, hi = q1 - 1.5 * i, q3 + 1.5 * i
    iqr.append({"variable": c, "q1": round(float(q1), 2), "q3": round(float(q3), 2), "low": round(float(lo), 2), "high": round(float(hi), 2),
                "outliers": int(((s < lo) | (s > hi)).sum()), "min": round(float(s.min()), 2), "max": round(float(s.max()), 2)})

# ---------- 3. Statistical tests (notebook Section 2.4) ----------
rows = []
for c in ["field", "uni_type", "standing", "gender", "province", "city", "first_gen", "career_services", "paid_work", "pre_uni"]:
    t = pd.crosstab(d[c], d.got_offer); chi2, p, _, _ = stats.chi2_contingency(t)
    rows.append(["Chi-square", c, chi2, p, "Cramér's V", np.sqrt(chi2 / (t.values.sum() * (min(t.shape) - 1)))])
for c in ["cgpa", "internships", "tech_skill", "english", "projects_ord", "certs_ord", "hh_income_ord", "parent_edu_ord", "n_ref_sources"]:
    a, b = d.loc[d.got_offer == 1, c].dropna(), d.loc[d.got_offer == 0, c].dropna()
    u, p = stats.mannwhitneyu(a, b); rows.append(["Mann-Whitney", c, u, p, "rank-biserial r", 2 * u / (len(a) * len(b)) - 1])
groups = [g.dropna() for _, g in d.groupby("field")["cgpa"]]
h, p = stats.kruskal(*groups); rows.append(["Kruskal-Wallis", "cgpa ~ field", h, p, "epsilon²", (h - len(groups) + 1) / (d.cgpa.notna().sum() - len(groups))])
tests = pd.DataFrame(rows, columns=["test", "variable", "statistic", "p", "effect", "size"])
tests["p_holm"] = multipletests(tests.p, method="holm")[1]
tests = tests.sort_values("size", ascending=False, key=abs)
tests_out = [{"test": r.test, "variable": r.variable, "effect": r.effect, "size": round(float(r.size), 3),
              "p_holm": float(f"{r.p_holm:.2g}"), "significant": bool(r.p_holm < .05)} for r in tests.itertuples()]

# ---------- 4. Odds ratios (notebook Section 2.5) ----------
lr_vars = ["cgpa", "internships", "tech_skill", "english", "projects_ord", "certs_ord", "n_ref_sources", "months_since_grad"]
X = d[lr_vars].copy(); X["cgpa"] = X.cgpa.fillna(X.cgpa.median()); X = (X - X.mean()) / X.std()
X["income_ord (1 band)"] = d.hh_income_ord.fillna(d.hh_income_ord.median())
X = X.join(pd.get_dummies(d[["standing", "uni_type", "field", "gender"]], drop_first=True, dtype=float))
lg = sm.Logit(d.got_offer, sm.add_constant(X)).fit(disp=0)
ors = pd.DataFrame({"or": np.exp(lg.params), "lo": np.exp(lg.conf_int()[0]), "hi": np.exp(lg.conf_int()[1]), "p": lg.pvalues}).drop("const")
ors_out = [{"term": k, "or": round(float(r["or"]), 2), "lo": round(float(r.lo), 2), "hi": round(float(r.hi), 2), "p": float(f"{r.p:.2g}")}
           for k, r in ors.sort_values("or", ascending=False).iterrows()]

json.dump({"collection": collection, "cleaning": cleaning, "missing": missing, "iqr": iqr, "tests": tests_out,
           "odds_ratios": ors_out, "pseudo_r2": round(float(lg.prsquared), 3), "n": int(len(d))},
          open(OUT / "demo_static.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# ---------- 5. The analysis table for the live demos ----------
keep = d.drop(columns=["timestamp", "grad_dt"]).copy()
keep["grad_date"] = keep["grad_date"].astype(str)
keep.to_json(OUT / "demo_data.json", orient="split", index=False, force_ascii=False)
print("demo files written:", len(keep), "rows")
