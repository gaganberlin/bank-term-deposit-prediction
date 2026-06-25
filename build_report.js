const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType,
        ImageRun, LevelFormat } = require("docx");

const FIG = "figures/";
const img = (file, w, h) => new Paragraph({ alignment: AlignmentType.CENTER,
  children: [ new ImageRun({ type: "png", data: fs.readFileSync(FIG+file),
    transformation: { width: w, height: h } }) ], spacing: { before: 120, after: 40 } });
const cap = (t) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 },
  children: [ new TextRun({ text: t, italics: true, size: 18, color: "555555" }) ] });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const p  = (runs) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120 },
  children: Array.isArray(runs) ? runs : [new TextRun(runs)] });
const b  = (t) => new TextRun({ text: t, bold: true });
const t  = (txt) => new TextRun(txt);
const bullet = (txt) => new Paragraph({ numbering: { reference: "b", level: 0 },
  alignment: AlignmentType.JUSTIFIED, spacing: { after: 80 },
  children: Array.isArray(txt) ? txt : [new TextRun(txt)] });
const num = (txt) => new Paragraph({ numbering: { reference: "n", level: 0 },
  alignment: AlignmentType.JUSTIFIED, spacing: { after: 80 },
  children: Array.isArray(txt) ? txt : [new TextRun(txt)] });

const bd = { style: BorderStyle.SINGLE, size: 1, color: "BBBBBB" };
const borders = { top: bd, bottom: bd, left: bd, right: bd };
function table(headers, rows, widths) {
  const total = widths.reduce((a,c)=>a+c,0);
  const mkCell = (txt, head, w) => new TableCell({ borders, width:{size:w,type:WidthType.DXA},
    shading: head ? {fill:"2E5E8C",type:ShadingType.CLEAR} : {fill:"FFFFFF",type:ShadingType.CLEAR},
    margins:{top:60,bottom:60,left:100,right:100},
    children:[new Paragraph({alignment:AlignmentType.CENTER,
      children:[new TextRun({text:txt,bold:head,color:head?"FFFFFF":"000000",size:19})]})]});
  const headRow = new TableRow({ tableHeader:true, children: headers.map((hh,i)=>mkCell(hh,true,widths[i])) });
  const bodyRows = rows.map(r => new TableRow({ children: r.map((c,i)=>mkCell(String(c),false,widths[i])) }));
  return new Table({ width:{size:total,type:WidthType.DXA}, columnWidths:widths, rows:[headRow,...bodyRows] });
}

const HEAD = { size: 22, font: "Arial" };

