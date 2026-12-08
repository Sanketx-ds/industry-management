# Overdesk — One desk, your whole business.

**Vertical:** Industry  
**Live Deployment:** `<https://overdesk.vercel.app>` *(replace with your imported Vercel URL)*

Overdesk is a browser-side business operations intelligence hub built for small businesses, institutes, and industrial units. Upload up to four spreadsheet exports (`inventory.csv`, `customers.csv`, `workload.csv`, `expenses.csv`) or inspect the preloaded Indian general-store dataset to get **one ranked list of what needs attention today**, backed by exact formulas, clear reasons, and rupee-impact estimates.

---

## Problem

Small factories, trading desks, and institutes already track daily activity in spreadsheets or billing exports, yet operations break in the gaps between sheets:
- A top-revenue material runs below supplier lead time while dead stock locks up working capital.
- High-value buyers drift into churn at the exact moment their favorite SKU runs out.
- Two team members burn overtime while peers sit under 60% capacity.
- Duplicate vendor bills, category spikes, and weekend round-number payments slip through month-end reviews.

## Solution

Overdesk analyzes all four operational CSVs directly in the browser and merges every warning into one **Priority Action Center** ranked by severity and rupee exposure — with zero database setup, zero user roles, and zero migration.

### Mapping Features to the Industry Theme

| Industry Theme | Overdesk Capability |
| --- | --- |
| **Growth** | Identifies 14-day demand surges (`> +20%`) paired with tight cover (`< 2 × lead time`) and highlights at-risk repeat revenue to protect. |
| **Automation** | Instantly parses, validates, and scores up to 10,000 rows per CSV, drafts supplier reorder and customer win-back messages, and exports formula-safe action CSVs. |
| **Analytics** | Computes 7-day moving averages, churn risk scores, RFM quartiles, workload capacity ratios, and 30-day category spend drift. |
| **Inventory** | Calculates safety stock, reorder points, days of stock, stockout loss, dead stock, overstock cash tied up, ABC classification, and What-If stress simulations. |
| **Productivity** | Flags overloaded (`> 110%`) vs underused (`< 60%`) staff and calculates specific task transfers to relieve overtime hours. |
| **Optimization** | Surfaces cross-module inefficiencies (e.g., dead-stock capital vs marketing spend; spend spikes alongside staff overtime) and simulates demand/lead-time changes. |
| **Decision-making** | Ranks every flag into a single Top 10 daily queue (`0.5 × severity + 0.5 × rupee impact percentile`) alongside a normalized Business Health score. |

---

## Why not just use an ERP like Odoo?

An ERP like Odoo **records** day-to-day business transactions (invoices, purchase orders, stock ledgers, payroll, permissions) and requires setup, workflows, and team onboarding. **Overdesk is not an ERP**: it has no transactions, no CRUD record entry, and no user roles. Instead, Overdesk sits on top of the CSV spreadsheets you already have, requiring zero setup to answer one daily question: *"Where is money leaking right now, and what should we fix first?"* Later, Overdesk can consume scheduled CSV exports directly from an ERP.

---

## Formulas, Weights & Assumptions

### Business Health Score
$$\text{Health Score} = 100 - \sum_{m \in \text{loaded}} w'_m \cdot \text{Risk}_m$$
Default weights: **Inventory 30%**, **Customers 30%**, **Workload 20%**, **Expenses 20%**. When one or more modules are missing, weights are renormalized across the loaded modules so missing files never break the score.

### Priority Action Center Ranking
Every operational flag becomes an action `{ severity, action, reason, impactInr, module }`:
$$\text{Rank Score} = 0.5 \times \text{Severity Points} + 0.5 \times \text{Impact Percentile}$$
- Severity points: **Critical = 100**, **Warning = 60**, **Info = 30**.
- Displays the top 10 actions with status tracking (`To do`, `Done`, `Ignored`).

### Module Formulas
- **Inventory (`date, product, qty_sold, stock, lead_time_days, unit_price, unit_cost`)**
  - `avgDailyDemand` = 7-day moving average of `qty_sold` (mean of up to the last 7 daily rows per product).
  - `stdDev` = population standard deviation over the same recent daily window (`0` for single-row series).
  - `safetyStock` = $1.5 \times \text{stdDev} \times \sqrt{\text{lead\_time\_days}}$.
  - `reorderPoint` = $\text{avgDailyDemand} \times \text{lead\_time\_days} + \text{safetyStock}$.
  - `daysOfStock` = $\text{stock} / \text{avgDailyDemand}$ (`Infinity` when demand is `0`, guarded against divide-by-zero).
  - **Stockout risk**: `avgDailyDemand > 0` and `daysOfStock < max(lead_time_days, minDaysOfStock)`.
  - **Dead stock**: `0` sales in the last 30 days (when at least 30 days of history are present).
  - **Overstock**: not dead stock and `daysOfStock > 60`; cash tied = $(\text{stock} - 60 \times \text{avgDailyDemand}) \times \text{unit\_cost}$.
  - **Reorder qty**: $\max(0, \lceil 14 \times \text{avgDailyDemand} + \text{safetyStock} - \text{stock} \rceil)$.
  - **ABC class**: sorted by total revenue (`A` = first 70% cumulative, `B` = next 20%, `C` = remaining 10%).
  - **14-day trend**: last 14 days vs previous 14 days; **Growth opportunity** when trend $> +20\%$ and `daysOfStock < 2 × lead_time_days`.
  - **Forecast confidence**: `Low` ($<14$ days), `Medium` ($14\text{–}30$ days), `High` ($>30$ days).
  - **Stockout loss**: $\text{avgDailyDemand} \times \text{unit\_price} \times \max(0, \text{lead\_time\_days} - \text{daysOfStock})$.
