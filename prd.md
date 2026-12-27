# Product Requirements Document: Amazon Price Drop Tracker

**Project:** Price Notifier  
**Audience:** Beginner portfolio project (learn every piece you build)  
**Status:** Phases 1–4 specified; later ideas out of scope  
**Owner:** Aryan

---

## 1. Problem

Shoppers watch Amazon product pages and hope the price falls. Checking by hand is easy to forget. This app watches a product for you and emails you once when the price is at or below a target you set.

This is a learning and portfolio project, not a commercial scraper. Amazon may block automated requests; the app is designed so you can still demo it without hitting Amazon.

---

## 2. What it does

A user enters:

- their email
- an Amazon product link (or a practice product link while learning and demoing)
- a target price

The app checks the price on a schedule (every 6 hours) and sends **one** email when the current price is **at or below** the target. After that email, it stops checking that watch.

---

## 3. Goals

- Understand the full path: HTML scrape → database → email → JSON API → website form → scheduler → tests.
- Keep the scraper **store-agnostic** so another store can be added later without rewriting the app.
- Never hardcode or commit secrets.
- Stay honest about Amazon: low request rate, no CAPTCHA bypass, practice page for tests and demos.

**Non-goals (later, not now):**

- Price history charts
- Phone Share menu
- Browser extension
- Flipkart, Blinkit, or other stores in the first versions

---

## 4. Users and scope

| Phase | Who can use it |
| --- | --- |
| 1–3 | You (developer). Website lists watches by email with no login. |
| 4 | Other people only after email verification, unsubscribe, URL checks, rate limiting, and deploy notes. |

**Assumptions (defaults if not overridden):**

- Marketplace: **amazon.in**, prices in **INR**
- Product list: user types an email and sees that email’s watches
- Notify **once**, then `status = notified`
- Check interval: **6 hours**, one product at a time, short delay between items
- Deploy: one **always-on** process (SQLite + scheduler are not for serverless)

---

## 5. Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | TypeScript, HTML, CSS, Vite (**no React**) |
| Backend | Python, Flask |
| Scraping | `requests`, BeautifulSoup |
| Database | SQLite |
| Email | `smtplib` + Gmail **app password** |
| Scheduling | APScheduler |
| Secrets | `.env` + `python-dotenv` |
| Tests | pytest |

---

## 6. Functional requirements

### 6.1 Core (Phase 1)

- Load config from environment variables; never from source code.
- Scrape **title** and **price** from a **local practice product page**.
- Store watches in SQLite.
- Send a plaintext email when price ≤ target.
- A CLI/script can run **one check cycle** without the website or scheduler.
- A second check of an already-notified watch must **not** send another email.

### 6.2 Website (Phase 2)

- Form: email, product URL, target price.
- API creates a watch and can list watches for an email.
- Same page can look up watches by email and show title, last price, target, and status.
- Frontend talks to Flask with JSON. Vite proxies `/api` in development.

### 6.3 Reliability (Phase 3)

- APScheduler runs checks every 6 hours (interval configurable via env).
- Scrape failures (timeout, HTTP error, missing price, captcha-like page) are stored as `last_error`. The process must not crash. No email on failure.
- Optional Amazon.in scraper behind `ENABLE_AMAZON_SCRAPE` (default **false**).
- Tests use saved HTML fixtures. **CI never hits live Amazon.**

### 6.4 Before other users (Phase 4)

- Email verification: a watch stays pending until the user clicks a token link.
- Unsubscribe link in every alert; honor it in the checker.
- Allowlist product URLs; block SSRF (`file://`, private IPs, unknown hosts).
- Rate-limit watch creation.
- Document that “list by email” is **not** real auth.
- Deploy as a single always-on service with env secrets and a persistent SQLite file.

---

## 7. Non-functional requirements

- **Request rate:** 6-hour job, 3–8 seconds between products, cap (e.g. 20 watches) per cycle to start.
- **No CAPTCHA bypass**, no proxies/stealth browsers for this project.
- **Secrets:** `.env` gitignored; `.env.example` names variables only.
- **Beginner-readable** modules: scraper, db, emailer, checker, routes, frontend `fetch` kept separate.

---

## 8. Amazon scraping policy

Amazon HTML is not a public API. They may return a captcha, change selectors, or block an IP. Automated scraping can violate their terms.

**Project rules:**

- Develop, test, and demo on the **practice page** first.
- Amazon is opt-in via env flag.
- If the page looks blocked, record an error and wait for the **next scheduled run**. Do not retry in a tight loop.
- Fail closed: no parsed price → no email.

Portfolio framing: a store-agnostic watcher, proven on a fake store, with Amazon treated as unreliable.

---

## 9. Data

### `watches` (Phases 1–3)

- `id`, `email`, `product_url`, `store` (`practice` | `amazon`)
- `title`, `target_price`, `currency` (default INR)
- `last_price`, `status` (`watching` | `notified` | `error`)
- `notified_at`, `last_checked_at`, `last_error`, `created_at`
- Unique: `(email, product_url)`

### Phase 4

- `email_verifications` (hashed token, expiry)
- `unsubscribes`
- Watch confirmation / unsubscribe token fields; `pending` until verified

No price-history table in this PRD.

---

## 10. API (summary)

**Phases 2–3**

- `GET /api/health`
- `POST /api/watches` `{ email, product_url, target_price }`
- `GET /api/watches?email=`

**Phase 4**

- Create watch → `pending` + confirmation email
- `GET /api/verify?token=`
- Unsubscribe endpoint (token in the alert email)
- Rate limit on `POST /api/watches`

---

## 11. Success criteria

- Practice URL + target above the fixture price → **exactly one** email after check.
- Website can create a watch and list it by email.
- `pytest` passes with **no network** to Amazon.
- Turning Amazon on is a conscious env change; turning it off still demos the product.
- `.env` never appears in git.

---

## 12. Phases (build order)

1. **Core** — setup, practice scraper, email, database, price checker  
2. **Website** — Flask API, frontend form, product list  
3. **Reliability** — scheduling, error handling, Amazon links, tests  
4. **Before other users** — verification, unsubscribe, access control, URL validation, rate limiting, deployment  

Implementation detail (folder structure, step-by-step commits, likely problems) lives in the implementation plan, not in this PRD.
