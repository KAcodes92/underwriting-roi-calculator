# Underwriting AI ROI Calculator — Northbridge (Portfolio Demo)

An interactive ROI calculator modeling the cycle-time and loss-ratio impact
of governed AI-assisted underwriting, for P&C (Commercial/Personal), Life,
and Group Benefits carriers. Built for a Chief Underwriting Officer / VP
Underwriting audience — MOFU funnel stage: quantifies a known pain point and
captures a qualified lead once the visitor sees their own number.

**Northbridge is a fictitious company.** This project is a portfolio and
educational demonstration only. All figures are illustrative estimates.

Built by **Kartikeya Awasthi** · © 2026

## Core hook

**Cycle-time reduction + loss-ratio improvement, in dollars.** The visitor
selects their line of business and current underwriting approach, enters
three numbers about their book (GWP, underwriting FTE count, current cycle
time), and gets back two dollar figures plus a visual cycle-time comparison
— gated behind a short lead-capture form.

## How the math works (and why it's a range, not a single number)

Two independent value levers, both editable in the Assumptions panel:

1. **Loss ratio improvement → $.** `Annual GWP × (loss ratio points
   improved ÷ 100)`. Default point ranges vary by line of business (wider
   for Commercial P&C, narrower for Personal lines — commercial risk
   selection has more room for AI-assisted consistency to matter).
2. **Underwriting capacity value → $.** `Underwriting FTE count × fully-loaded
   underwriter cost × capacity gain %`. Framed as "equivalent to N additional
   underwriters without adding headcount" — the dollar value of throughput
   freed by faster cycle times, not a headcount reduction claim.

Both ranges are scaled by a **current-approach multiplier** — a carrier
already running "Governed AI-assisted (mature)" underwriting has
correspondingly less headroom left to capture than one still fully manual.
This is the same pattern used in the Legacy Mod Savings Estimator.

The cycle-time comparison chart (`current cycle time` vs. `Northbridge
governed underwriting`) uses the same cycle-time-reduction assumption to
show a projected new cycle time in days — the visual anchor for the "cycle
time" half of the hook.

None of the default percentages are sourced actuarial or industry benchmark
data — they're editable placeholders, and the UI says so both in the
confidence tag on the results card and in the footer disclaimer.

## Form submissions

Submissions relay to `awasthikartikeya92@gmail.com` via
[FormSubmit](https://formsubmit.co) — free, no-account AJAX relay, no server
or API key involved. Same pattern as the other Northbridge tools.

**One-time activation (required):**

1. Deploy the site (or open `index.html` over `http://`, not `file://`)
2. Submit the lead form once with any details
3. FormSubmit emails `awasthikartikeya92@gmail.com` a confirmation link —
   click it
4. Every submission after that arrives silently

**Optional hardening.** Swap in the hashed endpoint URL from that
confirmation email to keep the raw address out of the page source:

```js
// script.js — near the top
const LEAD_ENDPOINT = 'https://formsubmit.co/ajax/YOUR_HASHED_TOKEN';
```

If the relay is unreachable, the form falls back to opening the visitor's
mail client with the enquiry pre-filled, so nothing is silently lost.

## Files

```
index.html     Structure — header, hero, steps, dashboard grid, lead form, results, footer
styles.css     Styling — shared Northbridge design tokens (navy/blue-steel/blue-bright, Inter + Inter Tight)
script.js      LOB/approach/bracket data, formulas, lead relay, export actions
vercel.json    Static-hosting config
```

## Deploy via GitHub → Vercel

1. Push this folder to GitHub
2. Vercel → **New Project → Import Git Repository** → select the repo
3. Framework preset: **Other**. No build command needed — it's static HTML/CSS/JS.
4. Deploy, then complete the FormSubmit activation step above.

## Design notes

Shares the exact design system already established for the Northbridge
brand (navy-deep `#0A1628` → blue-steel `#2E5FA3` → blue-bright `#3B7DD8`
gradient hero, white cards, Inter + Inter Tight typography, dark navy
footer) so this tool reads as part of the same product family as the Legacy
Mod Savings Estimator and the AI Governance Assessment, not a one-off.
