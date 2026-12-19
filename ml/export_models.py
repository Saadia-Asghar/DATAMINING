"""Save the notebook's models so the web app can use them.

Run once:  python ml/export_models.py
It rebuilds the same pipelines with the same data, settings and random seed as
Career_Success_Analysis.ipynb, checks the offer model reproduces the notebook's
test results, picks each task's model by its cross-validated score (not by
assumption), fits it, and writes everything the API needs into models/.
"""
import json, sys, warnings
from pathlib import Path
import numpy as np, pandas as pd, joblib
from sklearn.model_selection import train_test_split, StratifiedKFold, KFold, GridSearchCV, cross_val_predict, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import (accuracy_score, balanced_accuracy_score, precision_score, recall_score, f1_score,
                             roc_auc_score, average_precision_score, mean_absolute_error, mean_squared_error, r2_score,
                             confusion_matrix)
import shap

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml"))
from pipeline import load_clean, make_pre, FEATURES, NUM, CAT, SEED, SALARY_BANDS  # noqa: E402

OUT = ROOT / "models"; OUT.mkdir(exist_ok=True)
d = load_clean(ROOT / "data" / "Career Success Survey - Augmented 1500.xlsx")
print("analysis rows:", len(d))
assert len(d) == 1176, "cleaned row count differs from the notebook"
metrics = {"dataset": {}, "offer": {}, "job_6m": {}, "salary": {}, "months": {}}

# ---------------- 1. Got >=1 offer: the notebook's tuned models on the train split ----------------
Xall, yall = d[FEATURES], d["got_offer"]
X_tr, X_te, y_tr, y_te = train_test_split(Xall, yall, test_size=0.2, stratify=yall, random_state=SEED)
cv = StratifiedKFold(5, shuffle=True, random_state=SEED)
candidates = {
    "Baseline (majority)": (Pipeline([("pre", make_pre()), ("m", DummyClassifier(strategy="most_frequent"))]), {}),
    "Baseline (stratified)": (Pipeline([("pre", make_pre()), ("m", DummyClassifier(strategy="stratified", random_state=SEED))]), {}),
    "Logistic Regression": (Pipeline([("pre", make_pre()), ("m", LogisticRegression(max_iter=2000))]), {"m__C": [0.01, 0.1, 1, 10]}),
    "Naive Bayes": (Pipeline([("pre", make_pre()), ("m", GaussianNB())]), {"m__var_smoothing": [1e-9, 1e-6, 1e-3, 1e-1]}),
    "KNN": (Pipeline([("pre", make_pre()), ("m", KNeighborsClassifier())]), {"m__n_neighbors": [5, 11, 21, 31, 51], "m__weights": ["uniform", "distance"]}),
    "Decision Tree": (Pipeline([("pre", make_pre(False)), ("m", DecisionTreeClassifier(random_state=SEED))]), {"m__max_depth": [2, 3, 4, 5, 6, 8], "m__min_samples_leaf": [5, 10, 20]}),
    "Random Forest": (Pipeline([("pre", make_pre(False)), ("m", RandomForestClassifier(n_estimators=300, random_state=SEED, n_jobs=-1))]), {"m__max_depth": [4, 6, 10, None], "m__min_samples_leaf": [1, 5, 10]}),
}
offer_rows, cv_auc, fitted = [], {}, {}
for name, (pipe, grid) in candidates.items():
    if grid:
        gs = GridSearchCV(pipe, grid, cv=cv, scoring="roc_auc", n_jobs=-1).fit(X_tr, y_tr)
        est, cv_auc[name] = gs.best_estimator_, gs.best_score_
    else:
        est = pipe.fit(X_tr, y_tr)
        cv_auc[name] = float(cross_val_score(est, X_tr, y_tr, cv=cv, scoring="roc_auc").mean())
    fitted[name] = est
    p, pr = est.predict(X_te), est.predict_proba(X_te)[:, 1]
    offer_rows.append(dict(model=name, cv_roc_auc=round(float(cv_auc[name]), 3), accuracy=accuracy_score(y_te, p),
                           precision=precision_score(y_te, p, zero_division=0), recall=recall_score(y_te, p),
                           f1=f1_score(y_te, p), roc_auc=roc_auc_score(y_te, pr), pr_auc=average_precision_score(y_te, pr)))
