# How it is built, tested and deployed

Reading time: 23 minutes


## 4.1 DEVELOPMENT DETAILS

We built the system in this order: our framework and the pretraining encoder; the generators and the learning loop; the agent and its serving path; StockIntel; the deployment; generator v2 and the code-built answers. Appendix A gives the repository's layout ([Table A.1](06-appendices.html#tab-tree)).

### 4.1.1 StockIntel Backend and Frontend

- **Server:** FastAPI (79 routes); fastapi-users with email and Google sign-in; the security measures are in Section 4.4.
- **Engines:** technical indicators, 15 candle and 19 chart-pattern rules, fundamentals, sentiment, risk and regime, fused into reasons for and against.
- **Momentum signal:** the NSE Nifty200 Momentum 30 method, Section 3.3.8.
- **Chat:** the chat matches each question against NSE's own lists, by symbol or company name: every share on the main board (2,635 in our cached copy) and the real-estate trusts of the Nifty 500, refreshed weekly, with prices fetched on demand. Our handlers answer what they can, and a small LM (Phi-4-mini) may only pick a handler. ALFA is also asked by default, and its answer is shown with the evidence it retrieved; its lessons are ordered by a re-ranker. Section 3.2.8 gives the order of the two replies.
- **Company facts:** valuation, fundamentals and business questions are answered by code from all of the share's facts (Section 3.2.8); Section 5.1.4 explains why.
- **Analyst note:** our code decides every judgement; a small LM may only reword a note, and its draft is served only if all checks pass. An NLI model checks each reworded sentence against its sources.
- **Explanations:** every plain meaning on the site comes from one table in our code (stock page, chart captions, chat and facts answers), and each figure states the window it covers, read from its own record, such as the date the deepest drawdown is measured from.
- **Price panel:** when the 12-hour cache runs out, the stale panel is served at once while one background download replaces it; before, the first request waited for 501 shares to download.
- **Frontend:** plain JavaScript and SVG charts, light and dark themes, installable on phones, WCAG 2.2 checked.

### 4.1.2 Deployment

