// The reasons behind every choice in the project, shown under each slide of the presentation.
// Each row: [what we did, why, what we did not use and why not].
export const WHY = {
  collect: [
    ['Our own Google Form survey', 'No public dataset has Pakistani students with family background, referrals and job outcomes together.', 'Kaggle placement datasets come from one college, mostly in India, and only have grades.'],
    ['A screening question first', 'Only final-year students and recent graduates can have job outcomes, so others leave after one question.', 'Letting 1st–3rd year students continue would fill the outcome columns with empty answers.'],
    ['Bands for income and salary', 'People answer a range more honestly and more often than an exact figure.', 'Exact income in rupees: many people skip it or guess.'],
    ['An attention-check question', 'Catches people clicking without reading.', 'Without it, careless answers look like real data.'],
    ['Simulated rows, labelled', 'The brief needs 1,000 rows; we had 55 real ones. Every row says Real or Simulated, and we test on the real people separately.', 'Hiding which rows are simulated would be dishonest; stopping at 55 rows fails the brief.'],
  ],
  clean: [
    ['Median to fill missing values, plus a "was missing" flag', 'The median is not pulled by extreme values, and the flag lets the model learn if not answering means something.', 'Dropping rows would lose 96 people without a CGPA; the mean is pulled by outliers.'],
    ['Ordinal codes (0, 1, 2, 3) for ordered answers', 'Income, projects and certification bands have a natural order, and the numbers keep it.', 'One-hot would throw the order away and add many columns.'],
    ['One-hot encoding for unordered answers', 'Field, province and university type have no order.', 'Label codes (1, 2, 3) would wrongly say Engineering is "more" than Business.'],
    ['Scaling numbers', 'KNN and Logistic Regression compare sizes, so CGPA (0–4) and age (20–30) must be on the same scale.', 'Trees do not need scaling, so their pipeline skips it.'],
    ['Outliers reviewed, not deleted (IQR rule)', '7 internships or 18 months to a job are possible answers.', 'Deleting them would remove the strongest and the slowest students and bias the results.'],
    ['All preprocessing fitted inside the training folds', 'Stops information from the test set leaking into training.', 'Fitting the scaler on all data first gives scores that are too optimistic.'],
  ],
  eda: [
    ['Chi-square test (category vs offer)', 'Both are categories; it tests whether the offer rate differs between groups.', 'A t-test needs a numeric variable.'],
    ["Cramér's V", 'An effect size that shows how strong the link is, comparable across factors.', 'A p-value alone gets tiny with 1,183 rows even for small effects.'],
    ['Mann-Whitney U (number vs offer)', 'CGPA and the 1–5 ratings are not normally distributed and ratings are ordinal.', 'The t-test assumes normal, interval data.'],
    ['Rank-biserial r', "The effect size that goes with Mann-Whitney: 0 = no difference, 1 = complete separation.", 'Mean difference does not suit ordinal ratings.'],
    ['Kruskal-Wallis (CGPA across fields)', 'More than two groups and non-normal CGPA.', 'ANOVA assumes normal data with equal variances.'],
    ['Spearman correlation', 'Works for ordinal and skewed variables and finds any steady (monotonic) trend.', 'Pearson only finds straight-line links in normal data.'],
    ['Holm correction', 'We ran 20 tests; at 5% each, about one would look significant by chance.', 'No correction gives false findings; Bonferroni is stricter than needed.'],
    ['Multivariable logistic regression (odds ratios)', 'Looks at every factor at once, so overlapping factors (income and experience) are separated.', 'One-factor tests cannot tell whether income matters by itself or only through experience.'],
  ],
  setup: [
    ['Classification', 'The main target, "got an offer", is yes or no.', 'Regression was used only for months to first job, and it could not beat the median.'],
    ['Stratified 80/20 split', 'Both parts keep the same 44% offer rate, and the test set is touched once at the end.', 'A random split could put too few offers in the test set.'],
    ['5-fold cross-validation for tuning', 'Every training row is used for checking once, so the choice of settings is stable.', 'One validation split is noisy; leave-one-out is slow and unstable.'],
    ['ROC-AUC as the main score', 'It does not depend on one cut-off and is not fooled by the 56% "no offer" majority.', 'Accuracy: a model that always says "no" already gets 56%.'],
    ['Five course models plus a baseline', 'Each has a different idea: weights (LR), probabilities (NB), similarity (KNN), rules (tree), many trees (forest).', 'SVM and neural networks: hard to explain, and a neural network needs far more than 1,183 rows. Gradient boosting was not in the course and gains little on small data.'],
  ],
  lab: [
    ['C for Logistic Regression', 'Controls how strongly weights are pushed toward zero, which prevents overfitting.', 'No regularisation lets the 66 columns overfit.'],
    ['k for KNN, distance weighting', 'Larger k smooths noise; closer neighbours count more.', 'k = 1 just copies the single nearest student.'],
    ['Depth and leaf size for trees', 'Limit how specific the rules can get.', 'A fully grown tree memorises training data (see the training vs test gap).'],
    ['Threshold 0.5 by default', 'A balanced cut-off; lowering it finds more students who need help.', 'A fixed threshold for every use: an early-warning tool needs higher recall.'],
  ],
  compare: [
    ['Logistic Regression as the final model', 'Highest cross-validated ROC-AUC, and it explains itself with odds ratios.', 'Random Forest is almost as good but harder to explain to students or universities.'],
    ['Chosen on cross-validation, not the test set', 'The test score stays an honest estimate.', 'Picking the best test score is like seeing the exam paper first.'],
    ['Testing on the 19 real people separately', 'Shows whether patterns from simulated rows hold for real people.', 'Reporting only the mixed test set would hide this weakness.'],
  ],
  cluster: [
    ['K-Means', 'Our clustering features are numeric and scaled, it is simple, fast and in the course.', 'DBSCAN needs clear dense regions; our low silhouette shows there are none. Hierarchical clustering is slower and gave the same k.'],
    ['Background and experience features only', 'Outcomes are left out, so we can compare offer rates between groups afterwards.', 'Including offers would make the groups find offers by construction.'],
    ['Elbow and silhouette to choose k', 'Silhouette was highest at k = 2; k = 4 is shown because it separates experience from income.', 'Choosing k by eye alone.'],
    ['Checked with K-Prototypes and Gower distance', 'Our data mixes categories and numbers, so we confirmed with methods made for mixed data.', 'Trusting one method only.'],
  ],
  rules: [
    ['Apriori and FP-Growth', 'Each student is a set of traits, like a basket. Running both shows they find the same itemsets; FP-Growth is faster as items grow.', 'Rules on raw numbers: rules need yes/no items.'],
    ['Thresholds for items (CGPA ≥ 3.3, internships ≥ 2, skill ≥ 4)', 'Roughly the top quarter or above the median, so each item means "strong" on that factor.', 'Many small bins would make thousands of tiny rules.'],
    ['Support 5%, confidence 60%, lift above 1.2', 'At least about 60 students per rule; clearly above the 44% base rate; lift 1.2 means at least 20% more likely than average.', 'Lower support gives rules about a handful of people.'],
  ],
  fair: [
    ['Recall per group', 'The harm is missing a student who deserves support, which is what recall measures.', 'Overall accuracy hides differences between groups.'],
    ['Anonymous survey', 'Income and family education are sensitive.', 'Collecting names or student IDs was not needed for the analysis.'],
    ['Model as early warning only', 'Recall is 50% for the lowest income band.', 'Using it to decide who gets opportunities would repeat that bias.'],
  ],
}