offer_best = max((n for n in cv_auc if "Baseline" not in n), key=cv_auc.get)
offer_model = fitted[offer_best]
te_auc = roc_auc_score(y_te, offer_model.predict_proba(X_te)[:, 1])
print(f"offer model: {offer_best}, test ROC-AUC {te_auc:.3f}")
assert offer_best == "Logistic Regression" and abs(te_auc - 0.853) < 0.001, "does not reproduce the notebook (0.853)"
cm = confusion_matrix(y_te, offer_model.predict(X_te)).tolist()
metrics["offer"] = {"best": offer_best, "selected_by": "cross-validated ROC-AUC on the training split",
                    "test_size": int(len(y_te)), "train_size": int(len(y_tr)), "confusion_matrix": cm,
                    "models": [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in r.items()} for r in offer_rows]}
joblib.dump(offer_model, OUT / "offer_model.joblib")

# ---------------- 2. Job within 6 months (graduates with a known outcome) ----------------
g = d[d["job_6m_eligible"]]
Xg, yg = g[FEATURES], g["job_6m"]
cands = {"Baseline (majority)": Pipeline([("pre", make_pre()), ("m", DummyClassifier(strategy="most_frequent"))]),
         "Logistic Regression": Pipeline([("pre", make_pre()), ("m", LogisticRegression(C=0.1, max_iter=2000))]),
         "Decision Tree": Pipeline([("pre", make_pre(False)), ("m", DecisionTreeClassifier(max_depth=4, min_samples_leaf=10, random_state=SEED))]),
         "Random Forest": Pipeline([("pre", make_pre(False)), ("m", RandomForestClassifier(300, min_samples_leaf=5, random_state=SEED, n_jobs=-1))])}
rows, oof = [], {}
for name, est in cands.items():
    pr = cross_val_predict(est, Xg, yg, cv=cv, method="predict_proba")[:, 1]; p = (pr >= .5).astype(int); oof[name] = pr
    rows.append(dict(model=name, accuracy=accuracy_score(yg, p), precision=precision_score(yg, p, zero_division=0),
                     recall=recall_score(yg, p), f1=f1_score(yg, p), roc_auc=roc_auc_score(yg, pr)))
j6_best = max((r for r in rows if "Baseline" not in r["model"]), key=lambda r: r["roc_auc"])["model"]
job6_model = cands[j6_best].fit(Xg, yg)
# outcome bands = thirds of the out-of-fold predicted probabilities (data-driven, not hand-picked)
lo_cut, hi_cut = np.quantile(oof[j6_best], [1 / 3, 2 / 3])
print(f"job_6m model: {j6_best}; bands <{lo_cut:.2f} lower, >{hi_cut:.2f} higher")
metrics["job_6m"] = {"best": j6_best, "selected_by": "5-fold cross-validated ROC-AUC", "n": int(len(g)),
                     "positive_rate": round(float(yg.mean()), 3), "bands": {"lower_below": round(float(lo_cut), 3), "higher_above": round(float(hi_cut), 3)},
                     "models": [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in r.items()} for r in rows]}
joblib.dump(job6_model, OUT / "job6_model.joblib")

# global importance for the 6-month model: mean |SHAP| over the eligible data, per original question
pre6, m6 = job6_model.named_steps["pre"], job6_model.named_steps["m"]
names6 = list(pre6.get_feature_names_out())
def to_feature(n):
    n = n.split("__", 1)[1]
    if n.startswith("missingindicator_"): return n.replace("missingindicator_", "")
    if n in NUM: return n
    return next(c for c in CAT if n.startswith(c + "_"))
