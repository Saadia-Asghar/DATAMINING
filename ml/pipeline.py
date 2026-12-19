"""Shared data preparation for the Career Success project.

This module holds the cleaning, encoding and preprocessing code from the
analysis notebook (Career_Success_Analysis.ipynb, Section 1), unchanged, so the
saved models and the web app prepare data exactly as the notebook did.
"""
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder

SEED = 42

SHORT = ["timestamp", "stage", "age", "gender", "pre_uni", "field", "degree", "cgpa", "uni_type", "grad_date", "standing",
         "internships", "projects", "certs", "paid_work", "tech_skill", "english", "attention", "hh_income", "parent_edu",
         "first_gen", "older_sib", "living", "laptop", "province", "city", "career_services", "referrals",
         "interview_calls", "offers", "job_status", "months_to_job", "salary", "job_channel", "same_field", "source", "resp_id"]

OTHER_STAGE = "Other (1st–3rd year student, or graduated more than 5 years ago)"
WORKED = ["Have had a full-time job", "Self-employed / freelancing full-time"]

ORD = {
    "projects": {"0": 0, "1–2": 1, "3 or more": 2},
    "certs": {"0": 0, "1–2": 1, "3 or more": 2},
    "hh_income": {"Below 50,000": 0, "50,000 – 150,000": 1, "150,001 – 300,000": 2, "Above 300,000": 3},
    "parent_edu": {"Matric / Intermediate": 0, "Bachelor’s": 1, "Master’s or higher": 2},
    "interview_calls": {"0": 0, "1–2": 1, "3–5": 2, "More than 5": 3},
    "offers": {"0": 0, "1": 1, "2 or more": 2},
    "salary": {"Below 60,000": 0, "60,000 – 100,000": 1, "100,001 – 150,000": 2, "Above 150,000": 3},
}
SALARY_BANDS = list(ORD["salary"].keys())

NUM = ["age", "cgpa", "internships", "tech_skill", "english", "months_since_grad",
       "projects_ord", "certs_ord", "hh_income_ord", "parent_edu_ord",
       "ref_family", "ref_friends", "ref_alumni", "n_ref_sources"]
CAT = ["stage", "gender", "pre_uni", "field", "degree", "uni_type", "standing", "paid_work", "first_gen",
       "older_sib", "living", "province", "city", "career_services"]
FEATURES = NUM + CAT
OUTCOMES = ["interview_calls", "offers", "job_status", "months_to_job", "salary", "job_channel", "same_field"]
assert not set(FEATURES) & set(OUTCOMES)


def load_clean(path):
    """Notebook Sections 1.1–1.4: load, clean, encode. Returns the analysis table."""
    raw = pd.read_excel(path)
    assert raw.shape[1] == len(SHORT)
    df = raw.copy(); df.columns = SHORT
    d = df[df["stage"] != OTHER_STAGE].copy()
    answer_cols = [c for c in SHORT if c not in ("timestamp", "source", "resp_id")]
    d = d.drop_duplicates(subset=answer_cols)
    d = d[d["attention"] == "Sometimes"]
    d["grad_dt"] = pd.to_datetime(d["grad_date"], format="%m/%Y")
    d["months_since_grad"] = ((d["timestamp"] - d["grad_dt"]).dt.days / 30.44).round(1)
    d["age_at_grad"] = d["age"] - d["months_since_grad"] / 12
    bad_age = ~d["age_at_grad"].between(19, 32)
    bad_fg = (d["first_gen"] == "Yes") & d["parent_edu"].isin(["Bachelor’s", "Master’s or higher"])
    had_work = d["job_status"].isin(WORKED)
    bad_job = (~had_work & d["salary"].notna()) | (had_work & d["salary"].isna())
    d = d[~(bad_age | bad_fg | bad_job)].copy()

    d["paid_work"] = d["paid_work"].fillna("None")
    for c, m in ORD.items():
        d[c + "_ord"] = d[c].astype(str).map(m)
    add_referral_columns(d)
    d["graduated"] = (d["months_since_grad"] > 0).astype(int)
    d["got_offer"] = (d["offers_ord"] >= 1).astype(int)
    had_work = d["job_status"].isin(WORKED)
    d["job_6m"] = np.where(had_work & (d["months_to_job"] <= 6), 1, 0)
    d["job_6m_eligible"] = (d["graduated"] == 1) & ~((d["months_since_grad"] < 6) & ~had_work)
    return d


def add_referral_columns(d):
    d["ref_family"] = d["referrals"].str.contains("Family").astype(int)
    d["ref_friends"] = d["referrals"].str.contains("Friends").astype(int)
    d["ref_alumni"] = d["referrals"].str.contains("Alumni").astype(int)
    d["n_ref_sources"] = d[["ref_family", "ref_friends", "ref_alumni"]].sum(axis=1)
    return d


def make_pre(scale=True):
    """Notebook Section 1.4: imputation + scaling + one-hot, fitted inside each model pipeline."""
    num_steps = [("imp", SimpleImputer(strategy="median", add_indicator=True))]
    if scale:
        num_steps.append(("sc", StandardScaler()))
    return ColumnTransformer([
        ("num", Pipeline(num_steps), NUM),
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT)])


def answers_to_row(a, now):
    """Turn one person's form answers (same wording as the survey) into the model's feature row.

    Uses the same rules as load_clean: ordinal maps, 'Prefer not to say' → missing,
    blank paid work → 'None', referral split, months since graduation.
    """
    r = {}
    for k in ["stage", "gender", "pre_uni", "field", "degree", "uni_type", "standing", "first_gen",
              "older_sib", "living", "province", "city", "career_services"]:
        r[k] = a[k]
    r["paid_work"] = a.get("paid_work") or "None"
    r["age"] = float(a["age"])
    r["cgpa"] = np.nan if a.get("cgpa") in (None, "") else float(a["cgpa"])
    r["internships"] = float(a["internships"])
    r["tech_skill"] = float(a["tech_skill"])
    r["english"] = float(a["english"])
    for c in ["projects", "certs", "hh_income", "parent_edu"]:
        r[c + "_ord"] = ORD[c].get(str(a[c]), np.nan)
    refs = a.get("referrals") or []
    referrals = ", ".join(refs) if refs else "No one"
    r["ref_family"] = int("Family" in referrals)
    r["ref_friends"] = int("Friends" in referrals)
    r["ref_alumni"] = int("Alumni" in referrals)
    r["n_ref_sources"] = r["ref_family"] + r["ref_friends"] + r["ref_alumni"]
    grad = pd.Timestamp(year=int(a["grad_year"]), month=int(a["grad_month"]), day=1)
    r["months_since_grad"] = round((pd.Timestamp(now) - grad).days / 30.44, 1)
    return pd.DataFrame([r])[FEATURES]