// Why each group of inputs is in the model.
export const FEATURE_WHY = [
  ['Studies', 'CGPA, university standing and type, field, degree, pre-university route', 'These are the usual advice ("grades", "a top university"), so we wanted to test them.'],
  ['Experience', 'Internships, projects, certifications, paid work, technical skill, English', 'Things a student can change, so they lead to advice students can act on.'],
  ['Background', 'Household income, parent education, first in family, older sibling, where they lived, province, city size, gender', 'To check fairness and whether students with fewer resources can close the gap.'],
  ['Network', 'Family, friend and alumni referrals, career services', 'In Pakistan many jobs come through connections, so we measured them directly.'],
  ['Time', 'Career stage and months since graduation', 'A final-year student has had less time to get an offer; without this the model would blame them.'],
  ['Left out', 'Laptop and attention check (everyone answered the same), outcome questions (would leak the answer), name or ID (privacy)', ''],
]

export const EXPECT = [
  ['CGPA would matter most', 'CGPA matters a lot (odds ratio 2.0 per standard deviation), but a top-10 university had the largest effect (5.7).', 'Partly'],
  ['Family income decides who succeeds', 'Not by itself: odds ratio 1.04, not significant once experience is included. Income works through experience, English and referrals.', 'No'],
  ['Experience can close the income gap', 'Yes: lower-income students with more experience got offers 45% of the time, about the same as higher-income students with less (42%).', 'Yes'],
  ['Referrals matter in Pakistan', 'Yes: odds ratio 1.7; an alumni referral plus a top-10 university raises the chance 1.82 times.', 'Yes'],
  ['Gender would make a difference', 'No significant difference in offer rates.', 'No'],
  ['Field of study would not matter if grades are equal', 'Social and natural sciences have lower odds (0.26–0.35 vs Business) even though their CGPAs are the same.', 'No'],
  ['We could predict months to the first job', 'No model beat simply guessing the median.', 'No'],
  ['Patterns from simulated rows would hold for real people', 'Not yet: 10 of 19 real people predicted correctly.', 'No'],
]