groups6 = [to_feature(n) for n in names6]
is_tree = hasattr(m6, "estimators_") or hasattr(m6, "tree_")
if is_tree:
    sv = shap.TreeExplainer(m6).shap_values(pre6.transform(Xg))
    sv = sv[:, :, 1] if np.ndim(sv) == 3 else sv[1]
else:
    sv = shap.LinearExplainer(m6, pre6.transform(Xg)).shap_values(pre6.transform(Xg))
glob = pd.DataFrame(np.abs(sv), columns=names6).T.groupby(groups6).sum().T.mean().sort_values(ascending=False)
metrics["job_6m"]["global_importance"] = {k: round(float(v), 4) for k, v in glob.items()}

# ---------------- 3. Salary band ----------------
w = d[d["salary_ord"].notna()]
Xs, ys = w[FEATURES], w["salary_ord"].astype(int)
cands = {"Baseline (most frequent)": Pipeline([("pre", make_pre()), ("m", DummyClassifier(strategy="most_frequent"))]),
         "Logistic Regression": Pipeline([("pre", make_pre()), ("m", LogisticRegression(C=0.1, max_iter=3000))]),
         "Decision Tree": Pipeline([("pre", make_pre(False)), ("m", DecisionTreeClassifier(max_depth=4, min_samples_leaf=10, random_state=SEED))]),
         "Random Forest": Pipeline([("pre", make_pre(False)), ("m", RandomForestClassifier(300, min_samples_leaf=5, random_state=SEED, n_jobs=-1))])}
rows = []
for name, est in cands.items():
    p = cross_val_predict(est, Xs, ys, cv=cv)
    rows.append(dict(model=name, macro_f1=f1_score(ys, p, average="macro"), accuracy=accuracy_score(ys, p),
                     within_one=float(np.mean(np.abs(p - ys) <= 1)), mean_band_error=float(np.mean(np.abs(p - ys)))))
sal_best = max((r for r in rows if "Baseline" not in r["model"]), key=lambda r: r["macro_f1"])["model"]
salary_model = cands[sal_best].fit(Xs, ys)
print("salary model:", sal_best)
metrics["salary"] = {"best": sal_best, "selected_by": "5-fold cross-validated macro-F1", "n": int(len(w)), "bands": SALARY_BANDS,
                     "band_share": {SALARY_BANDS[k]: round(float(v), 3) for k, v in ys.value_counts(normalize=True).sort_index().items()},
                     "models": [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in r.items()} for r in rows]}
joblib.dump(salary_model, OUT / "salary_model.joblib")

# ---------------- 4. Months to first job ----------------
m = d[d["months_to_job"].notna() & (d["graduated"] == 1)]
Xm, ym = m[FEATURES], m["months_to_job"]
kf = KFold(5, shuffle=True, random_state=SEED)
cands = {"Baseline (median)": Pipeline([("pre", make_pre()), ("m", DummyRegressor(strategy="median"))]),
         "Linear Regression": Pipeline([("pre", make_pre()), ("m", LinearRegression())]),
         "Decision Tree": Pipeline([("pre", make_pre(False)), ("m", DecisionTreeRegressor(max_depth=4, min_samples_leaf=10, random_state=SEED))]),
         "Random Forest": Pipeline([("pre", make_pre(False)), ("m", RandomForestRegressor(300, min_samples_leaf=5, random_state=SEED, n_jobs=-1))])}
rows = []
for name, est in cands.items():
    p = cross_val_predict(est, Xm, ym, cv=kf)
    rows.append(dict(model=name, mae=mean_absolute_error(ym, p), rmse=float(np.sqrt(mean_squared_error(ym, p))), r2=r2_score(ym, p)))