- **Customers (`customer_id, customer_name, days_since_last_purchase, orders, total_spend, complaints, favorite_product`)**
  - $\text{Risk} = 100 \times \left(0.4 \min(1, \frac{\text{days}}{180}) + 0.25(1 - \min(1, \frac{\text{orders}}{20})) + 0.15(1 - \min(1, \frac{\text{spend}}{50000})) + 0.2 \min(1, \frac{\text{complaints}}{3})\right)$.
  - Segments: **Loyal** ($<35$), **At-risk** ($35\text{–}65$), **Likely lost** ($>65$).
  - **Revenue at risk**: $\text{total\_spend} \times \text{risk} / 100$ for non-loyal customers.
  - **RFM groups**: computed from R/F/M quartiles (`Champions`, `Loyal regulars`, `Big spenders`, `Needs attention`, `Dormant`).
- **Workload (`employee, tasks_assigned, hours_logged, overtime_hours, capacity_hours, hourly_rate_inr`)**
  - `loadPct` = $(\text{hours\_logged} / \text{capacity\_hours}) \times 100$; **Overloaded** $> 110\%$, **Underused** $< 60\%$.
  - **Overtime cost** = $\text{overtime\_hours} \times \text{hourly\_rate\_inr} \times 1.5$.
  - Suggests specific task transfers from overloaded staff to the least-loaded underused peer.
- **Expenses (`date, vendor, amount, category`)**
  - **Duplicates**: identical normalized `vendor + amount + date`.
  - **Category outliers**: per-category `z-score > 3` (including leave-one-out check) or `amount > Q3 + 1.5 × IQR`.
  - **Weekend round payments**: `amount >= 5000` and divisible by `1000` on Saturday or Sunday.
  - **Category drift**: last 30 days vs previous 30 days anchored on the latest date in the file.

### Assumptions
- Dates in `inventory.csv` and `expenses.csv` are formatted as `YYYY-MM-DD`.
- Numeric columns contain plain numbers (commas allowed, no currency symbols).
- Overtime rate multiplier is fixed at `1.5×` standard hourly rate.
- "Create your desk" personalization is browser-only (`localStorage`) for greeting and vertical-specific hints (`Small business`, `Institute`, `Industry`), not an authentication barrier.

### Limitations
- Analyzes static CSV snapshots uploaded into browser memory (capped at 10,000 rows per file).
- No live ERP/accounting sync, database persistence, or multi-user access roles.
- Rupee impact figures are operational estimates derived from current velocity and unit economics.
- Sign-up profile is stored only in `localStorage` on the user's browser.
- Optional AI chat (`POST /api/chat`) falls back seamlessly to the local rule-based guidance engine when `LLM_API_KEY` is unset.

---

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript
- **Styling & Fonts:** Tailwind CSS, `next/font/google` (`Bodoni Moda`, `Fraunces`, `DM Sans`)
- **Charts (Business Management → Labour Management Dashboard):** Highcharts (`highcharts` + `highcharts-3d`) for interactive 3D shift distribution pie, 3D labour cost donut, department productivity bar, and 12-month productivity line charts using demonstration data
- **CSV Parsing:** `papaparse`
- **Testing:** `vitest`

---

## Local Run Steps

```bash
npm install
npm test
npm run lint
npm run build
npm run dev
```

Open `http://localhost:3000`. Optional environment variables (see `.env.example`):
- `LLM_API_KEY` — Server-only key for `POST /api/chat` (never exposed to browser).
- `LLM_PROVIDER` — `openai` (default), `anthropic`, or `gemini`.
- `LLM_MODEL` — Model name for your chosen provider.

---

## Deploying on Vercel

1. Push the `main` branch to GitHub.
2. Import the repository on Vercel (Framework Preset: **Next.js**).
3. *(Optional)* Add `LLM_API_KEY`, `LLM_PROVIDER`, and `LLM_MODEL` in Vercel Environment Variables if you want live LLM replies; otherwise the built-in guidance engine handles all questions automatically.
4. Click **Deploy**.