export const QA = [
  ['Saadia', 'Why did you not use a public dataset?', 'None has Pakistani students with income, referrals and job outcomes together. Public placement datasets are from one college and only have grades.'],
  ['Saadia', 'Is it acceptable to use simulated data?', 'The brief needs 1,000 rows and we had 55 real responses. We said in the proposal that we would augment, every row is labelled, and we tested the model on the real people separately. We present the results as a demonstration of the method.'],
  ['Saadia', 'Why Mann-Whitney and not a t-test?', 'CGPA and the 1–5 ratings are not normal and the ratings are ordinal. Mann-Whitney compares ranks, so it does not need normality.'],
  ['Saadia', 'Why chi-square for university standing?', 'Both standing and "got an offer" are categories. Chi-square tests whether the offer rate is the same in every group. Cramér\'s V then tells how strong the link is.'],
  ['Saadia', 'What does Holm correction do?', 'We ran 20 tests. Holm adjusts the p-values so the chance of even one false finding stays at 5%.'],
  ['Saadia', 'Why fill missing CGPA with the median?', 'CGPA was optional. The median is not affected by extreme values, and the "was missing" flag keeps the information that the person did not answer.'],
  ['Saadia', 'How did you avoid data leakage?', 'Outcome questions are never inputs, and imputation, scaling and encoding are fitted inside each training fold only.'],
  ['Zakarya', 'Why ROC-AUC and not accuracy?', '56% of students had no offer, so a model that always says "no" already gets 56% accuracy. ROC-AUC measures ranking and is 0.5 for guessing.'],
  ['Zakarya', 'Why did Logistic Regression win over Random Forest?', 'The effects in this data mostly add up (better CGPA, more internships), which is what Logistic Regression models. It had the best cross-validated ROC-AUC and explains itself with odds ratios.'],
  ['Zakarya', 'What is overfitting and did you see it?', 'When a model learns the training data too closely. A deep decision tree scores much higher on training data than on test data; we limit depth and leaf size.'],
  ['Zakarya', 'Why stratified split and cross-validation?', 'Stratifying keeps the 44% offer rate in both parts. Cross-validation tunes settings without touching the test set.'],
  ['Zakarya', 'What does the baseline show?', 'A model that always predicts the majority. Beating it proves the model learned something from the answers.'],
  ['Zakarya', 'Why did the model fail on real people?', 'Real respondents report offers more often (63% vs 44%) and include final-year students with modest CGPAs who already had offers. The simulated patterns need more real data.'],
  ['Ali', 'Why K-Means and how did you choose k?', 'Our clustering features are numeric and scaled. We used the elbow curve and silhouette; silhouette was highest at k = 2, and k = 4 is shown because it separates experience from income.'],
  ['Ali', 'The silhouette is low. Is clustering useless?', 'A low silhouette means students form a continuum, not clear types. The groups are still useful summaries, and we say so.'],
  ['Ali', 'Why association rules if the data is not a shopping basket?', 'Each student has a set of traits, like a basket. Rules show which combinations go together with an offer.'],
  ['Ali', 'What are support, confidence and lift?', 'Support: share of students with the combination. Confidence: how often that combination ends in an offer. Lift: confidence divided by the 44% base rate.'],
  ['Ali', 'Why both Apriori and FP-Growth?', 'The brief lists both. They found the same itemsets; FP-Growth is faster when there are more items.'],
  ['Ali', 'Is the model fair?', 'Recall is similar for women and men, but 50% for the lowest income band. So it should only be an early-warning aid, never used to give or deny opportunities.'],
]
