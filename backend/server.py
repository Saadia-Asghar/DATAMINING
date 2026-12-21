"""Career Success prediction API + web app server.

Run:  python backend/server.py   → http://localhost:8000
Loads the models saved by ml/export_models.py. Nothing is retrained here.
"""
import json, sys, warnings
from datetime import datetime
from pathlib import Path
import numpy as np, pandas as pd, joblib, shap
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml"))
from pipeline import answers_to_row, FEATURES, NUM, CAT, ORD, SALARY_BANDS  # noqa: E402

M = ROOT / "models"


def models_ok():
    import sklearn
    try:
        saved = json.load(open(M / "metrics.json", encoding="utf-8")).get("env", {}).get("sklearn")
        return saved == sklearn.__version__ and all((M / f).exists() for f in
               ["offer_model.joblib", "job6_model.joblib", "salary_model.joblib", "months_model.joblib", "segments.joblib", "clean_data.csv"])
    except (OSError, ValueError):
        return False


if not models_ok():
    # Saved models must match the installed scikit-learn. Rebuild them from the data with the
    # notebook's settings and seed (same models, same scores) instead of failing.
    import subprocess
    print("Preparing models for this computer (one time, about a minute)…")
    subprocess.run([sys.executable, str(ROOT / "ml" / "export_models.py")], check=True)
offer_model = joblib.load(M / "offer_model.joblib")
job6_model = joblib.load(M / "job6_model.joblib")
salary_model = joblib.load(M / "salary_model.joblib")
months_model = joblib.load(M / "months_model.joblib")
seg = joblib.load(M / "segments.joblib")
metrics = json.load(open(M / "metrics.json", encoding="utf-8"))
data = pd.read_csv(M / "clean_data.csv", keep_default_na=False, na_values=[""])  # keep the answer "None" (no paid work)

pre6, est6 = job6_model.named_steps["pre"], job6_model.named_steps["m"]
names6 = list(pre6.get_feature_names_out())
explainer6 = shap.TreeExplainer(est6) if hasattr(est6, "estimators_") or hasattr(est6, "tree_") else None


def to_feature(n):
    n = n.split("__", 1)[1]
    if n.startswith("missingindicator_"):
        return n.replace("missingindicator_", "")
    if n in NUM:
        return n
    return next(c for c in CAT if n.startswith(c + "_"))


groups6 = [to_feature(n) for n in names6]

# ---- allowed answers = exactly the categories the models were trained on ----
OPTIONS = {c: sorted(data[c].dropna().unique().tolist()) for c in
           ["stage", "gender", "pre_uni", "field", "degree", "uni_type", "standing", "paid_work",
            "first_gen", "province", "city", "career_services", "older_sib", "living"]}
for c in ["projects", "certs"]:
    OPTIONS[c] = list(ORD[c].keys())
OPTIONS["hh_income"] = list(ORD["hh_income"].keys()) + ["Prefer not to say"]
OPTIONS["parent_edu"] = list(ORD["parent_edu"].keys()) + ["Prefer not to say"]
OPTIONS["referrals"] = ["Family member or relative", "Friends", "Alumni or teachers"]

LABELS = {"age": "Age", "cgpa": "CGPA", "internships": "Internships", "tech_skill": "Technical skills (self-rated)",
          "english": "English communication (self-rated)", "months_since_grad": "Time since graduation",
          "projects_ord": "Projects outside coursework", "certs_ord": "Certifications", "hh_income_ord": "Household income",
          "parent_edu_ord": "Parent education", "ref_family": "Family referral", "ref_friends": "Friend referral",
          "ref_alumni": "Alumni or teacher referral", "n_ref_sources": "Number of referral sources", "stage": "Career stage",
          "gender": "Gender", "pre_uni": "Pre-university qualification", "field": "Field of study", "degree": "Degree level",
          "uni_type": "University type", "standing": "University standing", "paid_work": "Paid work during studies",
          "first_gen": "First in family at university", "older_sib": "Older sibling at university",
          "living": "Living arrangement", "province": "Province", "city": "City size", "career_services": "Career services use"}
SENSITIVE = {"gender", "province", "city", "hh_income_ord", "parent_edu_ord", "first_gen", "older_sib", "living", "age"}

