"""Live demo endpoints for the website's step-by-step walkthrough (#/demo).

Every model here is trained on request on the cleaned survey data (models/demo_data.json),
with the same preprocessing, split and settings as the notebook, so the presenter can
change a parameter and show the result immediately.
"""
import json, sys, time
from functools import lru_cache
from pathlib import Path
import numpy as np, pandas as pd
from fastapi import APIRouter, HTTPException
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (accuracy_score, precision_score, recall_score, f1_score, roc_auc_score,
                             roc_curve, confusion_matrix, silhouette_score)
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml"))
from pipeline import make_pre, FEATURES, NUM, CAT, SEED  # noqa: E402

M = ROOT / "models"
router = APIRouter(prefix="/api/demo")
STATIC = json.load(open(M / "demo_static.json", encoding="utf-8"))
D = pd.read_json(M / "demo_data.json", orient="split", dtype={"paid_work": str})
D["paid_work"] = D["paid_work"].fillna("None")

QUESTION = {"stage": "Career stage", "age": "Age", "gender": "Gender", "pre_uni": "Pre-university route", "field": "Field of study",
            "degree": "Degree level", "cgpa": "CGPA", "uni_type": "University type", "standing": "University standing",
            "internships": "Internships", "projects": "Projects", "certs": "Certifications", "paid_work": "Paid work during studies",
            "tech_skill": "Technical skill (1–5)", "english": "English (1–5)", "hh_income": "Household income",
            "parent_edu": "Parent education", "first_gen": "First in family at university", "older_sib": "Older sibling at university",
            "living": "Where they lived", "province": "Province", "city": "City size", "career_services": "Career services",
            "referrals": "Referral sources", "months_since_grad": "Months since graduation", "projects_ord": "Projects",
            "certs_ord": "Certifications", "hh_income_ord": "Household income", "parent_edu_ord": "Parent education",
            "ref_family": "Family referral", "ref_friends": "Friend referral", "ref_alumni": "Alumni / teacher referral",
            "n_ref_sources": "Number of referral sources"}


def r3(x):
    return None if x is None or (isinstance(x, float) and np.isnan(x)) else round(float(x), 3)


@router.get("/static")
def static():
    return {**STATIC, "rows": len(D), "real": int((D.source == "Real").sum()), "offer_rate": r3(D.got_offer.mean())}


# ---------------- Preprocessing: one respondent before and after ----------------
@lru_cache(1)
def fitted_pre():
    return make_pre().fit(D[FEATURES])


@router.get("/respondent")
def respondent(i: int = 0):
    i = i % len(D)
    row = D.iloc[i]
    raw_keys = ["stage", "age", "gender", "field", "uni_type", "standing", "cgpa", "internships", "projects", "certs", "tech_skill",
                "english", "hh_income", "parent_edu", "first_gen", "province", "city", "career_services", "referrals", "grad_date", "offers"]
    raw = [{"question": QUESTION.get(k, "Graduation (MM/YYYY)" if k == "grad_date" else "Job offers received" if k == "offers" else k),
            "answer": None if pd.isna(row[k]) else str(row[k])} for k in raw_keys]
    eng = [{"feature": k, "meaning": QUESTION.get(k, k), "value": None if pd.isna(row[k]) else (r3(row[k]) if k in NUM else str(row[k]))}
           for k in NUM]
    pre = fitted_pre()
    vec = pre.transform(D[FEATURES].iloc[[i]])[0]
    names = pre.get_feature_names_out()
    model_in = [{"column": n.split("__", 1)[1], "value": r3(v)} for n, v in zip(names, vec) if n.startswith("num__") or v != 0]
    return {"index": i, "id": row.resp_id, "source": row.source, "raw": raw, "engineered": eng, "model_input": model_in,
            "n_columns": len(names), "target": int(row.got_offer)}


# ---------------- EDA: offer rate by any factor, computed live ----------------
BINS = {"cgpa": ([0, 2.5, 2.8, 3.1, 3.4, 4.01], ["up to 2.5", "2.5–2.8", "2.8–3.1", "3.1–3.4", "above 3.4"]),
        "internships": ([-.1, 0, 1, 2, 3, 7], ["0", "1", "2", "3", "4–7"]),
        "age": ([19, 22, 24, 26, 31], ["20–22", "23–24", "25–26", "27–30"]),
        "months_since_grad": ([-13, 0, 12, 24, 36, 61], ["not graduated yet", "0–1 yr", "1–2 yrs", "2–3 yrs", "3–5 yrs"])}


