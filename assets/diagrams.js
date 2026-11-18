// Interactive versions of the report's architecture figures. Each <div class="diagram" data-diagram="name"> becomes an
// SVG whose boxes explain themselves when tapped, with scenarios that walk a request through it step by step.
// Box texts and explanations come from the report's sections 3.2.3, 3.2.5, 3.2.6, 3.2.8 and 4.1.2 and its figures.
(function () {
  var WIDTH = 600;
  var D = {};

  D.architecture = {
    height: 885,
    groups: [
      { x: 200, y: 168, w: 390, h: 262, label: "StockIntel server (FastAPI)", tone: "server" },
      { x: 10, y: 300, w: 180, h: 250, label: "ALFA agent (private)", tone: "agent" },
      { x: 10, y: 590, w: 580, h: 120, label: "Decision layer", tone: "plain" },
      { x: 10, y: 745, w: 580, h: 125, label: "Data", tone: "plain" }],
    nodes: [
      { id: "investor", x: 305, y: 10, w: 180, h: 52, kind: "actor", lines: ["Investor", "browser / phone"],
        info: "The person using StockIntel, on a browser or a phone. Every request goes over HTTPS." },
      { id: "caddy", x: 305, y: 90, w: 180, h: 52, lines: ["Caddy proxy", "HTTPS, port 443"],
        info: "Caddy terminates HTTPS. Port 443 is the only public port; everything else stays on private networks." },
      { id: "signin", x: 300, y: 196, w: 190, h: 52, lines: ["Sign-in", "email + Google"],
        info: "Sign-in with fastapi-users, by email or Google. Anonymous callers get 401 on every private route." },
      { id: "guards", x: 300, y: 276, w: 190, h: 52, lines: ["Guards", "CSP, rate limits, AI quota"],
        info: "Security headers (CSP), rate limits (429 when exceeded) and the daily AI allowance." },
      { id: "orch", x: 215, y: 360, w: 170, h: 56, lines: ["Orchestrator", "chat intents, handlers"],
        info: "The chat's brain: it finds the question's intent and runs our deterministic handler. ALFA is asked by default, over a WebSocket." },
      { id: "hub", x: 405, y: 360, w: 170, h: 56, lines: ["Hub", "pages, verdict, funds"],
        info: "Builds the stock pages: prices, the verdict, mutual funds. It runs the engines and draws the forecast layers." },
      { id: "gen", x: 22, y: 338, w: 156, h: 74, kind: "model", lines: ["Grounded generator", "+ guards", "+ confidence cut"],
        info: "Reached only by the orchestrator, over a WebSocket. ALFA's generator v2 (frozen weights) reads the evidence and writes a price answer. It is served only if the figure, other-share and trend-word guards and the confidence cut pass." },
      { id: "flog", x: 22, y: 455, w: 156, h: 70, kind: "model", lines: ["Feedback log", "→ refit the cut"],
        info: "Every judged answer is appended here. Learning refits the confidence cut from judged outcomes; the weights are never retrained." },
      { id: "adv", x: 22, y: 625, w: 132, h: 72, lines: ["Advisory", "engines +", "fusion"],
        info: "Technical, fundamental, risk and pattern engines; their evidence is fused into reasons for and against." },
      { id: "mom", x: 164, y: 625, w: 132, h: 72, lines: ["NSE momentum", "signal"],
        info: "The momentum rank decides the verdict, the stop-loss and the next review date. It is the one signal with a measured edge on NSE." },
      { id: "oss", x: 306, y: 625, w: 132, h: 72, lines: ["Open-source", "models"],
        info: "Chronos-2 and Kronos (forecasts), Phi-4-mini (rewording and routing help) and bge-small (the router's embeddings)." },
      { id: "ours", x: 448, y: 625, w: 132, h: 72, kind: "model", lines: ["Our NumPy", "models"],
        info: "Built on the team's own NumPy deep-learning library: the return generator (the forecast fan) and the path GRU." },
      { id: "src", x: 40, y: 780, w: 160, h: 75, kind: "store", lines: ["Yahoo, NSE,", "AMFI, RSS"],
        info: "Market data: prices and fundamentals (Yahoo, NSE), mutual funds (AMFI) and news (RSS feeds)." },
      { id: "sql", x: 220, y: 780, w: 160, h: 75, kind: "store", lines: ["SQLite", "accounts, portfolios"],
        info: "Accounts and portfolios." },
      { id: "wts", x: 400, y: 780, w: 160, h: 75, kind: "store", lines: ["Weights +", "test records"],
        info: "Every model's weights, kept with its own test record, so each figure shown can be traced to a measurement." }],
    edges: [
      { from: "investor", to: "caddy" }, { from: "caddy", to: "signin" }, { from: "signin", to: "guards" },
      { from: "guards", to: "orch" }, { from: "guards", to: "hub" },
      { from: "orch", to: "gen" }, { from: "gen", to: "flog", both: true },
      { from: "orch", to: "adv", via: [[300, 570], [60, 570]] },
      { from: "hub", to: "adv", via: [[490, 582], [100, 582]] }, { from: "hub", to: "mom", via: [[490, 582], [230, 582]] },
      { from: "hub", to: "oss", via: [[490, 582], [372, 582]] }, { from: "hub", to: "ours", via: [[490, 582], [514, 582]] },
      { from: "adv", to: "src" }, { from: "mom", to: "src" }, { from: "oss", to: "wts" }, { from: "ours", to: "wts" },
      { from: "hub", to: "sql", dashed: true, label: "read/write", labelAt: 0.12, via: [[594, 388], [594, 866], [300, 866]] }],
    scenarios: [
      { name: "Open a stock page", steps: [
        ["investor", "You open a stock page on your phone or browser."],
        ["caddy", "Caddy receives the request over HTTPS, on the only public port, 443."],
        ["signin", "The server checks your session: you signed in by email or Google."],
        ["guards", "Guards apply the security headers, the rate limit and the daily AI allowance."],
        ["hub", "The hub builds the page."],
        ["adv mom", "The engines fuse their evidence into reasons for and against; the momentum rank decides the verdict, the stop-loss and the next review date."],
        ["oss ours", "The forecast layers are drawn: ALFA's fan, the GRU's paths, Chronos and Kronos, each with its tested record."],
        ["src wts sql", "All of it is read from the market data, the weights with their test records, and your account."]] },
      { name: "Ask the chat", steps: [
        ["investor", "You type a question in the chat."],
        ["caddy signin guards", "It passes HTTPS, the session check and the guards, as every request does."],
        ["orch", "The orchestrator finds the intent and runs our deterministic handler."],
        ["adv", "The handler computes its answer from the engines' evidence."],
        ["gen", "ALFA is asked by default, over a WebSocket to the agent on its private network. It answers only if its guards and confidence cut pass."],
        ["flog", "Every judged answer is logged; only the cut can change, never the weights."],
        ["investor", "You see both replies: ALFA's first when it speaks, ours leading when it holds back."]] }]
  };

  D.control_flow = {
    height: 905, width: 700,
    nodes: [
      { id: "req", x: 30, y: 10, w: 150, h: 52, kind: "actor", lines: ["Browser", "request"], info: "A page load or a chat message from the browser." },
      { id: "caddy", x: 215, y: 10, w: 150, h: 52, lines: ["Caddy", "HTTPS"], info: "HTTPS is terminated by Caddy, the only public entry." },
      { id: "pub", x: 400, y: 0, w: 185, h: 72, kind: "decision", lines: ["Public path?"], info: "Public pages (for example the sign-in page) go straight to the response." },
      { id: "sess", x: 190, y: 100, w: 210, h: 76, kind: "decision", lines: ["Valid session?"], info: "Every private route needs a signed-in session." },
      { id: "r401", x: 440, y: 112, w: 140, h: 52, kind: "stop", lines: ["401, sign in"], info: "Anonymous callers are refused with 401 and asked to sign in." },
      { id: "rate", x: 190, y: 205, w: 210, h: 76, kind: "decision", lines: ["Under rate limit?"], info: "Each user has a request rate limit." },
      { id: "r429", x: 440, y: 217, w: 140, h: 52, kind: "stop", lines: ["429"], info: "Over the limit: 429, too many requests." },
      { id: "kind", x: 180, y: 310, w: 230, h: 82, kind: "decision", lines: ["Page, chat", "or ALFA?"], info: "The request is a stock page, a chat question, or a question for ALFA." },
      { id: "hubn", x: 440, y: 430, w: 240, h: 60, lines: ["Hub: prices,", "engines, fusion"], info: "The hub loads cached prices, runs the engines and fuses their evidence into reasons for and against." },
      { id: "momn", x: 430, y: 540, w: 125, h: 74, lines: ["Momentum", "rank, verdict,", "stop"], info: "The momentum rank decides the verdict, the stop-loss and the next review date." },
      { id: "fans", x: 565, y: 540, w: 125, h: 74, lines: ["Forecast fans", "ALFA, GRU,", "Chronos"], info: "The forecast layers (ALFA's fan, the GRU's paths, Chronos and Kronos) are drawn with their records." },
      { id: "intent", x: 190, y: 430, w: 210, h: 60, lines: ["Deterministic intent", "+ our handler"], info: "Chat questions go first to our deterministic handlers." },
      { id: "has", x: 200, y: 520, w: 190, h: 76, kind: "decision", lines: ["Has an answer?"], info: "Did one of our handlers answer it?" },
      { id: "allow", x: 20, y: 620, w: 190, h: 76, kind: "decision", lines: ["Allowance left?"], info: "A small language model may be used only within the daily AI allowance." },
      { id: "lm", x: 20, y: 730, w: 190, h: 60, lines: ["LM picks one of", "our handler labels"], info: "The language model may only pick a handler label; it does not write the answer." },
      { id: "ours", x: 235, y: 730, w: 165, h: 60, kind: "ours", lines: ["Our handler's", "reply"], info: "Our tested, deterministic reply." },
      { id: "alfa", x: 20, y: 830, w: 190, h: 60, kind: "model", lines: ["ALFA agent:", "the answer path"], info: "The ALFA agent's answer path (see the answer path diagram)." },
      { id: "both", x: 230, y: 830, w: 200, h: 60, lines: ["Both replies:", "ALFA's first if it speaks"], info: "The app shows both replies: ALFA's first when it speaks; ours leads when ALFA holds back." },
      { id: "resp", x: 500, y: 830, w: 160, h: 60, kind: "actor", lines: ["Response", "+ headers"], info: "The response, with its security headers." }],
    edges: [
      { from: "req", to: "caddy" }, { from: "caddy", to: "pub" },
      { from: "pub", to: "sess", label: "no" }, { from: "pub", to: "resp", label: "yes", via: [[695, 36], [695, 800], [620, 800]] },
      { from: "sess", to: "r401", label: "no" }, { from: "sess", to: "rate", label: "yes" },
      { from: "rate", to: "r429", label: "no" }, { from: "rate", to: "kind", label: "yes" },
      { from: "kind", to: "hubn", label: "page" }, { from: "kind", to: "intent", label: "chat" },
      { from: "kind", to: "alfa", label: "ALFA (if on)", via: [[10, 351], [10, 860]] },
      { from: "hubn", to: "momn" }, { from: "hubn", to: "fans" }, { from: "momn", to: "resp" }, { from: "fans", to: "resp" },
      { from: "intent", to: "has" }, { from: "has", to: "ours", label: "yes" }, { from: "has", to: "allow", label: "no" },
      { from: "allow", to: "lm", label: "yes" }, { from: "allow", to: "ours", label: "no" },
      { from: "lm", to: "ours", label: "its handler", labelDy: 42 }, { from: "lm", to: "alfa", label: "none fits" },
      { from: "ours", to: "both" }, { from: "alfa", to: "both" }, { from: "both", to: "resp" }],
    scenarios: [
      { name: "A stock page", steps: [["req", "You open a stock page."], ["caddy", "Caddy terminates HTTPS."], ["pub", "Not a public path…"],
        ["sess", "…so the session is checked: you are signed in."], ["rate", "You are under the rate limit."], ["kind", "It is a page request."],
        ["hubn", "The hub loads prices, runs the engines and fuses the evidence."], ["momn fans", "In parallel, the momentum rank sets the verdict, stop-loss and review date, and the forecast fans are drawn with their records."], ["resp", "The page is sent with its headers."]] },
      { name: "Chat: our handler answers", steps: [["req caddy pub", "A chat question arrives over HTTPS; it is not a public path."], ["sess rate", "Session and rate limit pass."],
        ["kind", "It is a chat question."], ["intent", "Our deterministic intent finds a handler."], ["has", "The handler has an answer."],
        ["ours", "Our tested reply is ready."], ["both", "Shown with ALFA's reply, if ALFA speaks."], ["resp", "Sent."]] },
      { name: "Chat: no handler fits", steps: [["req caddy pub sess rate", "The question passes HTTPS, the session and the rate limit."],
        ["kind intent", "Our intent rules try it."], ["has", "No handler has an answer."], ["allow", "There is AI allowance left today."],
        ["lm", "The language model picks a handler label, and none fits."], ["alfa", "So the ALFA agent's answer path takes it."],
        ["both", "ALFA's reply is shown, or ours leads if ALFA holds back."], ["resp", "Sent."]] },
      { name: "Not signed in", steps: [["req caddy", "A request arrives over HTTPS."], ["pub", "It is not a public path."], ["sess", "There is no valid session."], ["r401", "401: please sign in."]] },
      { name: "Too many requests", steps: [["req caddy pub sess", "A signed-in request arrives."], ["rate", "It is over the rate limit."], ["r429", "429: too many requests."]] }]
  };

  D.answer_path = {
    height: 672,
    nodes: [
      { id: "q", x: 225, y: 10, w: 150, h: 46, kind: "actor", lines: ["Question"], info: "A question typed in the chat." },
      { id: "share", x: 25, y: 85, w: 255, h: 70, lines: ["Find the share", "NSE lists, or the chat's", "share for a follow-up"],
        info: "The share is found in NSE's own lists by symbol or name (2,635 main-board shares), or kept from the chat for a follow-up. A stale price file is fetched again." },
      { id: "router", x: 320, y: 85, w: 255, h: 70, lines: ["Router", "bge-small + margin gate;", "two-part questions split"],
        info: "The router (bge-small; 418 examples, 133 of them facts, with the team's 255 short templates) places the question, or refuses it below its margin. A two-part question is answered part by part." },
      { id: "dated", x: 20, y: 215, w: 170, h: 60, lines: ["Dated sources", "news, filings"], info: "Questions about recent news read dated sources." },
      { id: "gen", x: 215, y: 215, w: 170, h: 60, kind: "model", lines: ["ALFA generator v2", "frozen weights"], info: "A price question goes to ALFA's generator v2, with frozen weights, which reads the evidence." },
      { id: "facts", x: 410, y: 215, w: 170, h: 60, kind: "ours", lines: ["Facts reply", "by our code"], info: "A facts question gets our code's reply from all of the share's facts, with source, date and plain meanings." },
      { id: "writer", x: 20, y: 330, w: 170, h: 76, lines: ["Writer (Phi-4-mini)", "rewords; served only", "if checks pass"], info: "The writer only rewords. Its words are served only if the entailment (NLI) and added-claim checks pass; otherwise our plain words are." },
      { id: "guards", x: 215, y: 330, w: 170, h: 76, lines: ["Guards", "figure, other share,", "trend words; cut"], info: "ALFA's answer must pass the figure guard, the other-share guard, the trend-word guard and the confidence cut (0.799)." },
      { id: "refusal", x: 20, y: 470, w: 130, h: 56, kind: "stop", lines: ["Named", "refusal"], info: "A refusal that names the check that stopped the answer." },
      { id: "alfaans", x: 165, y: 470, w: 130, h: 56, kind: "model", lines: ["ALFA's", "answer"], info: "ALFA's own answer, served because every guard passed." },
      { id: "ourprice", x: 310, y: 470, w: 140, h: 56, kind: "ours", lines: ["Our code's", "price sentence"], info: "If ALFA's answer fails a guard, our code's price sentence is served: every figure is copied from the evidence." },
      { id: "refit", x: 462, y: 470, w: 128, h: 56, kind: "model", lines: ["Refit the cut", "from outcomes"], info: "The learning loop refits the confidence cut from judged outcomes. Only it can change what is served, and only through the evaluation gate." },
      { id: "handlers", x: 15, y: 592, w: 155, h: 60, kind: "ours", lines: ["The chat's tested", "reply (handlers)"], info: "Our handlers' tested reply." },
      { id: "both", x: 190, y: 592, w: 235, h: 60, lines: ["Both replies", "ALFA's first when it speaks"], info: "The app shows both replies: ALFA's first when it speaks; when it holds back, our tested reply leads and ALFA's bubble says why." },
      { id: "flog", x: 450, y: 585, w: 135, h: 72, kind: "store", lines: ["Feedback", "log"], info: "Every judged answer is appended to the feedback log." }],
    edges: [
      { from: "q", to: "share" }, { from: "share", to: "router" },
      { from: "share", to: "dated", label: "no share" }, { from: "router", to: "dated", label: "news / unsure" },
      { from: "router", to: "gen", label: "price" }, { from: "router", to: "facts", label: "facts" },
      { from: "dated", to: "writer" }, { from: "dated", to: "refusal", label: "nothing found", via: [[202, 300], [202, 445], [40, 445]] },
      { from: "gen", to: "guards" }, { from: "guards", to: "alfaans", label: "pass" }, { from: "guards", to: "ourprice", label: "fail" },
      { from: "guards", to: "refusal", label: "fail, none of ours" },
      { from: "writer", to: "both", via: [[8, 368], [8, 576], [250, 576]] },
      { from: "refusal", to: "both" }, { from: "alfaans", to: "both" }, { from: "ourprice", to: "both" },
      { from: "facts", to: "both", via: [[596, 245], [596, 566], [400, 566]] },
      { from: "handlers", to: "both" }, { from: "both", to: "flog" }, { from: "flog", to: "refit" },
      { from: "refit", to: "guards", dashed: true }],
    scenarios: [
      { name: "Price question, ALFA passes", steps: [["q", "\"How is TCS doing this week?\""], ["share", "TCS is found in NSE's lists."],
        ["router", "The router places it as a price question."], ["gen", "ALFA's generator v2 reads the evidence and writes an answer."],
        ["guards", "Every guard and the confidence cut pass."], ["alfaans", "ALFA's answer is served."], ["both", "It is shown first, beside our tested reply."], ["flog", "The judged answer goes to the feedback log."]] },
      { name: "Price question, a guard fails", steps: [["q share router", "A price question is placed."], ["gen", "ALFA writes an answer."],
        ["guards", "A guard fails, for example a figure not in the evidence."], ["ourprice", "Our code's price sentence, copied from the evidence, is served instead."], ["both", "Our reply leads; ALFA's bubble says why it held back."]] },
      { name: "Facts question", steps: [["q share", "\"What is Infosys's P/E?\""], ["router", "The router places it as a facts question."], ["facts", "Our code writes the reply from all of the share's facts, with source and date."], ["both", "Shown."]] },
      { name: "News question", steps: [["q share router", "\"Any news on Reliance?\""], ["dated", "Dated news and filings are read."], ["writer", "The writer rewords them; its words are served only if the checks pass."], ["both", "Shown."]] },
      { name: "The learning loop", steps: [["both", "An answer is served."], ["flog", "Its judged outcome is logged."], ["refit", "The cut is refitted from outcomes."], ["guards", "The new cut applies to the next answers; the weights never change."]] }]
  };

  D.deployment = {
    height: 660,
    groups: [
      { x: 10, y: 95, w: 452, h: 548, label: "Cloud VM: Ubuntu + Docker Compose", tone: "server" },
      { x: 220, y: 130, w: 228, h: 212, label: "network: edge", tone: "plain" },
      { x: 25, y: 380, w: 423, h: 122, label: "network: agentnet", tone: "agent" }],
    nodes: [
      { id: "browser", x: 210, y: 10, w: 180, h: 52, kind: "actor", lines: ["Browser / phone"], info: "The investor's browser or phone." },
      { id: "caddy", x: 240, y: 165, w: 188, h: 60, lines: ["caddy", ":443, automatic TLS"], info: "Caddy, the only public port (443); it obtains the HTTPS certificate itself (ACME)." },
      { id: "app", x: 240, y: 262, w: 188, h: 64, lines: ["app", "StockIntel, GRU, fans"], info: "The StockIntel app, with the path GRU and the forecast fans." },
      { id: "agent", x: 40, y: 420, w: 120, h: 62, kind: "model", lines: ["agent", "ALFA"], info: "The ALFA agent, on its own private network (agentnet); the app reaches it over a WebSocket." },
      { id: "news", x: 175, y: 420, w: 120, h: 62, lines: ["news", "every 30 min"], info: "A worker that refreshes the news every 30 minutes." },
      { id: "prices", x: 310, y: 420, w: 120, h: 62, lines: ["prices", "daily"], info: "A worker that refreshes the prices daily." },
      { id: "vol", x: 155, y: 545, w: 170, h: 78, kind: "store", lines: ["volume:", "data"], info: "One shared data volume, read and written by the services." },
      { id: "hf", x: 475, y: 255, w: 115, h: 92, kind: "store", lines: ["Hugging Face", "models +", "backup"], info: "The models, and a backup, are kept on Hugging Face." },
      { id: "space", x: 475, y: 395, w: 115, h: 92, lines: ["ZeroGPU", "Space", "LM + GPU models"], info: "From the report's text, not drawn in its figure: the language model and the GPU models run on a ZeroGPU Space." }],
    edges: [
      { from: "browser", to: "caddy", label: "HTTPS", labelAt: 0.14 }, { from: "caddy", to: "app" }, { from: "app", to: "agent", label: "WebSocket" },
      { from: "agent", to: "vol" }, { from: "news", to: "vol" }, { from: "prices", to: "vol" },
      { from: "app", to: "vol", via: [[452, 294], [452, 584]] },
      { from: "app", to: "hf", dashed: true }],
    scenarios: [
      { name: "A visit", steps: [["browser", "A browser connects over HTTPS."], ["caddy", "Caddy, on port 443, is the only door in."], ["app", "The app builds the page."],
        ["agent", "For chat, the app asks ALFA over the private agentnet."], ["vol", "Everything reads the shared data volume."]] },
      { name: "Background workers", steps: [["news", "Every 30 minutes, the news worker refreshes the news."], ["prices", "Daily, the prices worker refreshes the prices."], ["vol", "Both write to the shared data volume."]] },
      { name: "Models off the VM", steps: [["app", "Some models do not run on the VM."], ["space", "The report's text adds that the language model and the GPU models run on a ZeroGPU Space."], ["hf", "Model files and the backup live on Hugging Face."]] }]
  };

  D.dataflow = {
    height: 780,
    nodes: [
      { id: "ext", x: 30, y: 10, w: 260, h: 74, kind: "ext", lines: ["External sources", "Yahoo, NSE, AMFI, SEC,", "Fed, Stack Exchange, RSS"], info: "The sources the collector and the live services read." },
      { id: "collect", x: 30, y: 120, w: 260, h: 60, lines: ["1. Collect", "robots.txt honoured"], info: "The collector honours robots.txt; it gathered 177,358 files." },
      { id: "corpus", x: 80, y: 215, w: 160, h: 72, kind: "store", lines: ["Corpus and", "price store"], info: "The collected text corpus and the price store." },
      { id: "clean", x: 30, y: 322, w: 260, h: 56, lines: ["2. Clean and", "split by date"], info: "Rows are cleaned and split by date, so no test row comes from before its training rows." },
      { id: "train", x: 320, y: 322, w: 260, h: 56, lines: ["3. Train and score", "vs baselines, same rows"], info: "Each model is scored against simple baselines on identical rows." },
      { id: "gate", x: 320, y: 416, w: 260, h: 56, lines: ["4. Promotion gate", "> 1 standard error"], info: "A model is promoted only if it beats the served model, and its simple baseline, by more than one standard error." },
      { id: "arts", x: 370, y: 506, w: 160, h: 72, kind: "store", lines: ["Artifacts +", "registry"], info: "Promoted weights and the registry that records which are served." },
      { id: "serve", x: 320, y: 615, w: 260, h: 60, lines: ["5. Serve", "point-in-time, guarded"], info: "Models serve with only the data known at that time, behind the guards." },
      { id: "investor", x: 345, y: 715, w: 210, h: 52, kind: "actor", lines: ["Investor"], info: "The investor gets an answer or a named refusal, and can give a verdict." },
      { id: "flog", x: 40, y: 520, w: 200, h: 72, kind: "store", lines: ["Feedback log", "append-only"], info: "Every judged answer is appended; nothing is overwritten." },
      { id: "learn", x: 40, y: 630, w: 200, h: 56, lines: ["6. Learn from", "feedback"], info: "Learning refits the confidence cut and the temperature, never the weights." }],
    edges: [
      { from: "ext", to: "collect" }, { from: "collect", to: "corpus" }, { from: "corpus", to: "clean" }, { from: "clean", to: "train" },
      { from: "train", to: "gate" }, { from: "gate", to: "arts" }, { from: "arts", to: "serve" },
      { from: "serve", to: "investor", label: "answer or refusal" }, { from: "serve", to: "flog" }, { from: "flog", to: "learn" },
      { from: "learn", to: "serve", dashed: true, label: "refit cut, temperature", labelDy: 40, via: [[280, 657]] },
      { from: "investor", to: "learn", label: "verdicts", via: [[140, 741]] }],
    scenarios: [
      { name: "The six steps", steps: [["ext collect", "1. The collector gathers the sources, honouring robots.txt."], ["corpus", "They land in the corpus and the price store."],
        ["clean", "2. Rows are cleaned and split by date."], ["train", "3. Models are trained and scored against baselines on the same rows."],
        ["gate", "4. Only a model that beats the served model, and its simple baseline, by more than one standard error is promoted."], ["arts", "It is recorded in the registry."],
        ["serve", "5. It serves point-in-time, behind the guards."], ["investor", "The investor gets an answer or a named refusal."],
        ["flog", "Judged answers are appended to the feedback log."], ["learn", "6. Learning refits the cut and the temperature, never the weights."]] }]
  };

  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function center(n) { return [n.x + n.w / 2, n.y + n.h / 2]; }
  // Where the line from the node's centre towards (tx, ty) leaves the node's outline.
  function border(n, tx, ty) {
    var c = center(n), dx = tx - c[0], dy = ty - c[1];
    if (!dx && !dy) return c;
    var t = n.kind === "decision" ? 1 / (Math.abs(dx) / (n.w / 2) + Math.abs(dy) / (n.h / 2))
                                  : Math.min(Math.abs((n.w / 2) / (dx || 1e-9)), Math.abs((n.h / 2) / (dy || 1e-9)));
    return [c[0] + dx * t, c[1] + dy * t];
  }
  function shape(n, g) {
    if (n.kind === "decision") {
      var c = center(n);
      el("polygon", { points: [c[0], n.y, n.x + n.w, c[1], c[0], n.y + n.h, n.x, c[1]].join(" "), "class": "shape" }, g);
    } else if (n.kind === "store") {
      var r = 9;
      el("path", { d: "M" + n.x + "," + (n.y + r) + " a" + n.w / 2 + "," + r + " 0 0,1 " + n.w + ",0 v" + (n.h - 2 * r) +
                      " a" + n.w / 2 + "," + r + " 0 0,1 " + -n.w + ",0 z", "class": "shape" }, g);
      el("path", { d: "M" + n.x + "," + (n.y + r) + " a" + n.w / 2 + "," + r + " 0 0,0 " + n.w + ",0", "class": "shape-line" }, g);
    } else {
      el("rect", { x: n.x, y: n.y, width: n.w, height: n.h, rx: n.kind === "actor" ? n.h / 2 : 12, "class": "shape" }, g);
    }
  }

  function render(host, name) {
    var d = D[name];
    if (!d) return;
    var W = d.width || WIDTH;
    var byId = {};
    d.nodes.forEach(function (n) { byId[n.id] = n; });
    var wrap = document.createElement("div"); wrap.className = "dg-svg";
    var svg = el("svg", { viewBox: "0 0 " + W + " " + d.height, role: "img", "aria-label": "Interactive diagram" });
    var defs = el("defs", {}, svg);
    ["", "-on"].forEach(function (s) {
      var m = el("marker", { id: name + "-arrow" + s, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0,0 L10,5 L0,10 z", "class": "arrow" + s }, m);
    });
    (d.groups || []).forEach(function (gr) {
      el("rect", { x: gr.x, y: gr.y, width: gr.w, height: gr.h, rx: 14, "class": "group tone-" + gr.tone }, svg);
      el("text", { x: gr.x + gr.w / 2, y: gr.y + 18, "class": "group-label" }, svg).textContent = gr.label;
    });
    var edgeEls = d.edges.map(function (e) {
      var a = byId[e.from], b = byId[e.to], pts = [], via = e.via || [];
      var first = via.length ? via[0] : center(b), last = via.length ? via[via.length - 1] : center(a);
      pts.push(border(a, first[0], first[1]));
      via.forEach(function (p) { pts.push(p); });
      pts.push(border(b, last[0], last[1]));
      var g = el("g", { "class": "edge" + (e.dashed ? " dashed" : "") }, svg);
      var attrs = { points: pts.map(function (p) { return p.join(","); }).join(" "), "marker-end": "url(#" + name + "-arrow)" };
      if (e.both) attrs["marker-start"] = "url(#" + name + "-arrow)";
      var line = el("polyline", attrs, g);
      if (e.label) {
        // On the longest segment, at e.labelAt of its length; lifted above a segment too short to hold it, and kept
        // inside the drawing so a label beside the frame is not cut off
        var best = 0, mid = pts[0], at = e.labelAt || 0.5, width = e.label.length * 6.6 + 10;
        for (var i = 1; i < pts.length; i++) {
          var len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          if (len > best) { best = len; mid = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * at, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * at]; }
        }
        var lift = e.labelDy !== undefined ? e.labelDy : best < width + 16 ? -12 : 0;
        var x = Math.min(Math.max(mid[0], width / 2 + 2), (d.width || WIDTH) - width / 2 - 2);
        el("text", { x: x, y: mid[1] + 4 + lift, "class": "edge-label" }, g).textContent = e.label;
      }
      return { g: g, line: line, e: e };
    });
    var nodeEls = {};
    d.nodes.forEach(function (n) {
      var g = el("g", { "class": "node kind-" + (n.kind || "box"), tabindex: 0, role: "button", "aria-label": n.lines.join(" ") }, svg);
      shape(n, g);
      var c = center(n), lh = 18, top = c[1] - (n.lines.length - 1) * lh / 2 + 5;
      n.lines.forEach(function (line, i) {
        el("text", { x: c[0], y: top + i * lh, "class": i ? "sub" : "main" }, g).textContent = line;
      });
      g.addEventListener("click", function () { show(n); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); show(n); } });
      nodeEls[n.id] = g;
    });
    wrap.appendChild(svg);

    var panel = document.createElement("div"); panel.className = "dg-panel";
    var bar = document.createElement("div"); bar.className = "dg-scenarios";
    var info = document.createElement("div"); info.className = "dg-info"; info.setAttribute("aria-live", "polite");
    info.innerHTML = "<strong>Tap any box</strong> to see what it does, or pick a scenario to play it step by step.";
    var steps = document.createElement("div"); steps.className = "dg-steps"; steps.hidden = true;
    var back = button("← Back"), play = button("▶ Play"), next = button("Next →"), stop = button("✕");
    var zoom = button("⤢ Zoom"); zoom.className = "dg-zoom"; zoom.setAttribute("aria-pressed", "false");
    zoom.onclick = function () { var on = wrap.classList.toggle("zoomed"); zoom.setAttribute("aria-pressed", on); zoom.textContent = on ? "⤡ Fit" : "⤢ Zoom"; };
    var label = document.createElement("span"); label.className = "dg-step";
    [back, play, next, label, stop].forEach(function (b) { steps.appendChild(b); });
    panel.appendChild(bar); panel.appendChild(steps); panel.appendChild(info);

    var current = null, index = 0, timer = null;
    function button(text) { var b = document.createElement("button"); b.type = "button"; b.textContent = text; return b; }
    function clear() {
      Object.keys(nodeEls).forEach(function (k) { nodeEls[k].classList.remove("on", "seen"); });
      edgeEls.forEach(function (x) { x.g.classList.remove("on"); x.line.setAttribute("marker-end", "url(#" + name + "-arrow)"); });
    }
    function show(n) {
      halt();
      svg.classList.remove("playing"); clear(); nodeEls[n.id].classList.add("on");
      info.innerHTML = "<strong>" + n.lines.join(" ") + "</strong><p>" + n.info + "</p>";
    }
    function paint() {
      var s = current.steps, ids = {}, seen = {};
      clear(); svg.classList.add("playing");
      for (var i = 0; i <= index; i++) s[i][0].split(" ").forEach(function (id) { seen[id] = true; });
      s[index][0].split(" ").forEach(function (id) { ids[id] = true; });
      Object.keys(seen).forEach(function (id) { nodeEls[id].classList.add(ids[id] ? "on" : "seen"); });
      edgeEls.forEach(function (x) {
        if (seen[x.e.from] && seen[x.e.to]) { x.g.classList.add("on"); x.line.setAttribute("marker-end", "url(#" + name + "-arrow-on)"); }
      });
      label.textContent = "Step " + (index + 1) + " of " + s.length;
      info.innerHTML = "<strong>" + current.name + "</strong><p>" + s[index][1] + "</p>";
      back.disabled = index === 0; next.disabled = index === s.length - 1;
    }
    function halt() { if (timer) { clearInterval(timer); timer = null; } play.textContent = "▶ Play"; }
    function start(sc) { halt(); current = sc; index = 0; steps.hidden = false; paint(); }
    back.onclick = function () { halt(); if (index > 0) { index--; paint(); } };
    next.onclick = function () { halt(); if (index < current.steps.length - 1) { index++; paint(); } };
    play.onclick = function () {
      if (timer) { halt(); return; }
      if (index >= current.steps.length - 1) { index = 0; paint(); }
      play.textContent = "❚❚ Pause";
      timer = setInterval(function () { if (index < current.steps.length - 1) { index++; paint(); } else halt(); }, 2200);
    };
    stop.onclick = function () { halt(); steps.hidden = true; svg.classList.remove("playing"); clear();
      info.innerHTML = "<strong>Tap any box</strong> to see what it does, or pick a scenario to play it step by step."; };
    d.scenarios.forEach(function (sc) {
      var b = button("▶ " + sc.name); b.className = "dg-scenario";
      b.onclick = function () { start(sc); play.onclick(); };
      bar.appendChild(b);
    });
    bar.appendChild(zoom);
    host.appendChild(wrap); host.appendChild(panel);
  }

  document.querySelectorAll(".diagram[data-diagram]").forEach(function (host) { render(host, host.dataset.diagram); });
})();
