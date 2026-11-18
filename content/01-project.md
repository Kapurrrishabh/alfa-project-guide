# What the project is

Reading time: 5 minutes

## 1.1 BACKGROUND

Many investor apps now add "AI predictions", yet accuracy tuned on the data it is reported on often fails out of sample.

This project continues our minor project, Fin-Intel, which combined a GRU price model, FinBERT sentiment and fundamentals into Buy/Hold/Sell calls and reported about 75% accuracy. When we measured the same kind of task again with a strict split by date and the majority class as the baseline, the edge disappeared: five-day direction scored 35.7% against 36.0%. That changed the goal. The major project asks two questions:

1. **Research:** can an advisory agent get better from conversations, outcomes and feedback while the model underneath it is not retrained? To answer this we built **ALFA** (Adaptive Learning Framework for Agents) from scratch on our own NumPy deep-learning library, small enough that every part can be measured.
2. **Product:** can tested models be offered to ordinary investors honestly? For this we built **StockIntel**, a web application for NSE stocks that shows a verdict with reasons on both sides, ALFA's forecast ranges, a momentum signal system, portfolios, mutual funds and a chat assistant. Every figure it shows comes from a measured test record.

One rule joins the two halves: a model is used only for what it beats a simple baseline at, on the same rows, by more than its own measurement noise.

Our first measurements set the direction of the work:

- **Direction is not learnable:** 35.7% (transformer) and 33.5% (GRU) against a 36.0% majority class on 28,676 held-out windows.
- **Volatility is learnable:** the GRU reached 49.8% against 47.8% for the persistence rule.
- **Only momentum survives on NSE:** the real Nifty200 Momentum 30 ETF beat the Nifty 500 price index by about 2 points a year over about four years; patterns, timing rules and direction forecasts did not.

**Type of project.** Development-cum-Research Project. The research half builds and measures every model; the development half delivers a secure, tested, deployable web application around them.

## 1.2 PROBLEM DEFINITION AND OBJECTIVES

1. **Accuracy that does not survive an honest test.** Studies often shuffle time-ordered data or compare against weak baselines; daily returns are close to unpredictable, so high accuracy usually signals leakage.
2. **Fluent answers that invent numbers.** Language models state figures their sources do not contain, and an invented figure looks exactly like a real one.
3. **Agents that cannot say "I don't know".** An advisory agent should refuse when its evidence is weak and say why.
4. **Learning by retraining everything.** Fine-tuning from feedback is costly and forgets earlier skills.
5. **No track record.** Users cannot judge a signal without knowing how it performed before.

**Problem statement:** build a finance agent that answers only from evidence and learns from feedback without retraining its model, inside a secure, tested application that shows the evidence and the record behind every figure.

Five measurable objectives guided the work ([Table 1.1](#tab-objectives_plan)).


<p class="caption" id="tab-objectives_plan"><strong>Table 1.1.</strong> Objectives and the targets set before the final evaluation</p>


| # | Objective | Measurable target | Basis |
|---|---|---|---|
| 1 | Every ALFA model built from scratch | Import guard green; all gradient checks pass | Every part can then be measured |
| 2 | Answers only from evidence, in plain English | Served hallucinations (HHEM-2.1-Open) ≤ 5%; median FK grade ≤ 8 | Leading models sit near 1–3% on the public leaderboard; plain-language guidance |
| 3 | Learning from feedback with the model frozen | Beats a no-feedback control | Project margin rule |
| 4 | Honest forecasts and search | 10-day 80% ranges hold 80% (within the 95% interval); BEIR FiQA nDCG@10 ≥ 0.403 | Definition of a calibrated range; published score for bge-small |
| 5 | A secure, accessible, tested application | Every private route refuses anonymous calls; no serious axe issue | Each user sees only their own data; WCAG 2.2 |


Any model is promoted only if it beats the served one by more than one standard error on identical rows.

## 1.5 SCOPE AND LIMITATIONS

**Scope.** The chat and the ALFA agent cover price, risk and company-facts questions on the 101 study stocks and on any NSE main-board share, fetched on demand. StockIntel is decision support, not investment advice: it shows no price-direction call. All ALFA models were trained on one laptop CPU, with one seed and one market regime, in English only; Section 6.3 lists the limits in full.