@router.get("/eda")
def eda(factor: str = "standing"):
    if factor not in D.columns:
        raise HTTPException(400, "Unknown factor")
    s = D[factor]
    if factor in BINS:
        edges, labels = BINS[factor]
        c = pd.cut(s, edges, labels=labels, include_lowest=True)
        s = c.astype(object).where(c.notna(), "Missing")
    elif factor in ("tech_skill", "english", "n_ref_sources", "projects_ord", "certs_ord"):
        s = s.astype("Int64").astype(str)
    else:
        s = s.fillna("Missing").astype(str)
    g = D.assign(_g=s).groupby("_g", sort=False)["got_offer"].agg(["mean", "size"])
    if factor in BINS:
        g = g.reindex([l for l in BINS[factor][1] + ["Missing"] if l in g.index])
    elif factor in ("tech_skill", "english", "n_ref_sources"):
        g = g.sort_index()
    if factor not in BINS and factor not in ("tech_skill", "english", "n_ref_sources"):
        g = g.sort_values("mean", ascending=False)
    test = next((t for t in STATIC["tests"] if t["variable"] == factor or t["variable"] == factor + "_ord"), None)
    return {"factor": factor, "label": QUESTION.get(factor, factor), "overall": r3(D.got_offer.mean()),
            "groups": [{"group": k, "rate": r3(v["mean"]), "n": int(v["size"])} for k, v in g.iterrows()], "test": test}


# ---------------- Prediction: train any model live ----------------
MODELS = ["Logistic Regression", "Naive Bayes", "KNN", "Decision Tree", "Random Forest"]


def build(name, p):
    if name == "Logistic Regression":
        return Pipeline([("pre", make_pre()), ("m", LogisticRegression(C=float(p.get("C", 0.1)), max_iter=2000))])
    if name == "Naive Bayes":
        return Pipeline([("pre", make_pre()), ("m", GaussianNB(var_smoothing=10 ** float(p.get("log_var_smoothing", -1))))])
    if name == "KNN":
        return Pipeline([("pre", make_pre()), ("m", KNeighborsClassifier(n_neighbors=int(p.get("n_neighbors", 51)), weights=p.get("weights", "distance")))])
    if name == "Decision Tree":
        md = p.get("max_depth", 8)
        return Pipeline([("pre", make_pre(False)), ("m", DecisionTreeClassifier(max_depth=None if md in (None, 0, "None") else int(md),
                                                                                  min_samples_leaf=int(p.get("min_samples_leaf", 20)), random_state=SEED))])
    if name == "Random Forest":
        md = p.get("max_depth", 6)
        return Pipeline([("pre", make_pre(False)), ("m", RandomForestClassifier(n_estimators=int(p.get("n_estimators", 300)),
                                                                                  max_depth=None if md in (None, 0, "None") else int(md),
                                                                                  min_samples_leaf=int(p.get("min_samples_leaf", 1)), random_state=SEED, n_jobs=-1))])
    if name == "Baseline (majority)":
        return Pipeline([("pre", make_pre()), ("m", DummyClassifier(strategy="most_frequent"))])
    raise HTTPException(400, "Unknown model")


def scores(y, p, pr):
    return {"accuracy": r3(accuracy_score(y, p)), "precision": r3(precision_score(y, p, zero_division=0)), "recall": r3(recall_score(y, p)),
            "f1": r3(f1_score(y, p)), "roc_auc": r3(roc_auc_score(y, pr))}


def importance(est):
    pre, m = est.named_steps["pre"], est.named_steps["m"]
    names = pre.get_feature_names_out()
    if hasattr(m, "coef_"):
        w = np.abs(m.coef_[0])
    elif hasattr(m, "feature_importances_"):
        w = m.feature_importances_
    else:
        return None
    def q(n):
        n = n.split("__", 1)[1].replace("missingindicator_", "")
        return n if n in NUM else next((c for c in CAT if n.startswith(c + "_")), n)
    s = pd.Series(w, index=[q(n) for n in names]).groupby(level=0).sum().sort_values(ascending=False).head(8)
    s = s / s.sum()
    return [{"feature": QUESTION.get(k, k), "weight": r3(v)} for k, v in s.items()]