app = FastAPI(title="What Decides Career Success? API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
from demo import router as demo_router  # noqa: E402
app.include_router(demo_router)


def validate(a):
    errs = []
    for k in ["stage", "gender", "pre_uni", "field", "degree", "uni_type", "standing", "first_gen", "older_sib",
              "living", "province", "city", "career_services", "projects", "certs", "hh_income", "parent_edu"]:
        if a.get(k) not in OPTIONS[k]:
            errs.append(f"{k}: choose one of the listed options")
    if a.get("paid_work") not in (None, "", *OPTIONS["paid_work"]):
        errs.append("paid_work: choose one of the listed options")
    if any(r not in OPTIONS["referrals"] for r in (a.get("referrals") or [])):
        errs.append("referrals: unknown option")

    def num(k, lo, hi, optional=False):
        v = a.get(k)
        if v in (None, ""):
            if not optional:
                errs.append(f"{k}: required")
            return
        try:
            v = float(v)
        except (TypeError, ValueError):
            errs.append(f"{k}: must be a number"); return
        if not lo <= v <= hi:
            errs.append(f"{k}: must be between {lo} and {hi}")
    num("age", 18, 40); num("cgpa", 0, 4, optional=True); num("internships", 0, 7)
    num("tech_skill", 1, 5); num("english", 1, 5); num("grad_month", 1, 12); num("grad_year", 2015, 2032)
    if errs:
        raise HTTPException(422, {"errors": errs})
    now = pd.Timestamp(datetime.now())
    msg = (now - pd.Timestamp(year=int(a["grad_year"]), month=int(a["grad_month"]), day=1)).days / 30.44
    rules = {"Final-year student": (-18, 1), "Graduated within the last 2 years": (0, 25), "Graduated 2–5 years ago": (23, 61)}
    lo, hi = rules[a["stage"]]
    if not lo <= msg <= hi:
        raise HTTPException(422, {"errors": ["grad_date: the graduation date does not match the career stage you chose"]})


def shap_by_feature(X):
    if explainer6 is None:
        return None, None
    Xt = pre6.transform(X)
    sv = explainer6.shap_values(Xt)
    sv = sv[0, :, 1] if np.ndim(sv) == 3 else np.asarray(sv[1])[0]
    base = explainer6.expected_value
    base = float(np.ravel(base)[1]) if np.size(base) > 1 else float(base)
    s = pd.Series(sv, index=groups6).groupby(level=0).sum()
    return s, base


def describe(f, row, a):
    v = row.iloc[0][f] if f in row.columns else None
    if f == "cgpa":
        return "not given" if pd.isna(v) else f"{v:.2f}"
    if f in ("projects_ord", "certs_ord", "hh_income_ord", "parent_edu_ord"):
        return a[f.replace("_ord", "")]
    if f in ("ref_family", "ref_friends", "ref_alumni"):
        return "yes" if v else "no"
    if f == "months_since_grad":
        return f"{v:.0f} months"
    if f in ("tech_skill", "english"):
        return f"{v:.0f} / 5"
    if isinstance(v, (float, np.floating)):
        return f"{v:g}"
    return str(v)


ACTIONS = [
    ("internships", "Complete another internship", lambda r: r.assign(internships=min(r.internships.iloc[0] + 1, 7)), lambda r: r.internships.iloc[0] < 7),
    ("cgpa", "Raise your CGPA by about 0.25", lambda r: r.assign(cgpa=min(r.cgpa.iloc[0] + 0.25, 4.0)), lambda r: pd.notna(r.cgpa.iloc[0]) and r.cgpa.iloc[0] < 3.9),
    ("tech_skill", "Strengthen your technical skills by one level", lambda r: r.assign(tech_skill=r.tech_skill.iloc[0] + 1), lambda r: r.tech_skill.iloc[0] < 5),
    ("english", "Improve your English communication by one level", lambda r: r.assign(english=r.english.iloc[0] + 1), lambda r: r.english.iloc[0] < 5),
    ("projects_ord", "Build more projects outside coursework", lambda r: r.assign(projects_ord=r.projects_ord.iloc[0] + 1), lambda r: r.projects_ord.iloc[0] < 2),
    ("certs_ord", "Earn a recognised certification", lambda r: r.assign(certs_ord=r.certs_ord.iloc[0] + 1), lambda r: r.certs_ord.iloc[0] < 2),
    ("ref_alumni", "Ask alumni or teachers for a referral", lambda r: r.assign(ref_alumni=1, n_ref_sources=r.n_ref_sources.iloc[0] + 1), lambda r: r.ref_alumni.iloc[0] == 0),
    ("ref_friends", "Ask friends in your field for referrals", lambda r: r.assign(ref_friends=1, n_ref_sources=r.n_ref_sources.iloc[0] + 1), lambda r: r.ref_friends.iloc[0] == 0),
    ("career_services", "Use your university's career services", lambda r: r.assign(career_services="Yes, used them"), lambda r: r.career_services.iloc[0] == "Available but not used"),
]
WHY = {"internships": "Internships carry one of the strongest links to early job offers in our data.",
       "cgpa": "Higher grades go with more job offers in every part of our analysis.",
       "tech_skill": "Technical skill ratings rise with offer rates across the dataset.",
       "english": "English communication is the largest gap between otherwise similar high- and low-offer groups.",
       "projects_ord": "Projects add to the experience that goes with getting hired.",
       "certs_ord": "Certifications go together with higher interview and offer rates.",
       "ref_alumni": "Referrals from alumni and teachers are among the strongest links to getting an offer.",
       "ref_friends": "The more people who can refer you, the more likely an offer.",
       "career_services": "Respondents who used career services had higher offer rates than those who did not."}


@app.get("/api/meta")
def meta():
    return {"options": OPTIONS, "metrics": metrics, "labels": LABELS}


@app.get("/api/data")
def get_data():
    return json.loads(data.to_json(orient="records"))


@app.post("/api/predict")
def predict(a: dict):
    validate(a)
    now = datetime.now()
    row = answers_to_row(a, now)
    msg_actual = float(row["months_since_grad"].iloc[0])
    # The 6-month and time-to-job models were trained on graduates. For someone who has not yet
    # been out 6 months, we ask the model about the moment 6 months after graduation.
    scen = row.copy()
    scenario_note = None
    if msg_actual < 6:
        scen["months_since_grad"] = 6.0
        scen["stage"] = "Graduated within the last 2 years"
        scenario_note = "Worked out for 6 months after your graduation date, using graduates in the survey."

    p6 = float(job6_model.predict_proba(scen)[0, 1])
    b = metrics["job_6m"]["bands"]
    band = "Higher likelihood" if p6 > b["higher_above"] else "Lower likelihood" if p6 < b["lower_below"] else "Moderate likelihood"
    p_offer = float(offer_model.predict_proba(row)[0, 1])
    sal_p = salary_model.predict_proba(row)[0]
    sal_classes = list(salary_model.classes_)
    sal = {SALARY_BANDS[int(c)]: float(p) for c, p in zip(sal_classes, sal_p)}
    sal_pred = SALARY_BANDS[int(sal_classes[int(np.argmax(sal_p))])]
    months = float(months_model.predict(scen)[0])

    s, base = shap_by_feature(scen)
    factors = []
    if s is not None:
        for f, v in s.items():
            factors.append({"feature": f, "label": LABELS.get(f, f), "value": describe(f, scen, a), "impact": round(float(v), 4),
                            "background": f in SENSITIVE,
                            "set_by_scenario": bool(scenario_note) and f in ("months_since_grad", "stage")})
        factors.sort(key=lambda x: x["impact"])
    # factors fixed by the 6-months-after-graduation scenario describe the scenario, not the person
    shown = [f for f in factors if not f["set_by_scenario"]]
    pos = [f for f in reversed(shown) if f["impact"] > 0.002][:5]
    neg = [f for f in shown if f["impact"] < -0.002][:5]

    recs = []
    for key, text, change, ok in ACTIONS:
        if not ok(scen):
            continue
        new_p = float(job6_model.predict_proba(change(scen.copy()))[0, 1])
        recs.append({"key": key, "action": text, "why": WHY[key], "gain": round(new_p - p6, 4), "new_probability": round(new_p, 4)})
    recs.sort(key=lambda r: -r["gain"])
    recs = [r for r in recs if r["gain"] > 0.002]

    S = pd.DataFrame([{f: row.iloc[0][f] for f in seg["features"]}]).astype(float).fillna(seg["medians"])
    seg_name = seg["names"][int(seg["kmeans"].predict(seg["scaler"].transform(S))[0])]

    notes = []
    for col, val, lab in [("field", a["field"], "field"), ("standing", a["standing"], "university standing"),
                          ("uni_type", a["uni_type"], "university type"), ("province", a["province"], "province")]:
        n = int((data[col] == val).sum())
        if n < 100:
            notes.append(f"Only {n} people in the survey share your {lab} ({val}), so this estimate is less certain.")
    real_like = int(((data.source == "Real") & (data.field == a["field"])).sum())
    notes.append(f"{real_like} of the {metrics['dataset']['real']} real survey responses share your field; the rest of the people in the data are simulated.")

    return {
        "job_6m": {"probability": p6, "band": band, "model": metrics["job_6m"]["best"], "bands": b,
                   "base_rate": metrics["job_6m"]["positive_rate"], "roc_auc": next(m["roc_auc"] for m in metrics["job_6m"]["models"] if m["model"] == metrics["job_6m"]["best"]),
                   "scenario_note": scenario_note},
        "offer": {"probability": p_offer, "model": metrics["offer"]["best"], "base_rate": metrics["dataset"]["offer_rate"]},
        "salary": {"predicted": sal_pred, "probabilities": sal, "model": metrics["salary"]["best"], "dataset_share": metrics["salary"]["band_share"]},
        "months": {"estimate": months, "model": metrics["months"]["best"], "beats_baseline": metrics["months"]["beats_baseline"],
                   "median": metrics["months"]["median"], "q25": metrics["months"]["q25"], "q75": metrics["months"]["q75"],
                   "mean": metrics["months"]["mean"]},
        "factors": {"positive": pos, "negative": neg, "all": factors, "base_value": base, "method": "SHAP (TreeExplainer) on the 6-month model"},
        "recommendations": recs,
        "segment": {"name": seg_name, "profile": metrics["segments"].get(seg_name)},
        "reliability_notes": notes,
    }


DIST = ROOT / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        f = DIST / path
        return FileResponse(f if path and f.is_file() else DIST / "index.html")


if __name__ == "__main__":
    import uvicorn
    print("\n  What Decides Career Success?  →  http://localhost:8000\n")
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")