mon_best = min((r for r in rows if "Baseline" not in r["model"]), key=lambda r: r["mae"])["model"]
base_mae = next(r["mae"] for r in rows if "Baseline" in r["model"])
best_mae = next(r["mae"] for r in rows if r["model"] == mon_best)
months_model = cands[mon_best].fit(Xm, ym)
print(f"months model: {mon_best} (MAE {best_mae:.2f} vs baseline {base_mae:.2f})")
metrics["months"] = {"best": mon_best, "selected_by": "5-fold cross-validated MAE", "n": int(len(m)),
                     "beats_baseline": bool(best_mae < base_mae), "median": float(ym.median()), "mean": round(float(ym.mean()), 2),
                     "q25": float(ym.quantile(.25)), "q75": float(ym.quantile(.75)),
                     "models": [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in r.items()} for r in rows]}
joblib.dump(months_model, OUT / "months_model.joblib")

# ---------------- 5. Segments (notebook Section 4, k = 4 view) ----------------
SEG_NUM = ["cgpa", "internships", "projects_ord", "certs_ord", "tech_skill", "english", "hh_income_ord", "parent_edu_ord", "n_ref_sources"]
S = d[SEG_NUM].copy(); seg_medians = S.median(); S = S.fillna(seg_medians)
scaler = StandardScaler().fit(S); Z = scaler.transform(S)
km4 = KMeans(4, n_init=50, random_state=SEED).fit(Z)
c4 = pd.DataFrame(km4.cluster_centers_, columns=SEG_NUM)
exp_ = c4[["internships", "projects_ord", "certs_ord", "tech_skill"]].mean(axis=1)
ses_ = c4[["hh_income_ord", "parent_edu_ord"]].mean(axis=1)
names = {c: ("High-experience" if exp_[c] > exp_.median() else "Low-experience") + ", " + ("higher-income" if ses_[c] > ses_.median() else "lower-income") for c in range(4)}
d["segment"] = pd.Series(km4.labels_, index=d.index).map(names)
seg_profile = d.groupby("segment").agg(size=("got_offer", "size"), offer_rate=("got_offer", "mean"), cgpa=("cgpa", "mean"),
                                        internships=("internships", "mean"), english=("english", "mean"), referrals=("n_ref_sources", "mean"))
joblib.dump({"features": SEG_NUM, "medians": seg_medians.to_dict(), "scaler": scaler, "kmeans": km4, "names": names}, OUT / "segments.joblib")
metrics["segments"] = {k: {kk: round(float(vv), 3) for kk, vv in v.items()} for k, v in seg_profile.T.to_dict().items()}

# ---------------- 6. Data for the app ----------------
metrics["dataset"] = {"rows_total": 1500, "rows_analysed": int(len(d)), "real": int((d.source == "Real").sum()),
                      "synthetic": int((d.source == "Synthetic").sum()), "offer_rate": round(float(d.got_offer.mean()), 3),
                      "medians": {c: float(d[c].median()) for c in ["age", "cgpa", "internships", "tech_skill", "english"]},
                      "survey_date": str(d["timestamp"].max().date())}
keep = ["source", "stage", "age", "gender", "pre_uni", "field", "degree", "older_sib", "living", "uni_type", "standing", "cgpa", "internships", "projects", "certs",
        "tech_skill", "english", "paid_work", "hh_income", "parent_edu", "first_gen", "province", "city", "career_services",
        "n_ref_sources", "interview_calls", "offers", "got_offer", "job_status", "salary", "months_to_job", "segment"]
data = d[keep].copy()
data["job_6m"] = np.where(d["job_6m_eligible"], d["job_6m"], np.nan)
data.to_csv(OUT / "clean_data.csv", index=False)
import sklearn
metrics["env"] = {"sklearn": sklearn.__version__}
json.dump(metrics, open(OUT / "metrics.json", "w"), indent=1, ensure_ascii=False)
print("saved to", OUT)