@router.post("/train")
def train(body: dict):
    name, params = body.get("model", "Logistic Regression"), body.get("params", {})
    target = body.get("target", "got_offer")
    test_size, seed = float(body.get("test_size", .2)), int(body.get("seed", SEED))
    if not .1 <= test_size <= .4:
        raise HTTPException(400, "Test size must be between 10% and 40%")
    data = D if target == "got_offer" else D[D.job_6m_eligible.astype(bool)]
    X, y = data[FEATURES], data[target]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=test_size, stratify=y, random_state=seed)
    t0 = time.perf_counter()
    est = build(name, params).fit(X_tr, y_tr)
    ms = (time.perf_counter() - t0) * 1000
    pr = est.predict_proba(X_te)[:, 1]; p = (pr >= float(body.get("threshold", .5))).astype(int)
    base = build("Baseline (majority)", {}).fit(X_tr, y_tr)
    cv = None
    if body.get("cv", True):
        cv = r3(cross_val_score(build(name, params), X_tr, y_tr, cv=StratifiedKFold(5, shuffle=True, random_state=seed), scoring="roc_auc").mean())
    explain = explain_model(name, est, X_tr, y_tr, X_te, y_te, int(body.get("student", 0)))
    fpr, tpr, _ = roc_curve(y_te, pr)
    idx = np.unique(np.linspace(0, len(fpr) - 1, min(60, len(fpr))).astype(int))
    return {"model": name, "params": params, "target": target, "train_size": len(y_tr), "test_size": len(y_te),
            "positive_rate": r3(y.mean()), "train_ms": round(ms), "cv_roc_auc": cv,
            "test": scores(y_te, p, pr), "baseline": scores(y_te, base.predict(X_te), base.predict_proba(X_te)[:, 1]),
            "confusion": confusion_matrix(y_te, p).tolist(),
            "roc": [{"fpr": r3(fpr[i]), "tpr": r3(tpr[i])} for i in idx], "importance": importance(est), "explain": explain}


def nice(n):
    n = n.split("__", 1)[1]
    if n.startswith("missingindicator_"):
        return QUESTION.get(n.replace("missingindicator_", ""), n) + " was missing"
    if n in NUM:
        return QUESTION.get(n, n)
    c = next((c for c in CAT if n.startswith(c + "_")), None)
    return f"{QUESTION.get(c, c)}: {n[len(c) + 1:]}" if c else n


