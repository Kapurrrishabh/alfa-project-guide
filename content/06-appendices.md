# Code map and the libraries used

Reading time: 5 minutes

## APPENDIX A: PROJECT DIRECTORY STRUCTURE

The repository ([Table A.1](#tab-tree)) is one Python package (`backend`) with the ALFA models in `models/` (our NumPy framework), open-source add-ons in `models/external/`, the application in `api/`, `advisory/`, `user/` and `database/`, a framework-free `frontend/`, and deployment in `deploy/`.


<p class="caption" id="tab-tree"><strong>Table A.1.</strong> Project directory structure (one repository; rows after `backend/backend/` are inside it)</p>


| Folder | Contents |
|---|---|
| `frontend/` | Web app: app.js, app.css, pages, service worker, manifest, guide |
| `backend/pyproject.toml` | One package, backend; extras: dev, ml, cloud, collect, cas |
| `backend/tests/models/` | ALFA tests: gradients, import guard, agent, retrieval, faithfulness |
| `backend/tests/app/` | Application tests: accounts, quota, funds, signals, end-to-end gate |
| `backend/tests/ui/` | 212 Playwright browser tests with axe accessibility checks |
| `backend/backend/` | The Python package |
| `api/` | FastAPI app, accounts, hub, orchestrator, quota, agent server |
| `models/core/` | Autograd, layers (attention, encoder, decoder, GRU), AdamW, tokenizer |
| `models/networks/` | Generator, text tower, price heads, path GRU, return model, GARCH |
| `models/data/`, `learning/` | Datasets; feedback store, calibration, abstention, preference |
| `models/agent/`, `guardrails/` | Agent runtime (route, assemble, generate, screen); answer checks |
| `models/serving/` | What the app serves: ALFA fan, GRU line, price head, registry |
| `models/training/` | Every training and evaluation script |
| `models/external/` | Open-source models: bge-small, NLI gate, Chronos-2, Kronos, writer LMs |
| `models/artifacts/` | Weights and their own test records (not in git) |
| `advisory/` | Indicators, patterns, fundamentals, sentiment, signals, note, meanings |
| `knowledge_base/` | 76 lessons and the passage index the agent reads |
| `user/portfolio/` | Portfolio logic, broker importers, CAS reader, mutual funds |
| `database/` | SQLite stores, Yahoo, NSE and AMFI sources, live prices, corpus collector |
| `deploy/oracle/` | compose.yaml, Caddyfile, setup.sh, check_gate.sh |
| `docs/` | Architecture diagrams, design notes, research notes, IEEE paper |


## APPENDIX B: OPEN-SOURCE LIBRARIES, MODELS AND DATA USED


| Type | Used in this project |
|---|---|
| Libraries | NumPy, pandas, scikit-learn (baselines only), FastAPI, Uvicorn, Pydantic, fastapi-users, SQLAlchemy, aiosqlite, httpx, requests, websockets, curl_cffi, yfinance, feedparser, beautifulsoup4, pypdf, py7zr, openpyxl, defusedxml, casparser, PyTorch, einops, chronos-forecasting, sentence-transformers, Hugging Face Hub, gradio_client, anthropic (optional; off in the served app), pytest, Playwright, axe-core, Docker and Caddy. The web front end is plain HTML, CSS and JavaScript. |
| Pretrained add-ons | bge-small-en-v1.5 (routing, search), ms-marco-MiniLM-L-6-v2 (lesson re-ranking), nli-deberta-v3-small (faithfulness gate), Chronos-2-small and Kronos-small (fine-tuned by us on NSE), Phi-4-mini (rewording notes), HHEM-2.1-Open (evaluation only). |
| Data sources | Yahoo Finance, NSE, AMFI, mfapi.in, SEC EDGAR, the Federal Reserve, Stack Exchange, Wikipedia, OpenStax and permitted RSS newswires. |

