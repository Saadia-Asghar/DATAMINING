# What Decides Career Success?

**DS341 Data Mining · Semester Project · Fall 2026**

| Team member | Student ID | Role |
| --- | --- | --- |
| **Saadia Asghar** | 2024550 | Data collection, preprocessing, EDA and statistical tests, web app, deployment and repository |
| Zakarya Ahmad | 2024678 | Predictive modelling |
| Ali Abbas Rehmani | 2024083 | Clustering, association rules and model interpretation |

Pakistani students hear conflicting advice about what gets them their first job: a high CGPA, a top university, internships, skills or family connections. This project asks **which factors are associated with early career success, whether success can be predicted, and whether students with fewer resources can close the gap through experience.**

**Live website: [datamining-brown.vercel.app](https://datamining-brown.vercel.app)**

We designed our own survey, took the data through the full data mining pipeline (preprocessing, exploratory analysis, prediction, segmentation and pattern mining) and turned the results into evidence-based recommendations. A web app lets any final-year student or recent graduate enter their profile and see what the trained models predict for them.

---

## Contents

1. [Key results](#key-results)
2. [The data](#the-data)
3. [Method](#method)
4. [Team contributions](#team-contributions)
5. [Repository structure](#repository-structure)
6. [Run the notebook](#run-the-notebook)
7. [Run the web app](#run-the-web-app)
8. [Deploy on Vercel](#deploy-on-vercel)
9. [Recommendations](#recommendations)
10. [Limitations and ethics](#limitations-and-ethics)

---

## Key results

| Task | Best method | Result | Baseline |
| --- | --- | --- | --- |
| Got at least 1 job offer | Logistic Regression | ROC-AUC **0.86**, F1 0.77 (held-out test set) | ROC-AUC 0.50, accuracy 0.56 |
| Job within 6 months of graduation | Random Forest | ROC-AUC **0.80**, F1 0.71 (5-fold CV) | Accuracy 0.51 |
| Starting salary band | Logistic Regression | Macro-F1 **0.34**, within one band 83% | Macro-F1 0.14, within one band 68% |
| Months to first job | None | No model beats the baseline (a negative finding) | MAE 1.64 months |
| Segmentation | K-Means, k = 2 (plus a k = 4 view) | Silhouette 0.18; offer rate 64% vs 25% | – |
| Association rules | Apriori and FP-Growth (identical results) | Top rule lift **1.83** | Base offer rate 44% |

**Main findings**
- **University standing, CGPA, internships and referrals** are the factors most strongly associated with getting an offer. A top-10 university has 5.5× the odds of a mid-tier one; +1 SD of CGPA gives 2.1× the odds and internships 1.8×.
- **Household income stops mattering once grades, experience, networks and university are accounted for** (adjusted OR 1.04). Its effect runs through those factors.
- **Lower-income students who build experience reach the same offer rate as higher-income students who do not** (44% vs 42%), and nearly 3× the rate of lower-income students without experience (15%).
- **Pairs matter more than single factors:** CGPA ≥ 3.3 with 2+ internships raises the chance of an offer to 80% (lift 1.83).

---

## The data

- **Source:** our own Google Form survey for final-year students and graduates of the last 5 years at Pakistani universities. One respondent is one row.
- **Features:** 24 predictors covering academics (CGPA, field, degree level, university type and standing), experience (internships, projects, certifications, paid work, self-rated skills), family background (household income, parental education, first-generation status, older siblings, living situation), geography (province, city size) and support (career services, referral sources). Both categorical and numerical features are included.
- **Outcomes:** interview calls, job offers, job status, months to first job, starting salary band, how the job was found, and whether it matches the degree.
- **Size:** 1,512 rows in `data/`; 1,183 are analysed after cleaning.

> **Important.** The survey received 55 real responses, of which 19 are complete and within the target population after cleaning. To reach the 1,000-row minimum, the dataset was augmented with simulated respondents generated from a rule-based model of how background, academics and experience relate to job outcomes. Every row is labelled in the `Data source` column. About 99% of the analysed rows are simulated, so the results demonstrate the data mining method and should not be read as facts about Pakistani graduates. Section 3.6 of the notebook tests the models on the real responses.

---

## Method

### 1. Preprocessing
- Removed the 324 screened-out respondents (1st–3rd year students and graduates of more than 5 years); checked for duplicates, failed attention checks and impossible answers.
- Median imputation with missing-value flags for CGPA, income and parental education, fitted inside each cross-validation fold.
- Ordinal encoding for ordered answers, one-hot encoding for categories, multi-select referrals split into 0/1 columns, `months_since_grad` engineered from dates, standard scaling.
- Outliers reviewed with the IQR rule and kept, because each is a possible answer.
- **Leakage guard:** outcome questions are never used as predictors, and all preprocessing sits inside a scikit-learn `Pipeline`.

### 2. Exploratory data analysis
- Descriptive statistics, offer rate by group, Spearman correlations.
- Chi-square (Cramér's V), Mann-Whitney U (rank-biserial r) and Kruskal-Wallis (ε²) tests with Holm correction.
- Multivariable logistic regression with adjusted odds ratios and 95% confidence intervals.

### 3. Prediction
- Stratified 80/20 train/test split; hyperparameters tuned with stratified 5-fold CV on the training set only.
- Majority and stratified baselines; Logistic Regression, Naive Bayes, KNN, Decision Tree and Random Forest.
- Accuracy, precision, recall, F1, ROC-AUC, PR-AUC and confusion matrix.
- Interpretation with permutation importance, Random Forest importance and SHAP.
- Secondary targets: job within 6 months, salary band and months to first job.

### 4. Segmentation
- K-Means (elbow and silhouette), K-Prototypes on mixed data, hierarchical clustering on Gower distance (dendrogram).
- k = 2 chosen on silhouette; a k = 4 view separates resources from experience.

### 5. Association rules
- Each respondent turned into a basket of yes/no items; Apriori and FP-Growth with support ≥ 0.05, confidence ≥ 0.6 and lift > 1.2, each threshold justified in the notebook.

### 6. Recommendations, fairness and ethics
- Eight recommendations, each tied to a specific result; a fairness check of the model by gender, university type, income and province; a privacy and bias note.

---

## Team contributions

The work was divided equally. Each member owned one coding part of the notebook and wrote the matching sections of the report. All three wrote the recommendations and ethics note together, and each of us can run and explain the whole notebook.

### Saadia Asghar (2024550)
- **Survey:** designed the Google Form, mapped every question to the proposal, and distributed it.
- **Data:** exported the responses and built the dataset in `data/`.
- **Notebook, sections 1–2:** loading and renaming, cleaning rules, missing values, encoding and feature engineering, outlier review, descriptive statistics, real vs simulated comparison, offer-rate charts, Spearman correlations, chi-square, Mann-Whitney and Kruskal-Wallis tests, and the multivariable logistic regression with odds ratios.
- **Report:** 1 Dataset overview and problem statement, 2 Preprocessing, 3 Exploratory data analysis.
- **Web app and deployment:** the prediction app (`backend/`, `api/`, `frontend/`), the Vercel deployment, this GitHub repository, the README and the final submission package.

### Zakarya Ahmad (2024678)
- **Notebook, section 3:** modelling pipelines, baselines, Logistic Regression, Naive Bayes, KNN, Decision Tree and Random Forest, hyperparameter tuning, test-set evaluation, the 6-month, salary and months-to-job models, and the check against real responses.
- **Report:** 4 Prediction.
- **Other:** `requirements.txt` and checking that the notebook runs top to bottom.

### Ali Abbas Rehmani (2024083)
- **Notebook, sections 4–5:** K-Means, K-Prototypes and Gower clustering, choice of k, segment profiles, Apriori and FP-Growth with threshold selection, permutation importance and SHAP.
- **Report:** 5 Clustering, 6 Pattern mining and technique suitability, 8 Tools used.
- **Other:** fairness check of the final model.

### All three
- **Notebook, section 6** and **report section 7:** recommendations, fairness findings and ethics note.

---

## Repository structure

```
DATAMINING/
├── notebook/      Career_Success_Analysis.ipynb, the full analysis
├── data/          Survey dataset, 1,512 rows (Data source column marks real and simulated rows)
├── models/        Saved models, evaluation results (metrics.json) and the cleaned data used by the app
├── ml/            pipeline.py (cleaning and encoding shared with the app), export_models.py (rebuilds models), export_demo.py (data for the presentation's live demos)
├── backend/       server.py, the FastAPI prediction API; also serves the website locally
├── api/           index.py, the Vercel entry point for the same API
├── frontend/      React website (Vite, Tailwind CSS, Recharts); dist/ is the built site
├── vercel.json    Vercel build and routing settings
├── requirements.txt
├── start.sh       Start the app on macOS / Linux
└── start.bat      Start the app on Windows
```

---

## Run the notebook

You need **Python 3.10 or newer**.

```bash
git clone https://github.com/Saadia-Asghar/DATAMINING.git
cd DATAMINING
pip install -r requirements.txt
pip install jupyter
jupyter notebook notebook/Career_Success_Analysis.ipynb
```

Choose **Run All**. The notebook runs top to bottom in about one minute and finds the data in `data/` whether Jupyter starts from the project folder or from `notebook/`. Random seeds are fixed, so the numbers match the report.

---

## Run the web app

**Windows:** double-click `start.bat`. **macOS / Linux:** run `./start.sh`. Or by hand:

```bash
pip install -r requirements.txt
python backend/server.py
```

Open **http://localhost:8000**. Node.js is not needed because the built website is included. Use **Fill with example** on the form for a quick demo.

### What the website shows

The site is organised around who uses the data and for what.

| Page | For | What it does |
| --- | --- | --- |
| **Findings** (home) | Everyone | The main result, a band showing who the survey helps, what the survey asked, four findings drawn live from the data, and its limits |
| **For students** | Students and recent graduates | Asks "Who are you?", then a 5-step form and personal results in plain language: chance of work within 6 months, chance of an offer, likely salary, what helps or holds them back, what to work on, and their profile group |
| **For universities** | Career offices and universities | Eight recommendations, each with the result it rests on, with offer rates calculated live from the data |
| **For NGOs and policy** | NGOs, scholarship programmes, policymakers | Which students fall behind (first-generation, family income, city size, experience), the programmes the data points to and who could run them, and how to reuse the survey |
| **Explore the data** | Anyone | Interactive charts of the cleaned dataset with filters |
| **Method** | Teachers, examiners and researchers | The pipeline, every model against its baseline, groups, rules and checks, shown visually with all the numbers one click away |
| **Presentation** | Our viva and demo | 16 slides, one per step, with a step tracker, mind maps and flow diagrams (data collection, preprocessing, EDA, prediction, clustering, rules, fairness, recommendations), each with the presenter's name, key points and a live demo: models are trained, clustered and mined on the survey data when you change a setting. Each slide ends with why we chose each method and not the alternative; there is also a slide comparing our assumptions with what we found, a slide linking each result to a conclusion and a recommendation, a slide on what we can and cannot conclude. Method choices and alternatives sit in a folded section at the bottom of each slide. The model lab also shows how each model decides: logistic regression weights, Naive Bayes curves, a student's nearest neighbours, the decision tree itself, and the forest's accuracy as trees are added. Arrow keys move between slides. Link: https://datamining-brown.vercel.app/#/demo |

The app loads the saved models and never retrains them. Answers are used only to make the prediction and are not stored.

### API

| Endpoint | Method | Returns |
| --- | --- | --- |
| `/api/meta` | GET | Allowed answers for every question, model metrics |
| `/api/data` | GET | The cleaned dataset for the Explore page |
| `/api/predict` | POST | Predictions, influencing factors, improvement plan and segment for one profile |

### Change the website

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, API calls go to the Python server on port 8000
npm run build      # rebuilds frontend/dist
```

---

## Deploy on Vercel

The website and the prediction API deploy together as one Vercel project.

1. Sign in at [vercel.com](https://vercel.com) with GitHub and choose **Add New → Project**.
2. Import **Saadia-Asghar/DATAMINING**.
3. Keep the default settings; `vercel.json` already sets the build command, the output folder (`frontend/dist`) and the Python function (`api/index.py`). No environment variables are needed.
4. Choose **Deploy**.

The website is served as static files and every `/api/*` request goes to the Python function, which uses the same FastAPI app as `backend/server.py`. The function is about 400 MB, inside Vercel's 500 MB limit for Python. The first request after a quiet period takes a few seconds while the function starts.

---

## Recommendations

Each recommendation traces back to a result in the notebook and report.

1. **Help lower-income students build experience early:** with experience they reach a 44% offer rate, vs 15% without.
2. **Pair grade support with internships:** CGPA ≥ 3.3 + 2 internships → offer, lift 1.83.
3. **Build alumni referral programmes, especially outside top-10 universities:** referral sources OR 1.6.
4. **Add English communication training for lower-income students:** OR 1.4, and the largest gap between experienced lower- and higher-income students.
5. **Give targeted placement help to social science, natural science and other fields:** adjusted OR 0.25–0.34 vs Business, with no CGPA difference across fields.
6. **Use the classifier only as an early-warning tool** that directs extra support, never to screen students out.
7. **Do not predict time to first job with these features:** no model beat the baseline.
8. **Collect more real responses before acting on any of this.**

---

## Limitations and ethics

- **Simulated data:** about 99% of analysed rows are simulated. Trained on simulated rows, the model scored ROC-AUC 0.51 on the 19 real respondents (10 of 19 correct), so the findings need real data before use.
- **Association, not causation:** every result describes a relationship, not a cause.
- **Privacy:** the survey collects income, parental education, first-generation status and employment outcomes. It collects no names or emails, and results are reported only in aggregate.
- **Fairness:** the model has lower recall for private-university students (0.69 vs 0.85 public) and the below PKR 50,000 income band (0.50), so it should never be used to allocate opportunities.

---

## Tools

Python 3.12 · pandas · NumPy · SciPy · statsmodels · scikit-learn 1.9.1 · SHAP · mlxtend · kmodes · gower · Matplotlib · Jupyter · FastAPI · React · Vite · Tailwind CSS · Recharts · Vercel · Google Forms