def explain_model(name, est, X_tr, y_tr, X_te, y_te, student):
    pre, m = est.named_steps["pre"], est.named_steps["m"]
    names = list(pre.get_feature_names_out())
    if name == "Logistic Regression":
        w = pd.Series(m.coef_[0], index=[nice(n) for n in names])
        top = pd.concat([w.sort_values().head(6), w.sort_values().tail(8)])
        return {"kind": "lr", "intercept": r3(m.intercept_[0]),
                "coefs": [{"term": k, "coef": r3(v), "odds": r3(np.exp(v))} for k, v in top.sort_values(ascending=False).items()]}
    if name == "Naive Bayes":
        out = []
        for f in ["cgpa", "internships", "tech_skill", "english"]:
            j = names.index("num__" + f); mu, var = m.theta_[:, j], m.var_[:, j]
            grid = np.linspace(-3, 3, 61)
            pdf = [np.exp(-(grid - mu[c]) ** 2 / (2 * var[c])) / np.sqrt(2 * np.pi * var[c]) for c in (0, 1)]
            raw = X_tr[f].dropna(); sc = pre.named_transformers_["num"].named_steps["sc"]
            k = NUM.index(f) if f in NUM else 0
            mean_, scale_ = sc.mean_[k], sc.scale_[k]
            out.append({"feature": QUESTION.get(f, f), "mean_no": r3(mu[0] * scale_ + mean_), "mean_yes": r3(mu[1] * scale_ + mean_),
                        "curve": [{"x": r3(g * scale_ + mean_), "no": r3(a), "yes": r3(b)} for g, a, b in zip(grid, pdf[0], pdf[1])]})
        return {"kind": "nb", "prior_yes": r3(m.class_prior_[1]), "features": out}
    if name == "KNN":
        Xt, Xs = pre.transform(X_tr), pre.transform(X_te)
        s = student % len(Xs)
        dist, idx = m.kneighbors(Xs[[s]], n_neighbors=m.n_neighbors)
        ytr = y_tr.values; nb = ytr[idx[0]]
        pca = PCA(2, random_state=SEED).fit(Xt); P = pca.transform(Xt); q = pca.transform(Xs[[s]])[0]
        rng = np.random.default_rng(SEED); pick = rng.choice(len(Xt), 350, replace=False)
        near = set(idx[0].tolist())
        row = X_te.iloc[s]
        return {"kind": "knn", "student": s, "n_test": len(Xs), "k": int(m.n_neighbors), "yes": int(nb.sum()), "no": int(len(nb) - nb.sum()),
                "chance": r3(m.predict_proba(Xs[[s]])[0, 1]), "actual": int(y_te.iloc[s]),
                "profile": {"CGPA": r3(row.cgpa), "Internships": int(row.internships), "University": row.standing, "Field": row.field, "Technical skill": int(row.tech_skill)},
                "points": [{"x": r3(P[i, 0]), "y": r3(P[i, 1]), "o": int(ytr[i])} for i in pick if i not in near],
                "neighbours": [{"x": r3(P[i, 0]), "y": r3(P[i, 1]), "o": int(ytr[i])} for i in idx[0]],
                "me": {"x": r3(q[0]), "y": r3(q[1])}}
    if name == "Decision Tree":
        t = m.tree_
        def node(i, depth):
            yes = t.value[i][0]; tot = yes.sum(); rate = yes[1] / tot if tot else 0
            n = {"samples": int(t.n_node_samples[i]), "rate": r3(rate)}
            if t.children_left[i] == -1 or depth >= 3:  # three levels of questions
                n["leaf"] = True; n["more"] = bool(t.children_left[i] != -1)
                return n
            f = nice(names[t.feature[i]]); th = t.threshold[i]
            raw_n = names[t.feature[i]].split("__", 1)[1]
            if raw_n in NUM:
                n["rule"], n["left_label"], n["right_label"] = f"{f} ≤ {th:.2f}?", "yes", "no"
            else:
                n["rule"], n["left_label"], n["right_label"] = f"{f}?", "no", "yes"
            n["left"], n["right"] = node(t.children_left[i], depth + 1), node(t.children_right[i], depth + 1)
            return n
        tr_acc = accuracy_score(y_tr, est.predict(X_tr)); te_acc = accuracy_score(y_te, est.predict(X_te))
        return {"kind": "tree", "root": node(0, 0), "depth": int(m.get_depth()), "leaves": int(m.get_n_leaves()),
                "train_acc": r3(tr_acc), "test_acc": r3(te_acc)}
    if name == "Random Forest":
        Xs = pre.transform(X_te)
        probs = np.array([t.predict_proba(Xs)[:, 1] for t in m.estimators_])
        n = len(probs); steps = sorted(set([1, 2, 3, 5, 10, 20, 30, 50, 75, 100, 150, 200, 250, 300, n]) & set(range(1, n + 1)))
        curve = [{"trees": k, "auc": r3(roc_auc_score(y_te, probs[:k].mean(0)))} for k in steps]
        Xs0 = Xs[[student % len(Xs)]]
        votes = np.array([t.predict(Xs0)[0] for t in m.estimators_])
        tr_acc = accuracy_score(y_tr, est.predict(X_tr)); te_acc = accuracy_score(y_te, est.predict(X_te))
        return {"kind": "rf", "curve": curve, "votes_yes": int(votes.sum()), "votes": len(votes), "train_acc": r3(tr_acc), "test_acc": r3(te_acc)}
    return None


TUNED = {"Logistic Regression": {"C": 0.1}, "Naive Bayes": {"log_var_smoothing": -1}, "KNN": {"n_neighbors": 51, "weights": "distance"},
         "Decision Tree": {"max_depth": 8, "min_samples_leaf": 20}, "Random Forest": {"max_depth": 6, "min_samples_leaf": 1, "n_estimators": 300}}