const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id:"Heading1", name:"Heading 1", basedOn:"Normal", next:"Normal", quickFormat:true,
        run:{ size:28, bold:true, font:"Arial", color:"1F3F5F" },
        paragraph:{ spacing:{before:260,after:140}, outlineLevel:0,
          border:{ bottom:{ style:BorderStyle.SINGLE, size:6, color:"2E5E8C", space:2 } } } },
      { id:"Heading2", name:"Heading 2", basedOn:"Normal", next:"Normal", quickFormat:true,
        run:{ size:24, bold:true, font:"Arial", color:"2E5E8C" },
        paragraph:{ spacing:{before:180,after:100}, outlineLevel:1 } },
    ]
  },
  numbering: { config: [
    { reference:"b", levels:[{ level:0, format:LevelFormat.BULLET, text:"\u2022", alignment:AlignmentType.LEFT,
        style:{ paragraph:{ indent:{ left:560, hanging:280 } } } }] },
    { reference:"n", levels:[{ level:0, format:LevelFormat.DECIMAL, text:"%1.", alignment:AlignmentType.LEFT,
        style:{ paragraph:{ indent:{ left:560, hanging:280 } } } }] },
  ]},
  sections: [{
    properties:{ page:{ size:{ width:12240, height:15840 },
      margin:{ top:1440, right:1440, bottom:1440, left:1440 } } },
    children: [
      // ---------- Title ----------
      new Paragraph({ alignment:AlignmentType.CENTER, spacing:{after:60},
        children:[new TextRun({ text:"Predicting Term-Deposit Subscriptions to Make Bank Telemarketing More Efficient", bold:true, size:34, color:"1F3F5F" })] }),
      new Paragraph({ alignment:AlignmentType.CENTER, spacing:{after:40},
        children:[new TextRun({ text:"Individual Data-Mining Project", size:24, color:"555555" })] }),
      new Paragraph({ alignment:AlignmentType.CENTER, spacing:{after:40},
        children:[new TextRun({ text:"Author: [ Your name / student ID ]    \u00B7    Submitted to: Lead Data Scientist", size:20 })] }),
      new Paragraph({ alignment:AlignmentType.CENTER, spacing:{after:200},
        children:[ new TextRun({ text:"GitHub repository: ", size:20 }),
                   new TextRun({ text:"[ insert your repository URL here ]", size:20, italics:true, color:"C0504D" }) ] }),

      // ---------- Executive summary ----------
      h1("Executive Summary"),
      p([t("The bank runs outbound phone campaigns to sell term deposits, yet only "), b("11.3%"),
         t(" of contacted clients subscribe \u2014 so most calls produce no revenue. This project builds a data-mining model that ranks clients by how likely they are to subscribe, using only information known "), b("before"), t(" a call is placed, so the bank can prioritise who to phone.")]),
      p([t("Following a standard knowledge-discovery workflow \u2014 define the question, prepare the data, explore it, model it, then evaluate \u2014 we compared three classifiers and two ways of handling the rare positive class, selecting the best by cross-validated ranking performance. On unseen data, calling only the "), b("top 20% of model-ranked clients reaches roughly two-thirds (66%) of all subscribers"),
         t(", and the highest-scoring decile converts at "), b("4.6\u00D7"), t(" the average rate. Three levers explain most of the signal and translate directly into action: prioritise "), b("warm leads"), t(" (prior campaign successes), default to "), b("mobile (cellular) contact"), t(", and "), b("time campaigns to the economic cycle"), t(". Adopting model-ranked calling could cut wasted calls substantially while preserving most conversions, and the model itself doubles as a diagnostic for which client and timing factors drive uptake.")]),

      // ---------- 1 Objective ----------
      h1("1. Objective and Scope"),
      p([b("Business context. "), t("A Portuguese retail bank sells term deposits through outbound telemarketing. Each call costs staff time, and the large majority of contacts decline, so calling capacity is the binding constraint.")]),
      p([b("Problem. "), t("Predict, before any call, each client\u2019s probability of subscribing, and use that score to prioritise the call list \u2014 raising conversions per call and reducing wasted effort.")]),
      p([b("Scope. "), t("A binary classification task on the UCI Bank Marketing dataset (41,188 historical contacts). In scope: pre-call client, campaign-history and macro-economic attributes. Out of scope: real-time call routing and cross-sell of other products. Success is measured by ranking quality (ROC-AUC and lift), because the deliverable is a prioritised list rather than a single yes/no verdict.")]),
      p([b("Why ranking metrics. "), t("Because subscribers are rare, a model that simply predicted \u2018no\u2019 for everyone would already be about 89% accurate while generating zero value, so raw accuracy is rejected as the headline measure. The bank\u2019s real question is \u2018who should we call first?\u2019, which is fundamentally a ranking problem; ROC-AUC and lift capture how well the model orders clients by propensity, while the operating threshold is treated as a separate, business-driven decision. Because a false positive costs only one wasted call whereas a false negative forfeits a potential deposit, the evaluation deliberately leans toward recall over precision.")]),
      p([b("Why ranking, not accuracy. "), t("The costs here are asymmetric and the classes are skewed. A wasted call is cheap, whereas a missed subscriber is a lost deposit, so the bank cares far more about ordering clients well than about a binary label. A model that simply predicted \u2018no\u2019 for everyone would already be 89% accurate yet commercially worthless. The project therefore optimises and reports metrics that reflect ranking and the rare positive class, and frames the output as a call-priority queue that managers can cut at any budget.")]),

      // ---------- 2 Data & preprocessing ----------
      h1("2. Data and Preprocessing"),
      p([b("Source. "), t("Bank Marketing dataset, UCI Machine Learning Repository (#222), "),
         new TextRun({text:"https://archive.ics.uci.edu/dataset/222/bank+marketing", color:"1155CC"}),
         t(". Created by Moro, Cortez and Rita (2014); licensed CC BY 4.0. It contains 41,188 records, 20 input attributes (client demographics, current/previous campaign data and five national socio-economic indicators) and a binary target "),
         new TextRun({text:"y", italics:true}), t(" (subscribed: yes/no).")]),
      p(b("Preprocessing steps and the reasoning behind them:")),
      bullet([b("Removed 12 exact duplicate rows"), t(" (likely logging artefacts), leaving 41,176 records.")]),
      bullet([b("Dropped the call-duration feature. "), t("Duration is recorded only after a call ends (a 0-second call never converts) and correlates 0.41 with the outcome \u2014 using it would leak the answer and be useless for pre-call targeting. Figure 1 demonstrates the leakage.")]),
      bullet([b("Re-engineered pdays. "), t("The value 999 codes \u2018never previously contacted\u2019; left raw it distorts scaling, so it was converted to a binary "), new TextRun({text:"prev_contacted",italics:true}), t(" flag and the raw column dropped.")]),
      bullet([b("Kept \u2018unknown\u2019 as a category"), t(" rather than imputing \u2014 imputation would invent information, and \u2018unknown\u2019 is itself mildly predictive.")]),
      bullet([b("Encoding and scaling inside a single pipeline. "), t("One-hot encoding for categoricals and standardisation for numerics were wrapped in a scikit-learn ColumnTransformer, fitted only on training folds to avoid leakage.")]),
      bullet([b("Split. "), t("Stratified 80/20 train/test, preserving the 11.3% positive rate (32,940 train / 8,236 test).")]),
      p([t("These choices keep the model both honest and deployable. Every transformation that learns from data \u2014 encoding categories, computing means and standard deviations \u2014 is fitted only on the training portion inside the pipeline, so no information from the test set or from the future leaks backwards into training. The five socio-economic indicators are retained in full rather than pruned because, as the exploratory analysis shows, they carry the strongest numeric signal in the entire dataset.")]),
      img("02_duration_leakage.png", 576, 209),
      cap("Figure 1. The dropped duration feature leaks the outcome: every zero-second call is a non-subscription."),

      // ---------- 3 EDA ----------
      h1("3. Exploratory Data Analysis"),
      p([t("The target is imbalanced (11.3% subscribe), which guides both modelling and evaluation choices below. Three patterns dominate and become the basis for the recommendations.")]),
      p([b("Warm leads convert dramatically better. "), t("Clients whose previous campaign succeeded subscribe at "), b("65%"), t(", and anyone contacted in a prior campaign converts at "), b("64% versus 9%"), t(" for the never-contacted. Crucially, 96% of the base has no prior contact \u2014 a large, under-exploited follow-up pool (Figure 2, \u2018previous outcome\u2019).")]),
      p([b("Channel matters. "), t("Cellular contacts subscribe at "), b("14.7%"), t(" versus "), b("5.2%"), t(" for landline telephone \u2014 nearly a 3\u00D7 gap (Figure 2).")]),
      img("03_conversion_categorical.png", 576, 399),
      cap("Figure 2. Subscription rate by category (dashed line = 11.3% base). Previous-campaign success and cellular contact stand out."),
      p([b("Timing tracks the economy. "), t("The socio-economic indicators are the strongest numeric signals: subscriptions rise when employment and interest rates fall (number of employees r = \u22120.36, euribor-3m r = \u22120.31, employment-variation rate r = \u22120.30; Figure 3). When the economy cools, deposits become relatively more attractive \u2014 so "), b("when"), t(" the bank calls matters as much as "), b("who"), t(" it calls.")]),
      img("05_correlation_heatmap.png", 504, 392),
      cap("Figure 3. Correlations of numeric and socio-economic features with the target; macro indicators are the strongest."),
      p([b("Supporting patterns. "), t("Two further segments reinforce the targeting story. Occupation matters: students (31%) and retired clients (25%) subscribe at two to three times the base rate, whereas blue-collar workers (7%) fall well below it. There is also clear seasonality \u2014 the highest-volume month, May, converts below average, while quieter months such as March, September and October convert far better, suggesting that calling effort and yield are currently misaligned.")]),

      // ---------- 4 Modelling ----------
      h1("4. Modelling Approach and Experiments"),
      p([t("After engineering, 19 features (\u224853 columns once one-hot encoded) feed three models spanning the bias\u2013variance spectrum: "), b("Logistic Regression"), t(" (interpretable linear baseline), "), b("Random Forest"), t(" (bagged trees) and "), b("Gradient Boosting"), t(" (boosted trees). Because the classes are imbalanced, two remedies were compared: class-weighting and SMOTE oversampling. SMOTE was implemented from first principles (k-nearest-neighbour interpolation) and applied "), b("inside each cross-validation fold only"), t(", so no synthetic data leaks into validation. Each model\u00D7strategy combination was scored by 5-fold stratified cross-validated ROC-AUC on the training set (Figure 4, Table 1).")]),
      p([b("Why these methods. "), t("The three learners deliberately span model complexity: logistic regression provides an interpretable, well-behaved linear benchmark; the random forest captures non-linear feature interactions through bagging; and gradient boosting builds trees sequentially to correct residual errors and is typically the strongest performer on tabular data. Five-fold cross-validation, rather than a single hold-out, is used so the comparison is averaged across folds and not an artefact of one lucky partition. Resampling is applied to the training fold only, so each validation fold stays a faithful sample of the real population.")]),
      img("06_cv_comparison.png", 540, 304),
      cap("Figure 4. 5-fold cross-validated ROC-AUC for each model under each imbalance strategy."),
      table(
        ["Model", "Class-weighting (AUC)", "SMOTE (AUC)"],
        [["Logistic Regression","0.791","0.787"],
         ["Random Forest","0.774","0.774"],
         ["Gradient Boosting","0.801","0.792"]],
        [3360, 3000, 3000]),
      cap("Table 1. Cross-validated ROC-AUC. Class-weighting matches or beats SMOTE for every model."),
      p([t("Class-weighting equalled or beat SMOTE for all three models, so SMOTE was discarded \u2014 a clean, evidence-based design decision. Gradient Boosting with class-weighting was the strongest combination (CV AUC 0.801) and was carried forward.")]),

      // ---------- 5 Evaluation ----------
      h1("5. Evaluation"),
      p([t("All three weighted models were refit on the full training set and evaluated once on the untouched test set (Table 2, Figure 5).")]),
      table(
        ["Model","ROC-AUC","PR-AUC","F1 (yes)"],
        [["Logistic Regression","0.800","0.446","0.46"],
         ["Random Forest","0.785","0.425","0.38"],
         ["Gradient Boosting","0.814","0.490","0.49"]],
        [3360,2000,2000,2000]),
      cap("Table 2. Test-set performance. Gradient Boosting leads on every metric."),
      img("07_roc_pr.png", 576, 216),
      cap("Figure 5. ROC and Precision-Recall curves on the test set."),
      p([t("Because the data is imbalanced, accuracy is a poor guide (a do-nothing model scores 89%). Ranking metrics matter more for a call-prioritisation tool, so ROC-AUC and lift lead the assessment. The operating threshold (0.65) was chosen on training out-of-fold predictions to maximise F1 \u2014 never on the test set. At that threshold the model recovers "), b("60% of subscribers at 47% precision (F1 = 0.53)"), t(" on the minority class (Figure 6).")]),
      img("09_confusion.png", 300, 267),
      cap("Figure 6. Test confusion matrix at the 0.65 operating threshold."),
      p([b("Business value. "), t("The cumulative-gains and lift curves (Figure 7) are the headline result: the top decile of model-ranked clients converts at "), b("4.6\u00D7"), t(" the base rate, and contacting the "), b("top 20% captures 66% of all subscribers"), t(". A campaign that dials the first two deciles therefore reaches two-thirds of likely subscribers while skipping 80% of the list.")]),
      img("08_lift_gains.png", 576, 216),
      cap("Figure 7. Cumulative gains (left) and decile lift (right) for the deployed model on test data."),
      p([t("Permutation importance (Figure 8) independently validates the EDA: the macro indicators dominate, followed by cellular contact and the prior-contact flag \u2014 the model rediscovered the same three levers, strengthening confidence in the findings.")]),
      p([b("Reading the results together. "), t("An ROC-AUC of 0.81 means the model ranks a random subscriber above a random non-subscriber roughly four times in five, and the lift curve converts that ordering into operational value. The modest 47% precision is an accepted consequence of the cost asymmetry set out earlier and could be raised by tightening the threshold if calling capacity became scarcer. Reassuringly, the drivers the model relies on are stable, business-meaningful quantities rather than spurious noise, which makes the recommendations easy to defend.")]),
      img("10_importance.png", 540, 405),
      cap("Figure 8. Top permutation importances for the deployed Gradient Boosting model."),

      // ---------- 6 Findings ----------
      h1("6. Findings and Recommendations"),
      p(b("Three evidence-based actions for the next campaign:")),
      num([b("Re-target warm leads first. "), t("Prior-success clients convert at 65% and previously contacted clients at 64%, against just 9% for the never-contacted. Build each call list from previous successes and recent contacts before approaching cold prospects \u2014 the cheapest available uplift.")]),
      num([b("Default to mobile (cellular) contact. "), t("Cellular contact nearly triples landline conversion (14.7% versus 5.2%). Shift the channel mix toward mobile numbers wherever consent allows, and treat landline-only records as a lower priority.")]),
      num([b("Time campaigns to the rate cycle. "), t("Subscriptions rise as employment and interest rates fall. Scale outbound effort up during cooling-rate periods and trim it when rates climb, and feed the live macro indicators into the model so that timing becomes data-driven rather than fixed by the calendar.")]),
      p([b("Deployment. "), t("Score the eligible base nightly and have agents work the top two deciles. This converts the model into a simple, auditable call-priority list and is expected to roughly triple calls-to-conversion efficiency versus untargeted dialling.")]),

      // ---------- 7 Limitations ----------
      h1("7. Limitations and Future Work"),
      bullet([b("Temporal validity. "), t("The data is date-ordered (2008\u20132010); a random split may be mildly optimistic. A time-based split is the more realistic next test.")]),
      bullet([b("Macro confounding. "), t("The socio-economic signal partly reflects the 2008\u201310 financial crisis and may not transfer unchanged to other periods; it should be monitored, not assumed permanent.")]),
      bullet([b("Modest precision. "), t("At the chosen threshold ~53% of flagged clients still decline. Because a wasted call is cheap relative to a won deposit, this trade-off is acceptable, but a cost-sensitive threshold would formalise it.")]),
      bullet([b("Single dataset and market. "), t("All findings come from one Portuguese bank during 2008\u201310; validating on a second institution or a more recent period would test how far they generalise.")]),
      bullet([b("Extensions. "), t("Probability calibration, time-aware cross-validation, hyper-parameter tuning, and SHAP-based per-client explanations would further strengthen a production system.")]),

      // ---------- References ----------
      h1("References"),
      p([t("Moro, S., Rita, P., & Cortez, P. (2014). "), new TextRun({text:"Bank Marketing",italics:true}), t(" [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5K306 (CC BY 4.0).")]),
      p([t("Moro, S., Cortez, P., & Rita, P. (2014). A data-driven approach to predict the success of bank telemarketing. "), new TextRun({text:"Decision Support Systems",italics:true}), t(", 62, 22\u201331.")]),
      p([t("Pedregosa et al. (2011). Scikit-learn: Machine Learning in Python. "), new TextRun({text:"JMLR",italics:true}), t(", 12, 2825\u20132830.")]),

      // ---------- Declaration ----------
      h1("Declaration of Authorship"),
      p([t("This report and the accompanying repository are my own work. I have read and accept the Declaration of Authorship in the Canvas submission folder. [Confirm and add your name before submission.]")]),
    ]
  }]
});

Packer.toBuffer(doc).then(buf => { fs.writeFileSync("report/Bank_Marketing_Report.docx", buf); console.log("written"); });
