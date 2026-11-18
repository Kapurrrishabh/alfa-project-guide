# What was measured

Reading time: 27 minutes


This chapter reports the measured results behind the deployed system. Unless stated otherwise, every number is on held-out data that chose nothing, and every comparison is on identical rows. Section 5.2 sets each result against the objectives of Chapter 1.

## 5.1 RESULT ANALYSIS

### 5.1.1 Pretraining Encoder

The encoder was pretrained twice ([Table 5.1](#tab-pretrain)); the first run was interrupted twice before it completed, and the second, after a tokenizer change, is served.


<p class="caption" id="tab-pretrain"><strong>Table 5.1.</strong> Iterations of the masked-language-model pretraining</p>


| Run | What changed | Steps / time | Result | Decision |
|---|---|---|---|---|
| Smoke test | Mini corpus, 4,000-piece vocabulary | 208 steps, 0.06 h | Validation loss 6.4858 (perplexity 655.8); resume test reproduced it exactly | Training loop and checkpoints work |
| Run 1, first process | Real corpus, original autograd | 1,600 of 49,232; 15.5 h elapsed | Only 39 min of CPU: the laptop slept, and an autograd leak pushed memory to 10 GB and into swap | Killed; leak fixed; caffeinate added |
| Run 1, final process | Leak fix, float32 fix, resumed from step 1,000 | 49,232 steps, 11.09 h | Validation loss 3.0248, **perplexity 20.6** (uniform: 8.99 nats, perplexity 8,000) | Kept; exported as `pretrained.npz` |
| Run 2 | Re-learned tokenizer with a finance normaliser; Fed archive added (+0.8M tokens) | 49,924 steps, 6.85 h | Validation loss 3.0294, **perplexity 20.7** | Served; the extra data neither helped nor hurt |


Both runs follow the same curve: a slow start until step 8,000, a steep fall to step 14,000 and a long tail into the cosine floor; the last 7,000 steps bought only 0.03 nats. Masked-token accuracy on the held-out set was 46.2% (top-1) and 64.4% (top-5) against 0.013% for a random guess, but only 29.8% on number pieces. The encoder learned finance language ("the securities and exchange \_\_\_ of india" → *board*), not arithmetic, which is one reason the final design never lets a model produce a figure it was not given.

### 5.1.3 Advisory Generator: Copyable Evidence and the Paraphrase Iterations

To make faithfulness learnable, we built the advisory set so that each figure an answer states is written character for character in its evidence. An evidence ablation showed a model that reads its evidence: blanking cost **+1.042** nats and swapping in another row's evidence cost **+1.946**. Swapping costing more than blanking is the signature of reading: a model that only recites a learned template does fine with no evidence, but badly when it is handed someone else's numbers. It abstained on 100% of unanswerable questions with 0% false refusals. [Table 5.3](#tab-arms) gives the run that was served until generator v2 replaced it (unseen wording means questions phrased in ways training never saw).


<p class="caption" id="tab-arms"><strong>Table 5.3.</strong> The advisory generator served before generator v2</p>


| Arm | What changed | Best unseen loss | Unseen exact match | Unsupported figures (unseen) | Decision |
|---|---|---|---|---|---|
| A2 final (served) | Chat register + frozen encoder, last checkpoint | 0.2496 at end | 36.0% | **0.5%** | **Promoted** |


Two findings came out of the training runs.

**1. Sentence shape, not vocabulary, was the blocker.** A probe with no training compute measured whether the encoder places a phrasing next to a trained phrasing of the same intent. The pretrained encoder placed an unseen *word* correctly 100% of the time but an unseen *frame* only 68% of the time, and task fine-tuning halved that to 32%: catastrophic forgetting, measured. Rewording the data from 46 to 190 phrasings cut the unseen floor by 60% (0.70 → 0.2821), and freezing the encoder cut it again to 0.1717.

**2. The checkpoint with the better loss is the worse model.** In both chat-register arms (A1 with a trainable encoder, A2 with it frozen), the checkpoint that held-out loss picked (step 6,000) lost to the final one on every generated measure: exact match 32.5% vs 39.0% (A1) and 30.5% vs 36.0% (A2); unsupported figures 17.2% vs 4.1% and 14.8% vs 2.4% of answers. The evidence-swap penalty grew from +1.69 to +2.60 between them: the late model commits harder to its evidence, and cross-entropy punishes that commitment on unfamiliar wordings. Since then every promotion in the project rests on generated answers, never on loss.

### 5.1.4 Generator v2 and the Final Answer Path

Version 2 widens the served generator beyond the 101 tickers it had copied. It keeps the architecture (7,472,192 parameters, 4,312,640 trained, one 128-token passage) and was trained for one epoch of 37,273 steps at batch 8, about 1.8 hours, on 298,186 rows: the 225,309 advisory rows, 60,529 price rows on 440 added NSE shares, and the 2,058 Q&A passage answers of Section 4.2.2, repeated six times each. The trainer's best checkpoint (step 6,000) was picked on price-question loss alone and was not used. Of four later checkpoints, scored on the old model's promotion rows after its record was reproduced there exactly, step 36,000 was chosen ([Table 5.4](#tab-v2)): the final one refused only 15 of the 31 questions that should be refused, and step 30,000 stated more unsupported figures on the added shares. The table scores both models offline on 200 questions for each row (facts: 461 held-out rows); the size of each change is in standard errors (SE) of the difference.


<p class="caption" id="tab-v2"><strong>Table 5.4.</strong> Generator v2 (step 36,000) against the old served generator, offline</p>


| Check | Old model | v2 | Change (size) |
|---|---|---|---|
| Added shares, casual wording: exact match | 44.0% | 89.5% | +45.5 pts (11.0 SE) |
| Added shares, unseen wording: exact match | 20.0% | 34.0% | +14.0 pts (3.2 SE) |
| Added shares, unseen wording: names the wrong company | 63.5% | 9.0% | −54.5 pts (13.8 SE) |
| Facts questions: figures not in the evidence | 82.7% | 8.6% | −74.1 pts |
| 101 stocks, unseen wording: exact match | 36.0% | 40.0% | +4.0 pts (0.8 SE) |
| 101 stocks, unseen wording: figures not in the evidence | 0.5% | 0.5% | none |
| 101 stocks, unseen wording: should-refuse questions refused | 87.1% | 96.8% | +9.7 pts |


Above about 2 SE a change is unlikely to be noise. On the 101 stocks v2 only matches the old model, within selection noise too, since the checkpoint was chosen on these rows (paired McNemar p = 0.29). Through the real answer path, v2 answered 91.1% of 1,652 questions on 59 shares outside the 101 at 94.6% precision (old model: 47.3% at 92.5%), and no wrong-company answer reached a user from either. These shares are a weaker test than they look, though, because v2 trained on earlier dates of 48 of them. On 11 shares with no training rows at all, v2 answered 68.8% of questions against 51.0%, at 94.8% against 91.7% precision, but the share guard had to stop the 28.6% of its answers that named another company there. That is the usual case: 2,148 of the 2,635 NSE shares are in neither training set.

**Root causes and design.** Three read-only analyses came before any fix. Facts prose proved beyond a 7.5M-parameter model whose facts rows were 4% of training (Section 6.3); the wrong trend words (47 answers on the 59 shares) and the missed facts route (2 of 20 live questions) trace to the training rule and router data in [Table 4.1](03-implementation.html#tab-issues). So facts answers are built in code from all of the share's facts, correct and explained by construction, and the generator keeps the price answers, where it is measured to be reliable, behind a trend guard that refuses 93 wrong answers on the 101 stocks and lifts precision there from 95.3% to 98.1%.

[Table 5.5](#tab-final) sets the final build against round 7, the last measurement before our code's price sentence was added, on the same questions through the real answer path. "Answered / right" is the share of questions answered and the share of those answers that were right.


<p class="caption" id="tab-final"><strong>Table 5.5.</strong> The served answer path before the code fallback and in the final build</p>


| Check | Round 7 | Final |
|---|---|---|
| 101 held stocks, 2,352 price questions: answered / right | 94.6% / 99.7% | 100% / 99.6% |
| 59 shares outside the 101, 1,416 price questions: answered / right | 85.7% / 99.4% | 100% / 99.5% |
| 30 untrained shares, 540 price questions: answered / right | 50.6% / 97.4% | 99.6% / 99.6% |
| Answers naming the wrong share that reach a user | 0 | 0 |
| Our code's price sentence: spoken / right | — | 594 / 594 |
| Facts replies falsely saying a figure is not held | 63 of 373 | 0 of 374 |
| P/E questions answered | 3 of 61 | 60 of 61 |
| 20 live facts questions: get a reply / answer / false | 20 / 4 / 3 | 18 / 8 (2 partly) / 0 |
| Routed right and past the cut: held-out half never tuned on | 52 of 125 | 70 of 125 |
| Routed right and past the cut: facts test questions | 47 of 120 | 61 of 120 |
| Routed right and past the cut: stock Q&A test questions | 142 of 512 | 226 of 512 |
| Routed right and past the cut: test fifth of our templates | 41 of 113 | 42 of 113 |
| Routed right and past the cut: the 373 original questions | 348 | 349 |
| Out-of-domain questions answered | 0 of 12 | 0 of 12 |


The final build serves generator v2 (step 36,000) at an answer cut of 0.799. When a guard refuses ALFA's price answer, our code's sentence speaks instead: all 594 of its answers were right (95% upper bound on the error rate 0.5%), standing in for the other-share guard 342 times, the trend guard 147, the figure guard 103 and low confidence 2, and ALFA still wrote 2,228 of the 2,352 held answers. Routing was tuned on an independent writer's questions and checked on a half never tuned on (paired gain +18 ± 3.9). These were measured through the real answer path on the final fix round; the later fixes were checked in the browser (Section 4.3.4). [Figure 5.1](#fig-v2_final) draws both comparisons.


<figure id="fig-v2_final"><img src="figures/charts/v2_final.png" alt="Generator v2 against the old model (left); the final answer path against round 7 (right)" loading="lazy"><figcaption><strong>Figure 5.1.</strong> Generator v2 against the old model (left); the final answer path against round 7 (right)</figcaption></figure>


### 5.1.6 Self-Learning Loop (Model Frozen)

**Judges and Calibration.** The oracle and the blind agent judge agreed on 156 of 198 answers (78.8%). Every one of the 42 disagreements went the same way: the agent judged the answer right where the oracle only saw a mismatch with the gold text. Exact match therefore understates the model by about 21 points. The agent's wrong verdicts were dominated by intent misrouting (a buy template answering an overbought question, 14; performance answering an outlook question, 13), which the figure guard cannot see, and which motivated the router.

The AUC of 0.740 is the ceiling for any threshold or reranker built on this confidence, because a monotone calibration does not change the order.

**The Abstention Cut and the Learning Curve.** Held out, under oracle labels, asking for 50% bought 51.5% correct at 43.8% coverage; asking for 60% bought 58.5% at 32.7%; asking for 70% bought 64.3% at 24.2%, against 31.0% for answering everything. [Figure 5.3](#fig-learning_curve) is the research question measured: the miss between promised and delivered precision, as the number of judged feedback rows grows with no weight changed, and [Table 5.7](#tab-miss) gives the values. Each point averages 50 random draws; confidence intervals were not computed.


<figure id="fig-learning_curve"><img src="figures/charts/learning_curve.png" alt="Learning curve: the gap between promised and delivered precision as feedback grows" loading="lazy"><figcaption><strong>Figure 5.3.</strong> Learning curve: the gap between promised and delivered precision as feedback grows</figcaption></figure>



<p class="caption" id="tab-miss"><strong>Table 5.7.</strong> Miss against the promise (percentage points; lower is better)</p>


| Feedback | Oracle, 60% promise | Agent, 80% promise |
|---|---|---|
| 10 judged rows | 12.9 | 13.3 |
| 60 judged rows | **8.5** | 9.0 |
| 118 judged rows (the whole log) | 9.6 | **6.3** |
| Hand-picked cut 0.9980, no feedback | 16.7 | 10.4 |
| No abstention | 29.2 | 27.2 |
| Ceiling: cut fitted on the scored rows | 1.1 | 3.5 |


Past ten rows of feedback, the learned cut beats both controls at every log size. At the harder 80% promise the curve was still falling at 118 rows, the end of the log. With oracle labels and an 80% promise (not plotted) the miss never goes below 15.0 points, yet even a cut fitted on the scored rows misses by 11.7. No confidence band of this model is right 80% of the time, so only 3.3 of those points could ever have been learned.

A session over a live WebSocket, with the router and the combined checkpoint, kept the hand-picked cut until the tenth judged turn (turn 12), then loosened it from 0.998 to 0.971. Over all 17 judged turns it answered 14 and was right on 13.

**Routing with Frozen Weights.** [Table 5.8](#tab-router) lists the router iterations.


<p class="caption" id="tab-router"><strong>Table 5.8.</strong> Router iterations</p>


| Iteration | What changed | Result |
|---|---|---|
| Harder set | Short questions added (373 questions) | ALFA encoder 93.0% |
| bge-small router | Pretrained contrastive encoder over the same phrasings | **96.8%**; at a 99% precision gate it answers 93.3% (ALFA encoder: 80.3% at the same gate); 12/12 off-topic refused |


### 5.1.8 Price Models

#### Price Head


<p class="caption" id="tab-pricehead"><strong>Table 5.10.</strong> Iterations of the price head (101 tickers; split by date at the start of 2021)</p>


| Iteration | What changed | Result | Decision |
|---|---|---|---|
| Direction, both towers | 5-day up / flat / down, 6,000 steps | Transformer 35.7%, GRU 33.5% vs majority 36.0%; loss flat at ln 3 | **Direction is dead**; never offered |
| Predictability check | No model: correlations on 60 tickers | Trailing → next volatility r = +0.470; trailing → next return r = −0.050 | Retarget to volatility |
| Volatility, first scoring | Volatility tertile + log-scale channel | GRU 46.9%, transformer 45.7% vs persistence 47.0% | Read as a tie (wrong: different rows) |
| v1, all windows | Head and persistence both scored on all 28,676 windows; margin rule | **GRU 49.1%** vs persistence 47.8%, majority 39.6%: 4.6 SE | Served |
| v2 | 8,000 steps; Platt calibration; first full transformer score; ensemble | **GRU 49.8%** (+2.0 over persistence, 6.7 SE); transformer 46.3%; ensemble 48.9%; ECE 0.027 → 0.022 | **Served**, calibrated |


The early "tie" in [Table 5.10](#tab-pricehead) was an artefact. The head had been scored on the first 1,920 held-out windows, and because windows are stored ticker by ticker those came from just 7 tickers; the persistence rule had been scored on every seventh window across all 101. On the same rows the GRU wins clearly. The served advisor is chosen by the artifact's own recorded accuracy, baseline and window count through the margin rule, so no caller can flip it.

#### Path GRU (10-Day Ranges in StockIntel)


<p class="caption" id="tab-pathgru"><strong>Table 5.11.</strong> Iterations of the path GRU (train ≤ 2021, choose on 2022–23, test from 2024)</p>


| Iteration | What changed | Result | Decision |
|---|---|---|---|
| v1, 2,000 steps | Point forecast, 20-day | Validation skill −0.5935: overfit, 59% worse than "no change" | Early stopping added |
| v1, early stopped | Best checkpoint at step 150 | 5-day MAE 3.21% vs 3.23% for no change; direction 55.1% vs 51.7% (date-grouped edge −1.1 to +8.8 pts) | Superseded |
| v2 | Gaussian likelihood, 10-day; inputs r, \|r\|, range, market | Test NLL 0.8337 vs EWMA 0.8711 (gain 0.019–0.058 per day); 10-day range held 83.7% (too wide) | Calibrate |
| Calibration 1 | Validation-fitted multiplier | 75.1% (72.0–78.3%): too narrow | Rejected |
| Calibration 2 | Rolling 12-month multiplier | 79.1% (76.0–82.1%) | Audit found it reused training-era data |
| Calibration 3 | Leakage-free: test outcomes from the trailing year only | **80.3% (76.5–83.7%)** over 3,760 forecasts on 20 dates | **Served** |


Across these iterations ([Table 5.11](#tab-pathgru)) the path GRU's direction (49.5% vs 50.6%) and 10-day error (4.71% vs 4.68% for no change) are within noise, so its line is shown as a range, never as a call.

### 5.1.9 Return Generator

The return generator was trained for 6,000 steps (about 27 minutes) on 691,200 windows before 2021, selected on 2021–22 and tested once on 2023–26 ([Table 5.12](#tab-returns)).


<p class="caption" id="tab-returns"><strong>Table 5.12.</strong> Return generator against GARCH(1,1)-t on the test period (80,576 returns)</p>


| Measure | ALFA model | GARCH(1,1)-t | Real data |
|---|---|---|---|
| Negative log score per return | −2.8031 | −2.7709 | — |
| Difference (model − GARCH) | **−0.0323 ± 0.0032 nats (10 SE)** | | |
| 5-day CRPS, difference | −0.0007 ± 0.0006 (tie) | | |
| 20-day CRPS, difference | −0.0018 ± 0.0013 (tie) | | |
| Hill tail index | 2.98 | 2.35 | 3.08 |
| Earth mover's distance, 1-day returns | 0.032 | 0.414 | 0 |
| Earth mover's distance, 5-day returns | 0.145 | 1.049 | 0 |
| Leverage effect, lags 1–5 | −0.025 | −0.002 | −0.017 |
| Autocorrelation of \|r\|, lags 1–5 | 0.076 | 0.092 | 0.047 |
| Direction hit rate | 51.0% | — | 51.2% (always the commoner side) |


On the one-step log score the generator is ahead by 10 standard errors, and it draws paths whose tails, return distributions and leverage effect are far closer to the real data than GARCH's ([Table 5.12](#tab-returns)). It ties on multi-day CRPS, its volatility clustering is too strong, and it has no direction edge. Letting the temperature learn from each realised return, with every weight fixed, added another **0.0078 ± 0.0017 nats** per return (4.6 SE across 93,437 returns), even though the frozen model was already well calibrated: 89.9% of outcomes fell inside its central 90% interval. In StockIntel the generator draws the gold 10-day fan: on 33 test dates for twelve large caps its 80% range held **77.0%** (72.2–81.8%) of outcomes, against 78.5% for the EWMA band, while being 7% narrower (mean log width 0.104 vs 0.112).

### 5.1.10 Retrieval

Over 400 queries on a 44,811-chunk index, recall@5 was 15.5% for BM25, 12.0% for the hybrid and 1.5% for ALFA's own vectors (random: 0.0%); unrelated chunks sat at cosine 0.925 because the encoder had no contrastive objective. Dense bge-small search then put the endorsed answer first 22.6% of the time against 12.3% for BM25, and on BEIR FiQA-2018 our search scored nDCG@10 0.404 against the published 0.403.

### 5.1.11 MVP Benchmark Loop

Over five days the served system was improved in a loop against outside benchmarks, one target at a time. [Figure 5.4](#fig-mvp_loop) shows every iteration of the four main targets (FiQA retrieval, path GRU coverage, HHEM hallucination rate and reading grade); [Table 5.13](#tab-nli) scores the served faithfulness gate, and [Table 5.14](#tab-e2e) gives the end-to-end evaluation.


<figure id="fig-mvp_loop"><img src="figures/charts/mvp_loop.png" alt="The benchmark loop: every iteration of its four main targets" loading="lazy"><figcaption><strong>Figure 5.4.</strong> The benchmark loop: every iteration of its four main targets</figcaption></figure>



<p class="caption" id="tab-nli"><strong>Table 5.13.</strong> The NLI faithfulness gate on 298 labelled replies (entailment threshold 0.5)</p>


| Configuration | Judged right | Bad replies served (of 132) | Good replies refused (of 166) | Probe set: bad served |
|---|---|---|---|---|
| **Sentence NLI with figure binders (merged)** | **249** | **13** | 36 | **0 of 7** |


The gate costs 0.10 s per reply at the median (0.76 s at the 90th percentile) and about 566 MB of memory. On fresh probes the merged gate refused 8 of 9 bad replies and served all 3 good ones. Our target was to serve at most 5% of the 113 bad replies in the combined probe sets; the merged gate served 13 (11.5%), so the target was not met.


<p class="caption" id="tab-e2e"><strong>Table 5.14.</strong> End-to-end evaluation on 78 realistic user questions (71 scored, 7 listed as gaps)</p>


| Measure | First evaluation | Final evaluation |
|---|---|---|
| Agent gives the right kind of turn | 63/71 (88.7%) | 64/71 (90.1%) |
| App sends the question to the right handler | 66/71 (93.0%) | 66/71 (93.0%) |
| Agent answered (spoke) | 52/66 | 55/66 |
| Hallucination, HHEM < 0.5 | 3/22 (13.6%) | **0/11** |
| Median reading grade | 10.5 (9.7 after the measurement fix) | **7.1** |
| Answers above grade 9 | 84/136 | **21/140** |


The three first-round hallucinations were all yes/no questions ("are bond yields falling?"), where the writer gave its own verdict; bare verdicts are now refused. Zero of 11 still allows a true rate of up to 28.5% (the exact two-sided 95% upper bound), so this result is promising rather than settled.

### 5.1.12 StockIntel Signals and Models

#### What Did Not Work on NSE Data

- **Patterns:** 11,197 candle events and 3,278 chart-pattern completions across 43 patterns; **0 of 43** had an edge after a Bonferroni correction (|z| ≥ 3.25). The best were a bullish harami (z = 2.14) and a rising-wedge up-break (z = −2.38). Patterns are drawn as context only.
- **Direction forecasts:** logistic regression and gradient boosting on 12 stocks and about 11,000 out-of-sample predictions scored about 50% (AUC ≈ 0.50, Brier skill −0.016 to −0.218). Their weight in the fusion step is zero.
- **Timing rules (2022–26):** Sharpe ratio for buy-and-hold 0.63, SMA 50/200 0.37, RSI mean reversion 0.21, the replayed technical engine 0.23.
- **News sentiment as a forecast:** headline polarity agreed with the next day's return 49.6% ± 2.3% of the time against a 52.6% base rate (456 pairs). On the publication day itself the difference was +0.90% at 2.6 SE, so the lexicon reads headlines correctly; it does not forecast.
- **Promoter buying:** +1.65% excess return over 20 days, but random dates on the same stocks gave +0.56%, and only +0.7% remained in liquid stocks, so it is a weak flag only.

**Momentum: The Signal That Survived.** On today's Nifty 500 (survivorship-biased) semi-annual momentum returned 25.1% a year against 10.7% for the index and 15.1% for equal weight, with a −35% maximum drawdown; a 10% stop cut it to 14.7%.

Using today's index members as history inflates absolute returns by about 8 points a year, so the decisive check is the Aditya Birla Sun Life Nifty 200 Momentum 30 ETF (NSE: MOMENTUM; prices from Yahoo Finance): from a clean start a week after its listing to the end of our test period (about four years) it returned 12.24% a year against 10.30% for the Nifty 500 price index, **+1.9 points a year**; the app's record, extended by 11 more days, reads +2.1. A first reading of +2.5 points had been flattered by a bad listing-day price, and the index excludes dividends that the ETF keeps, so the true edge is somewhat smaller. The edge was uneven by year ([Figure 5.5](#fig-momentum)). An internal audit also found that the 10% stop pushed on every momentum buy wiped out most of the backtested edge (14.65% vs 25.13% CAGR); this is recorded as an open product decision.


<figure id="fig-momentum"><img src="figures/charts/momentum.png" alt="Live check of the momentum method: the real ETF against the Nifty 500 price index" loading="lazy"><figcaption><strong>Figure 5.5.</strong> Live check of the momentum method: the real ETF against the Nifty 500 price index</figcaption></figure>


**Open-Source Forecasters Fine-Tuned on NSE.** We fine-tuned two open models on the NSE panel with the same date splits as the path GRU: Chronos-2-small, 28M parameters, and the Kronos-small candlestick model.


<figure id="fig-open_models"><img src="figures/charts/open_models.png" alt="Open-source forecasters and our models against simple baselines on NSE" loading="lazy"><figcaption><strong>Figure 5.6.</strong> Open-source forecasters and our models against simple baselines on NSE</figcaption></figure>


Fine-tuning made both models better calibrated and Kronos far less wrong ([Figure 5.6](#fig-open_models)), but neither beat the base rate on direction or the EWMA band on range error. They are served as labelled, optional layers with their own records.

**Choosing the Analyst-Note Writer.** Phi-4-mini passed 22/24, but 7 of those had moved one model's caveat onto another, which the checker missed. Moving the caveat beside its model and adding a check fixed it: Phi-4-mini then passed 22/24, all 22 correct by hand (18.5 s per note on CPU, 5.6 s on GPU). A number check alone misses misattribution, so the language model is kept as a paraphraser and our code stays the judge.

## 5.2 COMPARISON

[Table 5.15](#tab-objectives) sets the five objectives of [Table 1.1](01-project.html#tab-objectives_plan) against their final measured results; the last two rows are additional checks.


<p class="caption" id="tab-objectives"><strong>Table 5.15.</strong> Objectives from Chapter 1 and the final measured result</p>


| Objective | Target | Final result | Met? |
|---|---|---|---|
| 1. Build every ALFA model from scratch, gradients verified | Import guard green; all gradient checks pass | 326 import-guard tests and 48 gradient tests pass; no deep-learning library in any ALFA model | Yes |
| 2. Faithful answers (HHEM-2.1-Open) | ≤ 5% hallucinated | 0 of 11 worded answers (first evaluation: 3 of 22) | Yes, small sample |
| 2. Plain English | Median FK grade ≤ 8 | 7.1 (first evaluation: 10.5; 9.7 after a measurement fix) | Yes |
| 3. Improve from feedback with the model frozen | Beat a no-feedback control | Miss 8.5 points with 60 labels vs 16.7 for the hand-picked cut and 29.2 for no abstention | Yes |
| 4. Honest 10-day ranges | 80% inside the 95% interval | Path GRU 80.3% (76.5–83.7%); ALFA fan 77.0% (72.2–81.8%) | Yes |
| 4. Retrieval benchmark | nDCG@10 ≥ 0.403 on BEIR FiQA | 0.404 | Yes |
| 5. Secure, accessible, tested application | Every private route refuses anonymous calls; no serious axe issue | Anonymous walk over all routes passes; axe clean on all pages; 2,482 tests pass | Yes |
| Additional: routing to the right kind of answer | ≥ 90% | Agent 64/71 (90.1%); app handler 66/71 (93.0%) | Yes, narrowly |
| Additional: directional price skill | (not a target, a hypothesis) | 35.7% vs 36.0% majority class: none | Hypothesis rejected |


## 5.3 ECONOMIC ANALYSIS

[Table 5.16](#tab-bom) lists what the project needed and what it cost. The VM figures are estimates from Azure's price list, not a bill.


<p class="caption" id="tab-bom"><strong>Table 5.16.</strong> Bill of materials and running costs</p>


| Item | Cost | Note |
|---|---|---|
| Training hardware | No purchase | One Apple M4 Pro laptop the team already owned; ALFA's models were trained on its CPU |
| Cloud VM (Azure for Students) | About $0.17 an hour while on, plus about $8–9 a month for disk and IP | At about 2 hours a day, the $100 student credit lasts about 5 months |
| GPU models (ZeroGPU Space) | Free | Hugging Face's shared GPUs, used only when called |
| Domain and HTTPS | Free | DuckDNS name; certificate obtained by Caddy |
| Data | Free | Public sources |
| Software | Free | Open source |
| AI coding assistant | Not in the project's records | — |


**Cost and benefit.** At about 2 hours a day the VM costs about $18–19 a month, which the student credit covers; the main cost is the team's time. For that, one laptop and one VM run a tested advisory app for every NSE share, with each model's record shown beside its output.

**Resource use.** ALFA's training ran on the laptop's CPU: pretraining took 11.09 h and 6.85 h ([Table 5.1](#tab-pretrain)), generator v2 about 1.8 h and the return generator about 27 minutes. In service the agent uses about 5.1–5.4 GB of memory (10.3 GB at its peak while loading, on an earlier build) and the app, without PyTorch, 133 MB idle and 222 MB at its peak ([Table 4.4](03-implementation.html#tab-perf)). The full test suite runs in about 6 minutes.

