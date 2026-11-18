# How the system is designed

Reading time: 14 minutes


## 3.1 DESIGN CONSIDERATIONS

Low cost (one laptop, one VM with scheduled shutdown); decision support, not investment advice, with no direction calls; private by default with verified anonymous denial; plain language for first-time investors; small CPU models instead of large GPU models; and a data collector that honours robots.txt. [Table 3.1](#tab-design) takes each aspect in turn.


<p class="caption" id="tab-design"><strong>Table 3.1.</strong> Design considerations</p>


| Aspect | How the design handles it |
|---|---|
| Economic | One laptop for all training; one VM started on demand and shut down on a schedule, with a budget alert at 80% of the student credit; free Space and data |
| Environmental | Small CPU models instead of large GPU models; learning moves a threshold or a temperature, not the weights, so no model is retrained to learn |
| Social | Plain English for first-time investors; WCAG 2.2 with no serious axe issues; reasons for and against each verdict; each model's tested record shown |
| Political and regulatory | Public buy/sell calls may need registration, so there is no public launch before a SEBI research-analyst check |
| Ethical | Answers only from evidence; refusals that name their reason; negative results kept in the report; AI assistance declared; robots.txt honoured |
| Health and safety | Software only: no physical hazard. The harm to prevent is over-reliance: no direction calls, "decision support, not investment advice", a daily AI allowance |
| Sustainability | Open-source stack; one VM for the whole app; every model kept with its own test record, so it can be checked again |


## 3.2 METHODOLOGY

The diagrams in this section show the system's architecture, use cases, control flow, data flow, database and answer path.

### 3.2.1 Design Approach

**ALFA** is the research system: a finance agent whose models all run on our own NumPy framework. It answers questions from computed figures and retrieved passages, refuses when the evidence does not support an answer, and improves its decisions from judged outcomes without retraining. **StockIntel** is the product: a web application for NSE investors that wraps ALFA's tested models with verdicts, signals, portfolios, imports, mutual funds and a chat assistant. It is built in six layers:

1. **Data layer:** collector, live price/NAV/news sources and SQLite stores.
2. **ALFA models:** tokenizer, pretrained encoder, grounded generator, GRU price heads and a return generator, all in NumPy.
3. **ALFA agent:** route → assemble evidence → generate → screen; a feedback log refits the answer threshold.
4. **StockIntel server:** FastAPI with email and Google sign-in, per-user portfolios, advisory engines, the momentum signal and the forecast layers.
5. **Web client:** a framework-free app that installs on a phone.
6. **Evaluation gate:** train, select and test on separate date periods; promote only on a clear win over the served model.

Every model follows one method: collect public data → split by date into train, selection and test periods → train each model in NumPy → score it against the strongest simple baseline on identical rows → promote only if it wins by more than one standard error → serve with point-in-time features and answer checks → learn from judged outcomes by moving a threshold or a temperature, not the weights.

### 3.2.2 Requirements

#### Functional Requirements

- **Accounts:** sign up and sign in with email (15+ character password) or Google; each user sees only their own data.
- **Stock analysis:** search the Nifty 500; a verdict (buy / wait / don't buy) with reasons for and against; chart layers and forecast ranges, each with its tested record; a checked analyst note.
- **Chat and agent:** any NSE main-board share, by symbol or name; deterministic handlers for stock, portfolio, market and concept questions; what they cannot place goes to the ALFA agent, whose answer is shown first when it speaks.
- **Portfolio and funds:** onboarding wizard; imports from Zerodha, Groww, CSV and CAS statements; search and tracking of about 8,800 mutual funds.
- **Signals and records:** the NSE momentum plan with stop-losses, and a page with every model's tested record.

#### Non-Functional Requirements

- **Performance:** a fresh analysis in about 4 s; a chat answer in under 2 s; the app without PyTorch within 512 MB.
- **Security:** only port 443 public; Argon2id passwords; Secure, HttpOnly `__Host-` session cookies; strict Content Security Policy; per-user rate limits and a daily AI allowance.
- **Reliability:** no silent fallbacks; features rebuilt only from data up to their date; each model chosen from its own recorded test.
- **Usability:** plain English; WCAG 2.2 with no serious axe issues; layouts from 360 to 1366 px.

### 3.2.3 System Architecture

The system is layered and each layer only calls the one below ([Figure 3.1](#fig-architecture)): the client; Caddy for HTTPS; the FastAPI server (sign-in, guards, the hub for pages and the orchestrator for chat); the decision layer (advisory engines, momentum signal, our NumPy models, open-source models); the ALFA agent on a private network; and the data stores.


<figure id="fig-architecture" class="interactive"><div class="diagram" data-diagram="architecture"></div><figcaption><strong>Figure 3.1.</strong> System architecture of StockIntel and the ALFA agent (interactive)</figcaption><details class="original"><summary>The report's original figure</summary><img src="figures/diagrams/architecture.png" alt="System architecture of StockIntel and the ALFA agent" loading="lazy"></details></figure>


### 3.2.4 Use Case Diagram

[Figure 3.2](#fig-usecase) shows the actors and what each can do. **Actors:** the *Investor* (signs in, searches stocks, reads verdicts and forecasts, asks questions, manages a portfolio and funds), the *Operator* (manages accounts, trains and publishes models from the command line), the *market data providers*, and the *ALFA agent* (answers questions the chat hands to it). Searching a stock always includes the verdict; asking the chat may extend to the agent.

### 3.2.5 Control Flow

A request ([Figure 3.3](#fig-control_flow)) passes these steps:

1. HTTPS request → session check (401 if anonymous) → rate limit.
2. The hub loads cached prices, runs the engines and fuses their evidence into reasons for and against.
3. The momentum rank decides the verdict, stop-loss and next review date.
4. Forecast layers (ALFA fan, GRU paths, Chronos/Kronos) are drawn with their records.
5. Chat questions go to our deterministic handlers, and ALFA is asked by default (Section 3.2.8); a small LM may only pick a handler label, within the daily allowance.

A request over the rate limit gets 429, and a refused answer names the check that stopped it.


<figure id="fig-usecase"><img src="figures/diagrams/usecase.png" alt="Use case diagram" loading="lazy"><figcaption><strong>Figure 3.2.</strong> Use case diagram</figcaption></figure>
<figure id="fig-control_flow" class="interactive"><div class="diagram" data-diagram="control_flow"></div><figcaption><strong>Figure 3.3.</strong> Control flow of a request (interactive)</figcaption><details class="original"><summary>The report's original figure</summary><img src="figures/diagrams/control_flow.png" alt="Control flow of a request" loading="lazy"></details></figure>


### 3.2.6 Data Flow

Data moves one way ([Figure 3.4](#fig-dataflow)): the collector and the live sources fill the stores, training scripts write weights with their own test records, the servers read both, and every judged answer goes back into the feedback log.

### 3.2.7 Database Design

StockIntel keeps its data in SQLite ([Figure 3.5](#fig-er)). Each user, with OAuth accounts and access tokens (fastapi-users), owns one portfolio holding share and fund transactions, value snapshots, reports, signal plans and alert acknowledgements, and a usage table counts daily AI answers. Prices, model versions and predictions sit apart; the agent server keeps ALFA's feedback log.


<figure id="fig-dataflow" class="interactive"><div class="diagram" data-diagram="dataflow"></div><figcaption><strong>Figure 3.4.</strong> Data flow from collection to serving and feedback (interactive)</figcaption><details class="original"><summary>The report's original figure</summary><img src="figures/diagrams/dataflow.png" alt="Data flow from collection to serving and feedback" loading="lazy"></details></figure>
<figure id="fig-er"><img src="figures/diagrams/er.png" alt="Entity relationship diagram of the StockIntel and ALFA databases" loading="lazy"><figcaption><strong>Figure 3.5.</strong> Entity relationship diagram of the StockIntel and ALFA databases</figcaption></figure>


### 3.2.8 Answer Path

In [Figure 3.6](#fig-answer_path), the share is found in NSE's own lists by symbol or name (2,635 main-board shares) or kept from the chat for a follow-up, and a stale price file is fetched again. The router (bge-small; 418 examples, 133 of them facts, with the team's 255 short templates) places the question or refuses it below its margin. A facts question gets our code's reply from all of the share's facts, with source, date and plain meanings. A price question goes to ALFA's generator v2 (frozen weights); if its answer fails the figure, other-share or trend-word guard or the confidence cut (0.799), our code's price sentence (every figure copied from the evidence) or a refusal giving its reason is served. A two-part question is answered part by part. Questions about recent news read dated sources; the writer (Phi-4-mini) only rewords them, and its words are served only if the entailment and added-claim checks pass. The app shows both replies: ALFA's first when it speaks; when it holds back, our tested reply leads and ALFA's bubble says why. Only the feedback loop can change what is served, and only through the evaluation gate.


<figure id="fig-answer_path" class="interactive"><div class="diagram" data-diagram="answer_path"></div><figcaption><strong>Figure 3.6.</strong> The answer path from a question to both replies, with every guard and fallback (interactive)</figcaption><details class="original"><summary>The report's original figure</summary><img src="figures/diagrams/answer_path.png" alt="The answer path from a question to both replies, with every guard and fallback" loading="lazy"></details></figure>


## 3.3 MODELLING

The equations below define each model and the rules that judge it; Chapter 5 has the results.

### 3.3.1 From-Scratch Framework

Our own reverse-mode autograd, layers (pre-LN attention, transformer encoder/decoder, GRU), AdamW and a WordPiece tokenizer (8,000 pieces). The 8,000-piece vocabulary and 128-token length are the "small" configuration, chosen for tokens per parameter (the embedding is 39% of the model) and not tuned. Every gradient is checked against finite differences, and an import test forbids PyTorch, TensorFlow and Transformers in ALFA's code. Attention ([Equation 3.1](#eq-attention)), with mask *M* for future and padding positions:


<p class="eq" id="eq-attention"><img src="figures/eq/attention.png" alt="Equation 3.1"><span>(3.1)</span></p>


### 3.3.2 Pretraining Encoder

A 4-layer, 256-wide transformer encoder (5.3M parameters) pretrained by masked language modelling ([Equation 3.2](#eq-mlm)) on ~102M finance tokens; validation perplexity 20.6.


<p class="eq" id="eq-mlm"><img src="figures/eq/mlm.png" alt="Equation 3.2"><span>(3.2)</span></p>


### 3.3.3 Grounded Generator

The encoder plus a 2-layer decoder that cross-attends to the question and every evidence passage (7.47M parameters), trained on the answer's token cross-entropy ([Equation 3.3](#eq-seq2seq)). A guard extracts every figure in the answer and refuses the answer if any is not in the evidence; nucleus sampling (T = 0.9, top-p = 0.9) avoids repetition. Two later guards read words: one refuses an answer naming another company, the other a price answer whose trend words disagree with its evidence.


<p class="eq" id="eq-seq2seq"><img src="figures/eq/seq2seq.png" alt="Equation 3.3"><span>(3.3)</span></p>



### 3.3.4 Price Models

**Price head.** A GRU (202,755 parameters) over 128-day OHLCV windows predicts the next five days' volatility tertile ([Equation 3.4](#eq-gru1) and [Equation 3.5](#eq-gru2)):


<p class="eq" id="eq-gru1"><img src="figures/eq/gru1.png" alt="Equation 3.4"><span>(3.4)</span></p>



<p class="eq" id="eq-gru2"><img src="figures/eq/gru2.png" alt="Equation 3.5"><span>(3.5)</span></p>


**Path GRU.** Outputs a mean μ and spread σ for each of the next 10 days, trained by Gaussian likelihood ([Equation 3.6](#eq-pathnll)); its 80% range is recalibrated on trailing test outcomes.


<p class="eq" id="eq-pathnll"><img src="figures/eq/pathnll.png" alt="Equation 3.6"><span>(3.6)</span></p>


### 3.3.5 Return Generator and GARCH

Returns are scaled by the mean absolute return of the 250 days before the window and binned uniformly in asinh(r/s) into 256 tokens; a 4-layer causal transformer (876k parameters) predicts the next bin, giving an exact density ([Equation 3.7](#eq-binning)):


<p class="eq" id="eq-binning"><img src="figures/eq/binning.png" alt="Equation 3.7"><span>(3.7)</span></p>


The baseline is GARCH(1,1) with Student-t innovations ([Equation 3.8](#eq-garch)); multi-day paths are compared by CRPS ([Equation 3.9](#eq-crps)):


<p class="eq" id="eq-garch"><img src="figures/eq/garch.png" alt="Equation 3.8"><span>(3.8)</span></p>



<p class="eq" id="eq-crps"><img src="figures/eq/crps.png" alt="Equation 3.9"><span>(3.9)</span></p>


**Online temperature.** With weights frozen, a temperature T takes one gradient step on each realised return ([Equation 3.10](#eq-temperature)):


<p class="eq" id="eq-temperature"><img src="figures/eq/temperature.png" alt="Equation 3.10"><span>(3.10)</span></p>


### 3.3.6 Learning Loop (Model Frozen)

Every turn is appended to a feedback log with its verdict. Platt scaling ([Equation 3.11](#eq-platt)) calibrates the confidence, and the abstention cut is solved from the log for a stated precision promise ([Equation 3.12](#eq-abstain)):


<p class="eq" id="eq-platt"><img src="figures/eq/platt.png" alt="Equation 3.11"><span>(3.11)</span></p>



<p class="eq" id="eq-abstain"><img src="figures/eq/abstain.png" alt="Equation 3.12"><span>(3.12)</span></p>


A candidate model replaces the served one only by the margin rule ([Equation 3.13](#eq-margin)):


<p class="eq" id="eq-margin"><img src="figures/eq/margin.png" alt="Equation 3.13"><span>(3.13)</span></p>


One standard error is the smallest margin that stops a served model flipping on noise. It is provisional, not tuned; earlier promotions cleared two, but generator v2 only one (Section 5.1.4).

### 3.3.7 Retrieval and Routing

Concept questions are matched to lessons with BM25 ([Equation 3.16](#eq-bm25)); passage search ranks bge-small vectors by cosine similarity and is scored by nDCG@10 ([Equation 3.17](#eq-ndcg)). The router places a question on a known intent by similarity to trained phrasings, refuses it below a fitted margin, and rewrites it into the nearest trained wording.


<p class="eq" id="eq-bm25"><img src="figures/eq/bm25.png" alt="Equation 3.16"><span>(3.16)</span></p>



<p class="eq" id="eq-ndcg"><img src="figures/eq/ndcg.png" alt="Equation 3.17"><span>(3.17)</span></p>


### 3.3.8 Momentum Signal

The momentum signal follows the NSE Nifty200 Momentum 30 method ([Equation 3.18](#eq-momentum)):


<p class="eq" id="eq-momentum"><img src="figures/eq/momentum.png" alt="Equation 3.18"><span>(3.18)</span></p>


## 3.4 TOOL AND TECHNIQUE SELECTION

- **From-scratch ALFA:** a model behind an API cannot be frozen or ablated, so it cannot answer the research question.
- **GRU for prices:** the 202,755-parameter GRU beat a 1.6M-parameter transformer and the persistence rule on volatility.
- **Tokenised return model:** cross-entropy on binned returns is a log score, directly comparable with GARCH.
- **Frozen encoder:** fine-tuning it halved its handling of new sentence shapes.
- **bge-small for search and routing:** ALFA's encoder was never trained contrastively and scored 1.5% recall@5 against 15.5% for BM25.
- **Small LM only to reword:** in tests the best open model still misattributed caveats, so our code makes every judgement.

**Tools.** FastAPI, Uvicorn and SQLite keep the server one small process, within 512 MB without PyTorch. The web client is plain HTML, CSS and JavaScript: it needs no build step and installs on a phone as a Progressive Web App. pytest, Playwright and axe-core test every page in a real browser, with accessibility checks. Docker Compose and Caddy run everything on one VM behind HTTPS, with one public port. The GPU models run on a ZeroGPU Space, which takes a GPU only when called. Languages: Python, JavaScript, HTML/CSS, SQL.
