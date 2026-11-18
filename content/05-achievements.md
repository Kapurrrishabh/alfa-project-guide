# What it achieves, and its limits

Reading time: 5 minutes


## 6.1 SUMMARY OF ACHIEVEMENTS

ALFA answers its research question with a narrower claim than the question suggests, and the narrowness is the result: an agent improves from interaction and outcomes while its model stays frozen, when the part that learns is small (a threshold, a router, a temperature) and is scored against a fixed control. On prices, the distribution is learnable and the direction is not. StockIntel carries these findings into a product that shows its evidence, refuses when it is unsure, and passes 2,482 automated tests.

#### Key outcomes and learnings

1. **An agent can learn from feedback without retraining its model.** Three parts learned with the weights frozen: the abstention cut (miss 16.7 → 8.5 points with 60 labels), the router (right and past the cut on a held-out half: 52 → 70 of 125 questions) and the temperature (+0.0078 nats per return at 4.6 SE).
2. **Faithfulness has to be designed in.** It became learnable only when every answer was reachable by copying, and became structural when the figure guard made answers with unsupported figures impossible to serve; the NLI gate, which checks reworded sentences, still served 13 of 132 bad replies in testing ([Table 5.13](04-results.html#tab-nli)). In the final build our code's sentence stood in for every price answer a guard refused, and all 594 were right.
3. **The data decided more than the algorithm.** Training on 440 more NSE shares cut wrong-company answers on them from 63.5% to 9.0%.
4. **Distributions are learnable; direction is not.** Volatility, return distributions and ranges beat their baselines; no model beat the base rate on direction.
5. **Each false conclusion we later caught came from measurement.** [Table 6.1](#tab-traps) lists the traps; we caught each one by re-scoring on identical rows, on untouched periods, and on generated answers rather than loss.


<p class="caption" id="tab-traps"><strong>Table 6.1.</strong> Measurement traps that produced a wrong conclusion before they were caught</p>


| Trap | What it looked like | What was true |
|---|---|---|
| Two numbers, two row sets | Price head "tied" persistence, 46.9% vs 47.0% | Head scored on 7 of 101 tickers; on identical rows 49.1% vs 47.8% |
| Loss picks the worse model | Best-loss checkpoint (step 6,000, unseen loss 0.2212) | It invented figures in 17.2% of answers, against 4.1% for the final one |
| The machine slept | 15.5 h of training | 39 minutes of CPU |
| Invisible serving bug | The guard refused grounded answers | "- 5.6%" read as 5.6%; every test wrote the sign attached |
| Leaky calibration | Rolling GRU calibration held 79.1% | It reused training-era data; leakage-free gives 80.3% |
| A flattering benchmark | Momentum ETF +2.5 points a year | Bad listing-day price; clean start +1.9, and the index excludes dividends |


## 6.3 LIMITATIONS

1. No model predicts short-term direction better than the base rate.
2. ALFA's 7.5M-parameter generator is faithful on price answers but cannot write company-facts prose. It reads one 128-token window (about two facts) and writes 15–45 words. An AI reviewer found 96% of its 461 held-out facts answers wrong somewhere in their words, and 54 of the 68 (79%) that clear every guard; its training answers are clean (0.2% repeated 4-grams against 2.8% in its output), yet it fails on 53% of the rows it was trained on. Facts answers are therefore built in code, and fluent wording elsewhere comes from a small LM that only rewords checked drafts.
3. Evaluation sets are small (11 worded answers for hallucination, 118 feedback labels), and the agent-side labels came from an AI assistant, not an expert. The Q&A test set holds one dated snapshot per stock, so it measures faithfulness and wording, not whether a view later proves right.
4. Backtests on today's index members are survivorship-biased; only relative results and a live ETF check are quoted.
5. Everything was trained on one CPU, with one seed and one market regime.
6. The full stack needs 12–16 GB of RAM.
7. Facts replies to price-shaped questions often miss the point: 12 of the 26 on the template test questions state lines that do not bear on the question. Most reference quotes are off-topic (37 of 41), and a stuttered answer ("on on on") passes every guard.
8. The deployment gate check has not yet been run on the live server. The served-path measurement ([Table 5.5](04-results.html#tab-final)) predates the later fixes, which were checked by tests and the browser checks (Section 4.3.4); the last two have tests only.