@router.post("/compare")
def compare(body: dict):
    seed, test_size = int(body.get("seed", SEED)), float(body.get("test_size", .2))
    X, y = D[FEATURES], D.got_offer
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=test_size, stratify=y, random_state=seed)
    out = []
    for name in ["Baseline (majority)"] + MODELS:
        est = build(name, TUNED.get(name, {})).fit(X_tr, y_tr)
        pr = est.predict_proba(X_te)[:, 1]
        out.append({"model": name, **scores(y_te, est.predict(X_te), pr)})
    return {"rows": out, "tuned": TUNED}


@router.get("/realcheck")
def realcheck():
    """Train on simulated rows only, then predict the real respondents."""
    sim, real = D[D.source != "Real"], D[D.source == "Real"]
    est = build("Logistic Regression", {"C": 0.1}).fit(sim[FEATURES], sim.got_offer)
    pr = est.predict_proba(real[FEATURES])[:, 1]; p = (pr >= .5).astype(int)
    rows = [{"id": r.resp_id, "stage": r.stage, "field": r.field, "cgpa": r3(r.cgpa), "internships": int(r.internships),
             "actual": int(r.got_offer), "chance": r3(c), "predicted": int(q)} for r, c, q in zip(real.itertuples(), pr, p)]
    return {"rows": rows, "correct": int((p == real.got_offer.values).sum()), "n": len(real),
            "roc_auc": r3(roc_auc_score(real.got_offer, pr)), "real_offer_rate": r3(real.got_offer.mean()), "sim_offer_rate": r3(sim.got_offer.mean())}


# ---------------- Clustering: K-Means with any k ----------------
SEG = ["cgpa", "internships", "projects_ord", "certs_ord", "tech_skill", "english", "hh_income_ord", "parent_edu_ord", "n_ref_sources"]


@lru_cache(1)
def seg_matrix():
    S = D[SEG].fillna(D[SEG].median())
    return StandardScaler().fit_transform(S)


@lru_cache(1)
def elbow():
    Z = seg_matrix(); out = []
    for k in range(2, 9):
        km = KMeans(k, n_init=10, random_state=SEED).fit(Z)
        out.append({"k": k, "inertia": round(float(km.inertia_)), "silhouette": r3(silhouette_score(Z, km.labels_))})
    return out


@router.get("/cluster")
def cluster(k: int = 4):
    if not 2 <= k <= 8:
        raise HTTPException(400, "k must be between 2 and 8")
    Z = seg_matrix()
    km = KMeans(k, n_init=20, random_state=SEED).fit(Z)
    lab = km.labels_
    pca = PCA(2, random_state=SEED).fit(Z); P = pca.transform(Z); C = pca.transform(km.cluster_centers_)
    rng = np.random.default_rng(SEED); pick = rng.choice(len(D), size=min(500, len(D)), replace=False)
    prof = D.assign(c=lab).groupby("c").agg(size=("got_offer", "size"), offer_rate=("got_offer", "mean"), cgpa=("cgpa", "mean"),
                                               internships=("internships", "mean"), english=("english", "mean"), tech=("tech_skill", "mean"),
                                               income=("hh_income_ord", "mean"), referrals=("n_ref_sources", "mean"),
                                               first_gen=("first_gen", lambda s: (s == "Yes").mean()))
    centers = pd.DataFrame(km.cluster_centers_, columns=SEG)
    exp_ = centers[["internships", "projects_ord", "certs_ord", "tech_skill"]].mean(axis=1)
    ses_ = centers[["hh_income_ord", "parent_edu_ord"]].mean(axis=1)
    def nm(c):
        return ("More experience" if exp_[c] > exp_.median() else "Less experience") + ", " + ("higher income" if ses_[c] > ses_.median() else "lower income")
    return {"k": k, "silhouette": r3(silhouette_score(Z, lab)), "elbow": elbow(),
            "explained": [r3(v) for v in pca.explained_variance_ratio_],
            "points": [{"x": r3(P[i, 0]), "y": r3(P[i, 1]), "c": int(lab[i])} for i in pick],
            "centers": [{"x": r3(C[c, 0]), "y": r3(C[c, 1]), "c": c} for c in range(k)],
            "profiles": [{"cluster": int(c), "name": nm(c), **{kk: r3(vv) for kk, vv in row.items()}} for c, row in prof.iterrows()]}