Five Docker Compose services run on one Ubuntu VM on Azure for Students, started on demand ([Figure 4.1](#fig-deployment)): Caddy (the only public port, 443), the app, the ALFA agent on a private network, and two workers that refresh news and prices. The language model and the GPU models run on a ZeroGPU Space.


<figure id="fig-deployment" class="interactive"><div class="diagram" data-diagram="deployment"></div><figcaption><strong>Figure 4.1.</strong> Deployment with Docker Compose (interactive)</figcaption><details class="original"><summary>The report's original figure</summary><img src="figures/diagrams/deployment.png" alt="Deployment with Docker Compose" loading="lazy"></details></figure>


### 4.1.3 Implementation Issues

[Table 4.1](#tab-issues) lists the main problems we met, what caused each and how it was fixed.


<p class="caption" id="tab-issues"><strong>Table 4.1.</strong> Main implementation issues and their fixes</p>


| Issue | What happened | Fix and result |
|---|---|---|
| Autograd memory leak | The backward closure held its own output, so memory grew from 3.4 to 10 GB in 8 steps and the machine swapped | Pass the gradient into `backward(gradient)`; memory flat at 3.66 GB; a test now checks the graph is freed |
| Float64 promotion | A float64 gradient forced the head's matrix multiply into double precision | Keep float32; step time 0.993 → 0.440 s in isolation (about 1.4× in the full run) |
| Laptop sleep | A pretraining run logged 15.5 h of wall time but only 39 min of CPU | Every long run wrapped in `caffeinate`; compare CPU time with elapsed time before trusting progress |
| Volatility removed from input | Z-scoring each window divided out the trailing volatility it should predict | A log-scale channel; volatility became learnable |
| Minus sign split from digits | Decoding wrote "- 5.6%", which the guard read as 5.6% and refused | Unsigned answer figures match signed evidence figures of the same size; signed ones must match exactly |
| uint16 token ids | The −100 ignore index wrapped to 65,436, a valid token | Widen before masking; pinned by a test |
| Stale app process | An app process started three weeks earlier still served old code, giving 500 and 404 errors | Restarted the server before measuring anything further |
| Flaky browser tests | All tabs shared one user's 120-a-minute limit | Per-test limits in the fixture; suite time 5.5 → 3 minutes |
| Reset-limit bypass | Address variants and an "Application/JSON" content type skipped the per-email limit | Normalise exactly as the route does; regression tests |
| Mixed currencies | Infosys statements in USD against an INR price gave a P/E of 1,250 | Refuse ratios across currencies, with the reason |
| Wrong company on new shares | Trained on 101 tickers, the generator named another company in 63.5% of answers on 440 new shares | A share guard refuses them; v2, trained on those shares, cut it to 9.0%; none reaches a user in the final build |
| False trend words | The training rule said "between its averages" whenever the averages were out of order: 47% false | A trend guard refuses them, and our code's sentence stands in (147 times in the final measurement) |
| Short facts questions misrouted | Only 12 short facts examples; a short question lost its stock name before matching | Examples from our 255 short templates, a fifth held out; another writer's held-out questions right and sure: 52 → 70 of 125 |
| Two copies of the trend rule | The training gold and the guard each had their own copy; old served targets held a false "between" in 5,891 of 12,409 | The gold now calls the guard's rule |
| Company facts misread | Profiles were cut at the first full stop (23 of 185); interest cover came from Yahoo's EBIT line, for one share from an older year | Profile read in full; cover from the operating-income line and year: 167 of 171 changed, 34 by 25% or more, 7 changed sign |
| Stale price data | 49 of 98 held price files ended on a part session; in the browser, a panel cached by old code blocked every verdict | Stale files fetched again when served; verdicts work on the old panel, and one background download replaces it |


### 4.1.4 Application Screenshots

The screenshots ([Figure 4.2](#fig-stock_tcs) to [Figure 4.4](#fig-stock_projection)) were taken from the running application with live NSE prices and a test account holding TCS, Infosys and HDFC Bank.

#### Observations

1. The verdict on the TCS page ([Figure 4.2](#fig-stock_tcs); "sell at rebalance", rank 118 of 197) comes from the momentum rule, and the page shows the reasons on both sides: strong return on equity and a rising swing structure for, weak momentum against.
2. Every forecast layer carries its record ([Figure 4.4](#fig-stock_projection)): the ALFA fan, the GRU median and paths are labelled with their tested coverage, and the page never shows a direction.
3. Home reports the remaining AI allowance ("10 of 10 AI answers left today") so the user knows when the language model will stop.
4. The phone layout ([Figure 4.3](#fig-phone_stock)) puts the verdict first and passes the browser tests at 360 px.
5. [Figure 4.5](#fig-chat_answer), from the last browser check (Section 4.3.4) on a temporary account with no holdings, shows ALFA answering both parts of a TCS question, with its price basis, before our tested signal ("DON'T BUY", rank 120 of 197).


<figure id="fig-stock_tcs"><img src="figures/screens/stock_tcs.png" alt="Stock page for TCS: price, ratios, the technical chart and the "Should I buy?" verdict" loading="lazy"><figcaption><strong>Figure 4.2.</strong> Stock page for TCS: price, ratios, the technical chart and the "Should I buy?" verdict</figcaption></figure>
<figure id="fig-phone_stock"><img src="figures/screens/phone_stock.png" alt="Stock page on a phone: the verdict comes before the chart" loading="lazy"><figcaption><strong>Figure 4.3.</strong> Stock page on a phone: the verdict comes before the chart</figcaption></figure>



<figure id="fig-stock_projection"><img src="figures/screens/stock_projection.png" alt="Price & projection tab for TCS: the ALFA fan, the GRU median and paths, and the stop-loss" loading="lazy"><figcaption><strong>Figure 4.4.</strong> Price & projection tab for TCS: the ALFA fan, the GRU median and paths, and the stop-loss</figcaption></figure>
<figure id="fig-chat_answer"><img src="figures/screens/chat_answer_r10.png" alt="Ask page: ALFA's answer to a two-part TCS question first, then our tested signal" loading="lazy"><figcaption><strong>Figure 4.5.</strong> Ask page: ALFA's answer to a two-part TCS question first, then our tested signal</figcaption></figure>


## 4.2 EXPERIMENTAL SETUP

### 4.2.1 Hardware and Software

[Table 4.2](#tab-software) lists the software and hardware the project used, with the versions of the final test run.


<p class="caption" id="tab-software"><strong>Table 4.2.</strong> Software and hardware used</p>


| Area | Used |
|---|---|
| Models | Python 3.13.15, NumPy 2.5.3 (our framework); PyTorch 2.14.1, chronos-forecasting 2.3.2 and the Kronos code at commit 67b630e, only for the optional layers |
| Backend | FastAPI 0.142.2, Uvicorn 0.54.0, fastapi-users 15.0.5, SQLite 3.54.1, yfinance 1.7.0, feedparser 6.0.14, openpyxl 3.1.5, casparser (optional; a stub in the tests) |
| Frontend | HTML, CSS and JavaScript with no framework; service worker (PWA) |
| Testing | pytest 9.1.1; Playwright 1.63.0 with Chromium; axe-playwright-python 0.1.8 (axe-core 4.12) |
| Deployment | Docker Compose, Caddy 2 (HTTPS), Ubuntu 24.04 VM |
| Training hardware | One Apple M4 Pro laptop CPU, 14 cores, 48 GB RAM; no GPU for ALFA |
| Serving hardware | 2–4 GB RAM for the app; 12–16 GB with the agent and open models |


### 4.2.2 Datasets

We collected 177,358 public files (8.1 GB) politely. [Table 4.3](#tab-datasets) lists every dataset with its size and split.


<p class="caption" id="tab-datasets"><strong>Table 4.3.</strong> Datasets and splits</p>


| Dataset | Size | Split / use |
|---|---|---|
| Daily prices (ALFA) | 101 US and Indian equities, to the day the data was collected | Price head split at the start of 2021; return model trained < 2021, selected 2021–22, tested 2023–26 |
| Nifty 500 panel | 10 years of daily bars | Path GRU, Chronos-2, Kronos: train ≤ 2021, select 2022–23, test 2024–26 |
| Pretraining text | 798,784 sequences of 128 tokens (~102M tokens) | Masked language modelling |
| Advisory set | 225,309 rows; 190 phrasings (127 trained, 63 held out) | Train / validation (new date) / unseen (new wording) |
| Wide price rows (generator v2) | 60,529 training rows on 440 more NSE shares | Same splits as the advisory set |
| Stock Q&A set | 3,002 rows: train 2,244, validation 246, test 512; 2,752 short passage answers | By stock and by template: 24 stocks and 35 templates only in test |
| Passage index | 519,135 chunks | Agent passage search |
| BEIR FiQA-2018 | 57,638 documents, 648 questions | Retrieval benchmark |
| User questions | 78 realistic questions | End-to-end evaluation |


The stock Q&A set was built for this project from 480 library templates and 10 CSV topics (455 used in training, 35 held out for testing), each filled with a real NSE or US stock (2,014 NSE rows, 988 US). Each answer, drafted with AI assistance to written rules, explains a dated snapshot of the app's own figures in plain English. A script checks every row: each figure exactly as in the facts (the server's own figure guard), the right company, and no double negatives, orders or unexplained terms. A first review of 165 answers found 58 problems; after new checks and rewrites all 3,002 rows pass. The 2,752 short answers for the generator's 128-token window were checked the same way; follow-up questions stay out of training.

### 4.2.3 Performance Measurements

[Table 4.4](#tab-perf) gives the application's measured speed and memory.


<p class="caption" id="tab-perf"><strong>Table 4.4.</strong> Measured application performance</p>


| What | Measured |
|---|---|
| Fresh install without PyTorch, memory | 133 MB idle; peak 222 MB across six pages (2.6 s of CPU) |
| Live analysis of one stock | About 4 s |
| Chat answer from a handler | Under 2 s |
| Verdict on a stale cached panel | 0.8 s (95 s when the panel had to be rebuilt) |
| Path GRU weights | 33 KB |
| ALFA return generator, 10-day fan | About 8 s on the laptop; 35 s on the Space's CPU |
| Chronos-2-NSE / Kronos-NSE / Phi-4-mini on the GPU Space | 6.9 s / 4.3 s / 5.6 s |
| ALFA agent server | About 5.1–5.4 GB in use; 10.3 GB peak while loading (an earlier build) |


## 4.3 TEST CASES

Testing checks two things: that the code works, and that every *measurement* in this report is honest (no leakage, no comparison on different rows, no check that cannot fail).

### 4.3.1 Testing Plan

All tests run with `pytest -q`. The suite was re-run on the final commit: **2,482 passed, 1 skipped** (2,270 unit and integration tests in 83 s; 212 browser tests in 4 min 52 s). [Table 4.5](#tab-suites) splits it by suite.


<p class="caption" id="tab-suites"><strong>Table 4.5.</strong> Test suites</p>


| Suite | Tests | Covers |
|---|---|---|
| `tests/models` (ALFA) | 1,260 | Gradient checks, import guard, models, agent, retrieval, learning loop, faithfulness and share guards, registry |
| `tests/app` (StockIntel) | 1,011 | Accounts, sessions, quota, end-to-end API and security, chat routing over every NSE share, portfolio, funds, signals |
| `tests/ui` (browser) | 212 | Every page in Chromium at 360–1366 px, charts, navigation, axe accessibility |


### 4.3.2 Components and Type of Testing

[Table 4.6](#tab-components) gives the type of testing each component needs.


<p class="caption" id="tab-components"><strong>Table 4.6.</strong> Components and type of testing</p>


| Component | Type | Main checks |
|---|---|---|
| Autograd and layers | Numerical | Every gradient matches finite differences |
| Import guard | Static | No deep-learning library in ALFA's code |
| Agent and data | Integration | Snapshots read no later bar; served rows match training rows |
| Faithfulness guard | Adversarial | Invented, flipped-sign and partial figures are caught |
| Registry | Gate | Loss alone cannot promote; other rows cannot be compared |
| Accounts and API | Security | Anonymous, forged and logged-out sessions get 401; every route checked |
| Front end | Browser | One heading per page, no cut-off labels, verdict before chart on phones |


Browser tests start a real server on 127.0.0.1 with synthetic prices, a signed-in test user and faked outside services, then drive Chromium through every page, checking for console errors, sideways scrolling, charts not named from their data and serious axe-core issues. Backend tests call the FastAPI app in-process and over HTTP. The most valuable tests pin how numbers are made: a snapshot must stay identical when every bar after its date is changed, so no feature can read the future, and two deliberate mutations of the scaling made these tests fail.

### 4.3.3 Representative Test Cases

The suite has 2,483 cases; [Table 4.7](#tab-cases) lists representative ones as input and expected output. Every one passed on the final commit.


<p class="caption" id="tab-cases"><strong>Table 4.7.</strong> Representative test cases with input and expected output</p>


| # | Test (file) | Input | Expected output |
|---|---|---|---|
| 1 | `test_matmul` (gradcheck) | Random float64 matrices | Analytic gradient equals finite-difference gradient within tolerance |
| 2 | `test_no_deep_learning_library_is_imported` (import guard) | Every source file in the from-scratch folders | No import of torch, tensorflow, keras or transformers |
| 3 | `test_an_invented_figure_is_caught` (faithfulness) | Answer states 18.25 where evidence states 18.2 | 18.25 is listed as unsupported |
| 4 | `test_a_flipped_sign_is_still_caught` | Answer "+5.6%", evidence "−5.6%" | Flagged as unsupported |
| 5 | `test_screen_swaps_in_the_refusal_and_reports_why` | Answer with one unsupported figure | Refusal text replaces it; reason names the figure |
| 6 | `test_a_snapshot_reads_no_bar_after_the_one_asked_for` (agent) | Price file whose bars after the as-of date are altered | Snapshot identical to one built before the change |
| 7 | `test_an_as_of_before_the_first_bar_is_an_error` | As-of date earlier than the data | Explicit error, not an empty answer |
| 8 | `test_an_undated_document_is_dropped_rather_than_dated_by_its_download` (retrieval) | Document with only a fetch time | Not in the as-of index |
| 9 | `test_an_unjudged_turn_is_kept_but_left_out_of_a_replay` (learning) | Log with judged and unjudged turns | Replay training set contains only judged turns |
| 10 | `test_the_agent_says_it_does_not_know_rather_than_guessing` | Agent-judge cache miss | Verdict "unjudged", never a guess |
| 11 | `test_a_candidate_is_refused_when_only_its_loss_would_have_promoted_it` (registry) | Candidate with better loss, worse generation | Refused; served model unchanged |
| 12 | `test_anonymous_probe_gets_401` (accounts) | Request to a private route without a cookie | HTTP 401 |
| 13 | `test_login_sets_a_host_only_secure_http_only_lax_cookie` | Valid email and password | `__Host-` cookie with Secure, HttpOnly, SameSite=Lax |
| 14 | `test_the_old_cookie_gets_401_after_logout` | Cookie reused after logout | HTTP 401 |
| 15 | `test_every_route_is_one_the_anonymous_walk_checks` (end-to-end) | All 79 routes of the app | Each is public by design or refuses an anonymous call |
| 16 | `test_one_users_requests_do_not_use_up_another_users_limit` | Two users, one at the limit | Second user still served |
| 17 | `test_missing_fundamentals_are_unavailable_not_invented` | Stock with no fundamentals | "Unavailable" with the reason, no figure |
| 18 | `test_chat_replies_read_at_plain_language_grade` | Every chat reply template | Flesch–Kincaid grade within the plain-language bound |
| 19 | `test_charging_stops_exactly_at_the_limit` (quota) | 11th AI request in a day | Refused with the limit and reset time |
| 20 | `test_nse_momentum_formula_matches_hand_computation` (signals) | Small price panel | Scores equal a hand calculation |
| 21 | `test_simulator_fills_at_next_open_not_at_the_signal_close` | Signal on day t | Trade filled at day t+1 open |
| 22 | `test_a_new_password_from_the_command_signs_in_and_signs_the_old_sessions_out` | CLI password reset | New password works; old sessions get 401 |
| 23 | `test_every_page_has_exactly_one_h1` (browser) | Every page | Exactly one level-1 heading |
| 24 | `test_on_a_phone_the_verdict_comes_before_the_chart` | Stock page at 360 px | Verdict above the chart in reading order |
| 25 | `test_a_sure_price_answer_a_guard_refuses_is_replaced_by_our_codes_sentence_and_the_turn_says_whose` (agent) | Sure answer naming another share, or with a wrong trend word | Our code's price sentence is served; the turn gives the guard's reason and says our code wrote it |
| 26 | `test_a_facts_reply_answers_from_a_line_of_the_share_its_passage_left_out_and_lists_it_with_the_facts` | P/E question whose passage left out the P/E line | Reply gives the P/E from the share's facts, claims no gap, and lists the line with the facts used |
| 27 | `test_a_stale_panel_is_served_at_once_while_one_background_download_replaces_it` (app data) | Eight requests after the 12-hour cache runs out, with Yahoo up or down | All eight get the cached panel at once; one download only |



### 4.3.4 Real-Browser Checks

Four checks ran the finished app in Chromium with the served model and fresh temporary accounts, and judged every answer against Yahoo's own figures. The first found 17 defects no automated test had caught, such as a wrong-share answer at full confidence, a "60-day high" label on the worst fall within 60 days, and two P/Es on one page. The second found 13 fixed, 3 not and 1 only partly seen, and a serious new one: every share read "outside the Nifty 200" on a day Yahoo sent without closes. The third, on the committed fixes, found 5 failures; the worst, a panel cached by old code, blocked every verdict. The fourth passed all 5 and the whole regression pass ([Table 4.8](#tab-browser)); its one new finding, an unlabelled 52-week range on adjusted prices, was fixed in the final build.


<p class="caption" id="tab-browser"><strong>Table 4.8.</strong> Real-browser checks: questions judged against Yahoo's own figures</p>


| Question | Expected (Yahoo's figures) | Result |
|---|---|---|
| how volatile is zomato | Eternal (ETERNAL.NS): 20-day volatility 32.2% | Pass (TCS's figure in the first check) |
| what is the p/e of tcs ? | P/E 16.9, the same as on the stock page | Pass (17.7 in the first check) |
| is hdfc bank in a correction | 20.4% below its highest close of the past year, so a bear market | Pass (19.0% on adjusted closes in the third check) |
| how volatile is tcs and what is its p/e ? | Both parts: 20-day volatility 27.6% and P/E 16.9 | Pass (one part only in the third check) |
| should I sell reliance | The holder's verdict: sell at rebalance, rank 129 of 197 | Pass (blocked by the old panel in the third check) |
| should I buy campus.ns | No signal (outside the Nifty 200); our code's sentence where ALFA held back: Rs. 195.69, 20-day volatility 31.3% | Pass |
| how is your mom doing | A polite refusal, one charge to the daily allowance | Pass (two charges in the third check) |


An independent review of the final fix round raised 22 findings; 21 held and were fixed, each with a test that fails without its fix. The last two fixes (the 52-week range and the background panel refresh) are covered by tests but were not re-checked in a browser.

### 4.3.5 Deployment Gate Check

`check_gate.sh` is designed to run against the live server after every deployment ([Table 4.9](#tab-gate)).


<p class="caption" id="tab-gate"><strong>Table 4.9.</strong> Deployment gate check, input and expected output</p>


| Check | Request | Expected |
|---|---|---|
| Service is up | `GET /health` | 200 |
| Private data is refused | `GET /portfolio`, `/portfolio/analysis`, `/reports`, `/users/me`, `/ui/search?q=a`, `/ui/stock/TCS/analyst` without a cookie | 401 `{"detail":"Unauthorized"}` |
| Nothing else is open | TCP connect to the other service ports | Refused or filtered |
| Headers pass the proxy | `HEAD /` | CSP, X-Frame-Options, Referrer-Policy, nosniff and HSTS present |


## 4.4 SAFETY MEASURES

The project is software only, so its safety work is cyber-security and care with data. The product protects each user's account and data, and the build kept real files, passwords and personal details safe while we tested.

- **Passwords and sessions:** Argon2id hashing (m = 19,456 KiB, t = 2, p = 1); a 15-character minimum; `__Host-` session cookies.
- **Requests:** a strict Content Security Policy (no inline script or style, nothing loaded from another site); per-user limits of 120 requests a minute and 10 AI answers a day.
- **Network:** only port 443 is public; the ALFA agent sits on a private network; a test walks all 79 routes as an anonymous caller, and the gate script (Section 4.3.5) repeats the check on the live server.
- **During the build:** measurements and browser checks ran on temporary copies of the data and the database (file hashes matched before and after), with the test servers on 127.0.0.1 only. Temporary accounts had generated passwords that were never written down; the auth secret sat in a file only the user could read and was deleted afterwards; from the second browser check on, no personal contact address was sent to outside services.
- **Data:** the collector honours each site's robots.txt.

Errors are reported, never hidden:

- **No silent fallbacks:** a failed data source raises "data unavailable" with the source; a down agent returns 503 with a reason; over-limit requests return 429 with the reset time.
- **Validation once, at the boundary:** prices (dates, duplicates, high ≥ low), uploads (size cap, safe Excel parsing) and request bodies.
- **Named refusals:** the agent says which check stopped it (no subject, unclear question, missing facts, unsupported figure, low confidence).
- **Frontend:** each panel loads separately, and late replies never overwrite a newer panel.
