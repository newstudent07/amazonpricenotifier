# Implementation Plan: Price Notifier

This document defines the approved tech stack, development rules, and phased build plan for **Price Notifier** (see [prd.md](file:///c:/Users/codes/OneDrive/Desktop/price%20notifier/prd.md)).

---

## 1. Approved Tech Stack


| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | TypeScript, HTML, CSS, Vite | **No React** or other UI frameworks |
| Backend | Python, Flask | JSON API + serves built frontend in production |
| Scraping | `requests`, BeautifulSoup (`beautifulsoup4`) | Use Python's built-in `html.parser` |
| Database | SQLite | Python's built-in `sqlite3` (no ORM) |
| Email | `smtplib` + Gmail app password | Plaintext emails via Python's built-in `smtplib` |
| Scheduling | APScheduler | Background interval job (default 6 hours) |
| Secrets | `.env` + `python-dotenv` | `.env` gitignored; `.env.example` committed |
| Tests | `pytest` | Offline fixture-based tests; Flask `test_client()` |

---

## 2. Stack & Development Rules

1. **Strict stack adherence:** Use **only** the tech stack listed above (plus Python's standard library).
2. **Ask before adding dependencies:** If another tool, framework, or library seems needed (for example, an ORM, CSS framework, CORS package, rate-limiter package, or HTML parser), stop, explain why it is needed, and ask for approval before adding it.
3. **Beginner-readable modules:** Keep responsibilities separated (`scraper`, `db`, `emailer`, `checker`, `routes`, and frontend `fetch` helpers).
4. **No secrets in code:** Load all configuration and credentials from environment variables via `.env` / `python-dotenv`.
5. **No live Amazon in CI/tests:** Develop, test, and demo against the local practice product page and saved HTML fixtures. Amazon scraping stays disabled (`ENABLE_AMAZON_SCRAPE=false`) by default.
6. **Fail closed & no CAPTCHA bypass:** If scraping fails or looks blocked, record `last_error` and send no email. Never add CAPTCHA solvers, proxies, or stealth browsers.

---

## 3. Phased Build Plan

### Phase 1: Core (CLI & Practice Store)
- Project setup: Python virtual environment, `requirements.txt`, `.env.example`, `.gitignore`.
- Config loader using `python-dotenv`.
- SQLite schema and data access (`watches` table).
- Store-agnostic scraper interface + local practice product page fixture/scraper (`requests` + BeautifulSoup).
- Plaintext email sender (`smtplib` + Gmail app password).
- Price checker logic: checks `watching` items, sends **one** email when `price <= target_price`, marks `status = 'notified'` with `notified_at`.
- CLI/script entrypoint to run one check cycle on demand.

### Phase 2: Website (API & Frontend)
- Flask app with JSON endpoints:
  - `GET /api/health`
  - `POST /api/watches`
  - `GET /api/watches?email=`
- Vite + TypeScript + HTML + CSS frontend (proxying `/api` to Flask in dev):
  - Form for email, product URL, and target price.
  - Email lookup view showing title, last price, target price, and status.

### Phase 3: Reliability & Amazon Opt-In
- APScheduler integration running check cycles on a configurable interval (default 6 hours), with 3–8s delay between items and per-cycle cap.
- Graceful scrape error handling (timeouts, HTTP errors, missing price, CAPTCHA-like pages) recorded in `last_error` without crashing or emailing.
- Optional `amazon.in` scraper gated behind `ENABLE_AMAZON_SCRAPE` (default `false`).
- `pytest` suite covering scraper fixtures, checker idempotency, DB operations, and Flask API endpoints with zero live network calls.

### Phase 4: Before Other Users
- Email verification (`email_verifications` table with hashed tokens + expiry; `pending` status until verified via `GET /api/verify?token=`).
- Unsubscribe support (`unsubscribes` table + unsubscribe link in every alert email, honored by checker).
- Product URL allowlisting and SSRF protection (block `file://`, private IPs, and unknown hosts using stdlib `urllib.parse` / `ipaddress`).
- Rate limiting on `POST /api/watches`.
- Deployment documentation for a single always-on process with persistent SQLite storage and a note that email-based lookup is not authentication.