# ---------------- Association rules: Apriori / FP-Growth with any thresholds ----------------
@lru_cache(1)
def basket():
    d = D
    return pd.DataFrame({
        "internships≥2": d.internships >= 2, "projects 3+": d.projects_ord == 2, "certification": d.certs_ord >= 1,
        "tech skill≥4": d.tech_skill >= 4, "English=5": d.english == 5, "CGPA≥3.3": d.cgpa >= 3.3,
        "top-10 uni": d.standing == "Top 10 in Pakistan", "freelanced": d.paid_work.str.contains("reelanc"),
        "ref: family": d.ref_family == 1, "ref: friends": d.ref_friends == 1, "ref: alumni/teachers": d.ref_alumni == 1,
        "income>150k": d.hh_income_ord >= 2, "first-gen": d.first_gen == "Yes", "field: CS": d.field.str.startswith("Computer"),
        "OFFER": d.got_offer == 1}).astype(bool)


@router.post("/rules")
def rules(body: dict):
    from mlxtend.frequent_patterns import apriori, fpgrowth, association_rules
    sup, conf, lift = float(body.get("min_support", .05)), float(body.get("min_confidence", .6)), float(body.get("min_lift", 1.2))
    if not .02 <= sup <= .5 or not .3 <= conf <= .95:
        raise HTTPException(400, "Support must be 2–50% and confidence 30–95%")
    B = basket()
    t0 = time.perf_counter(); fa = apriori(B, min_support=sup, use_colnames=True); ta = (time.perf_counter() - t0) * 1000
    t0 = time.perf_counter(); ff = fpgrowth(B, min_support=sup, use_colnames=True); tf = (time.perf_counter() - t0) * 1000
    same = set(map(frozenset, fa.itemsets)) == set(map(frozenset, ff.itemsets))
    out, n_rules = [], 0
    if len(ff):
        r = association_rules(ff, metric="confidence", min_threshold=conf)
        r = r[r.lift >= lift]
        ml = int(body.get("max_len", 4))
        r = r[r.antecedents.apply(len) <= ml]; n_rules = len(r)
        target = body.get("only_offer", True)
        if target:
            r = r[r.consequents.apply(lambda s: s == frozenset({"OFFER"}))]
        r = r.sort_values(["lift", "support"], ascending=False).head(15)
        out = [{"if": " + ".join(sorted(a)), "then": " + ".join(sorted(c)), "support": r3(s), "confidence": r3(cf), "lift": r3(l),
                "people": int(round(s * len(B)))} for a, c, s, cf, l in zip(r.antecedents, r.consequents, r.support, r.confidence, r.lift)]
    return {"itemsets": len(ff), "apriori_ms": round(ta, 1), "fpgrowth_ms": round(tf, 1), "identical": same, "rules_total": n_rules,
            "rules": out, "base_rate": r3(B.OFFER.mean()), "min_people": int(np.ceil(sup * len(B))),
            "items": [{"item": k, "support": r3(v)} for k, v in B.mean().sort_values(ascending=False).items()]}


# ---------------- Fairness of the final model ----------------
@router.get("/fairness")
def fairness(attribute: str = "hh_income"):
    if attribute not in ("gender", "first_gen", "city", "province", "hh_income", "uni_type"):
        raise HTTPException(400, "Unknown attribute")
    X, y = D[FEATURES], D.got_offer
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=.2, stratify=y, random_state=SEED)
    est = build("Logistic Regression", {"C": 0.1}).fit(X_tr, y_tr)
    te = D.loc[X_te.index].assign(pred=est.predict(X_te))
    rows = []
    for g, gg in te.groupby(te[attribute].fillna("Prefer not to say")):
        pos = gg[gg.got_offer == 1]
        rows.append({"group": g, "n": len(gg), "actual": r3(gg.got_offer.mean()), "predicted": r3(gg.pred.mean()),
                     "recall": r3((pos.pred == 1).mean()) if len(pos) else None})
    return {"attribute": attribute, "label": QUESTION.get(attribute, attribute), "rows": rows}
