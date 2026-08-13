// ══════════════════════════════════════════════════════════════════
// NORTHBRIDGE — Underwriting AI ROI Calculator
// ----------------------------------------------------------------
// Directional estimate tool. Every default below is an editable
// starting assumption, not sourced actuarial or industry benchmark
// data — the assumptions panel in the UI makes that explicit and
// lets the visitor override every number.
// ══════════════════════════════════════════════════════════════════

// ---------- Data: line of business ----------
const LOB = {
  PC_COMMERCIAL: {
    label: "P&C — Commercial",
    blurb: "Property, casualty & specialty lines for businesses",
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3 21V8l9-5 9 5v13" stroke="#2E5FA3" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 21v-6h6v6" stroke="#2E5FA3" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    lossRatioPts: [1.8, 3.6],
  },
  PC_PERSONAL: {
    label: "P&C — Personal",
    blurb: "Auto, home & personal lines",
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3 12h18M5 12l2-5h10l2 5M5 12v6h2v-2h10v2h2v-6" stroke="#2E5FA3" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    lossRatioPts: [0.8, 1.8],
  },
  LIFE: {
    label: "Life",
    blurb: "Term, whole & universal life underwriting",
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-4.5-9.5-9C.7 8.3 2.2 4 6 4c2 0 3.5 1.2 4 2.3.5-1.1 2-2.3 4-2.3 3.8 0 5.3 4.3 3.5 8-2.5 4.5-9.5 9-9.5 9z" stroke="#2E5FA3" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    lossRatioPts: [1.0, 2.4],
  },
  GROUP_BENEFITS: {
    label: "Group Benefits",
    blurb: "Employer-sponsored health, disability & life",
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="8" cy="8" r="3" stroke="#2E5FA3" stroke-width="1.6"/><circle cx="17" cy="9" r="2.4" stroke="#2E5FA3" stroke-width="1.6"/><path d="M2.5 20c.5-3.5 2.8-5.5 5.5-5.5s5 2 5.5 5.5M13 20c.4-2.6 1.9-4.2 4-4.5" stroke="#2E5FA3" stroke-width="1.6" stroke-linecap="round"/></svg>',
    lossRatioPts: [0.9, 2.0],
  },
};

// ---------- Data: current underwriting approach ----------
// Multiplier scales down the available upside — a shop already using
// mature AI-assisted underwriting has less headroom left to capture.
const APPROACHES = [
  { value: "manual", label: "Manual / rules-based", blurb: "Underwriters manually review most submissions", multiplier: 1.0 },
  { value: "partial", label: "Partially automated", blurb: "Some triage or straight-through processing exists", multiplier: 0.7 },
  { value: "mature", label: "Governed AI-assisted (mature)", blurb: "AI already assists most underwriting decisions", multiplier: 0.4 },
];

// ---------- Data: select brackets ----------
const GWP_BRACKETS = [
  { value: "under100", label: "Under $100M", midpoint: 60_000_000 },
  { value: "100-500", label: "$100M – $500M", midpoint: 300_000_000 },
  { value: "500-1000", label: "$500M – $1B", midpoint: 750_000_000 },
  { value: "1000-5000", label: "$1B – $5B", midpoint: 3_000_000_000 },
  { value: "5000plus", label: "$5B+", midpoint: 7_000_000_000 },
];

const FTE_BRACKETS = [
  { value: "under25", label: "Under 25", midpoint: 15 },
  { value: "25-100", label: "25 – 100", midpoint: 60 },
  { value: "100-300", label: "100 – 300", midpoint: 190 },
  { value: "300plus", label: "300+", midpoint: 400 },
];

const CYCLE_BRACKETS = [
  { value: "under1", label: "Under 1 day", midpoint: 0.75 },
  { value: "1-3", label: "1 – 3 days", midpoint: 2 },
  { value: "3-7", label: "3 – 7 days", midpoint: 5 },
  { value: "7-14", label: "7 – 14 days", midpoint: 10 },
  { value: "14plus", label: "14+ days", midpoint: 18 },
];

const BASE_CAPACITY_GAIN = [25, 45];   // %, before approach multiplier
const BASE_CYCLE_REDUCTION = [55, 75]; // %, before approach multiplier
const DEFAULT_UW_COST = 145_000;       // $/year, fully loaded

// ---------- State ----------
const state = {
  lob: "PC_COMMERCIAL",
  approach: "manual",
  gwp: "500-1000",
  fte: "100-300",
  cycle: "3-7",
  unlocked: false,
};

const els = {};

// ---------- Helpers ----------
const usd = (n) => {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return (n < 0 ? "-$" : "$") + (abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2).replace(/\.0$/, "") + "M";
  if (abs >= 1_000) return (n < 0 ? "-$" : "$") + (abs / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return (n < 0 ? "-$" : "$") + Math.round(abs).toLocaleString("en-US");
};
const round1 = (n) => Math.round(n * 10) / 10;
const clamp0 = (n) => Math.max(0, n);

function bracketOf(list, value) { return list.find((b) => b.value === value) || list[0]; }

// ---------- Build selectors ----------
function buildLobGrid() {
  const grid = document.getElementById("lobGrid");
  grid.innerHTML = Object.entries(LOB).map(([key, l]) => `
    <button type="button" class="engagement-card" data-lob="${key}" role="radio" aria-checked="${key === state.lob}" aria-selected="${key === state.lob}">
      <span class="engagement-check">✓</span>
      <span class="engagement-icon">${l.icon}</span>
      <span class="engagement-label">${l.label}</span>
      <span class="engagement-blurb">${l.blurb}</span>
    </button>
  `).join("");
  grid.querySelectorAll(".engagement-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lob = btn.dataset.lob;
      updateLobSelection();
      applyDefaultAssumptions();
      recalculate();
    });
  });
}

function updateLobSelection() {
  document.querySelectorAll("#lobGrid .engagement-card").forEach((btn) => {
    const active = btn.dataset.lob === state.lob;
    btn.setAttribute("aria-checked", String(active));
    btn.setAttribute("aria-selected", String(active));
  });
}

function buildApproachSegmented() {
  const wrap = document.getElementById("approachSegmented");
  const indicator = document.getElementById("approachIndicator");
  APPROACHES.forEach((a, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "segment";
    btn.textContent = a.label;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-selected", String(a.value === state.approach));
    btn.title = a.blurb;
    btn.addEventListener("click", () => {
      state.approach = a.value;
      moveApproachIndicator(i);
      updateApproachSelection();
      applyDefaultAssumptions();
      recalculate();
    });
    wrap.appendChild(btn);
  });
  moveApproachIndicator(APPROACHES.findIndex((a) => a.value === state.approach));
}

function moveApproachIndicator(index) {
  const indicator = document.getElementById("approachIndicator");
  indicator.style.transform = `translateX(${index * 100}%)`;
}

function updateApproachSelection() {
  document.querySelectorAll("#approachSegmented .segment").forEach((btn, i) => {
    btn.setAttribute("aria-selected", String(APPROACHES[i].value === state.approach));
  });
}

function buildSelect(id, list, currentValue) {
  const sel = document.getElementById(id);
  sel.innerHTML = list.map((b) => `<option value="${b.value}" ${b.value === currentValue ? "selected" : ""}>${b.label}</option>`).join("");
}

// ---------- Assumptions defaults ----------
function currentMultiplier() {
  return APPROACHES.find((a) => a.value === state.approach).multiplier;
}

function applyDefaultAssumptions() {
  const m = currentMultiplier();
  const lob = LOB[state.lob];
  const lossLow = round1(lob.lossRatioPts[0] * m);
  const lossHigh = round1(lob.lossRatioPts[1] * m);
  const capLow = Math.round(BASE_CAPACITY_GAIN[0] * m);
  const capHigh = Math.round(BASE_CAPACITY_GAIN[1] * m);
  const cycleLow = Math.round(BASE_CYCLE_REDUCTION[0] * m);
  const cycleHigh = Math.round(BASE_CYCLE_REDUCTION[1] * m);

  els.assumeLossLow.value = lossLow;
  els.assumeLossHigh.value = lossHigh;
  els.assumeCapLow.value = capLow;
  els.assumeCapHigh.value = capHigh;
  els.assumeCycleLow.value = cycleLow;
  els.assumeCycleHigh.value = cycleHigh;
  if (!els.assumeUwCost.value) els.assumeUwCost.value = DEFAULT_UW_COST;
}

// ---------- Core calculation ----------
function recalculate() {
  const gwpB = bracketOf(GWP_BRACKETS, state.gwp);
  const fteB = bracketOf(FTE_BRACKETS, state.fte);
  const cycleB = bracketOf(CYCLE_BRACKETS, state.cycle);

  const lossLowPts = parseFloat(els.assumeLossLow.value) || 0;
  const lossHighPts = parseFloat(els.assumeLossHigh.value) || 0;
  const capLowPct = parseFloat(els.assumeCapLow.value) || 0;
  const capHighPct = parseFloat(els.assumeCapHigh.value) || 0;
  const cycleLowPct = clamp0(Math.min(95, parseFloat(els.assumeCycleLow.value) || 0));
  const cycleHighPct = clamp0(Math.min(95, parseFloat(els.assumeCycleHigh.value) || 0));
  const uwCost = parseFloat(els.assumeUwCost.value) || 0;

  // Loss ratio improvement -> $
  const lossValueLow = gwpB.midpoint * (lossLowPts / 100);
  const lossValueHigh = gwpB.midpoint * (lossHighPts / 100);

  // Underwriting capacity gain -> $ (equivalent to N additional underwriters, without hiring)
  const capValueLow = fteB.midpoint * uwCost * (capLowPct / 100);
  const capValueHigh = fteB.midpoint * uwCost * (capHighPct / 100);

  // Cycle time
  const cycleReductionMid = (cycleLowPct + cycleHighPct) / 2;
  const newCycleTime = cycleB.midpoint * (1 - cycleReductionMid / 100);
  const underwritersFreed = fteB.midpoint * ((capLowPct + capHighPct) / 2 / 100);

  // ---------- Render ----------
  els.lossRatioValue.textContent = `${usd(lossValueLow)}–${usd(lossValueHigh)}`;
  els.lossRatioSub.textContent = `${lossLowPts}–${lossHighPts} pts improved on ${usd(gwpB.midpoint)} GWP`;

  els.capacityValue.textContent = `${usd(capValueLow)}–${usd(capValueHigh)}`;
  els.capacitySub.textContent = `Equivalent to ${round1(underwritersFreed)} additional underwriters, without adding headcount`;

  const lobLabel = LOB[state.lob].label;
  els.contextLine.textContent = `For ${lobLabel} underwriting at your scale, this reflects the value of governed AI-assisted risk selection and triage — consistent, auditable decisions in place of manual variability — plus the underwriting capacity freed by cutting average cycle time from ${cycleB.midpoint} days toward roughly ${round1(newCycleTime)} days.`;

  // Compare bars (days)
  const maxDays = Math.max(cycleB.midpoint, newCycleTime, 1);
  els.barCurrentCycle.style.width = `${(cycleB.midpoint / maxDays) * 100}%`;
  els.barCurrentCycleValue.textContent = `${cycleB.midpoint} days`;
  els.barNewCycle.style.width = `${(newCycleTime / maxDays) * 100}%`;
  els.barNewCycleValue.textContent = `${round1(newCycleTime)} days`;
  els.compareDelta.innerHTML = `That's roughly <strong>${round1(cycleB.midpoint - newCycleTime)} fewer days</strong> per submission with governed AI-assisted underwriting.`;

  // Reference table
  els.refGwp.textContent = usd(gwpB.midpoint);
  els.refFte.textContent = `${fteB.midpoint} underwriters`;
  els.refCycle.textContent = `${cycleB.midpoint} days`;
}

// ---------- Progress steps ----------
function updateSteps(activeStep) {
  document.querySelectorAll("#progressSteps .step").forEach((el) => {
    const n = Number(el.dataset.step);
    el.dataset.active = String(n === activeStep);
    el.dataset.done = String(n < activeStep);
  });
}

// ---------- Gate flow ----------
const LEAD_EMAIL = "awasthikartikeya92@gmail.com";
const LEAD_ENDPOINT = `https://formsubmit.co/ajax/${LEAD_EMAIL}`;

function initGateFlow() {
  els.seeResultsBtn.addEventListener("click", () => {
    els.lockedPrompt.hidden = true;
    els.leadFormWrap.hidden = false;
    updateSteps(2);
  });

  els.alreadySubmittedBtn.addEventListener("click", () => unlockResults());

  els.leadForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateLeadForm()) return;

    els.leadSubmitBtn.disabled = true;
    const original = els.leadSubmitBtn.innerHTML;
    els.leadSubmitBtn.innerHTML = "Sending&hellip;";

    const lead = collectLead();
    const payload = { _subject: "Underwriting ROI Calculator — new lead: " + lead["First name"] + " " + lead["Last name"], _template: "table", _captcha: "false" };
    Object.keys(lead).forEach((k) => (payload[k] = lead[k]));

    fetch(LEAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Relay responded " + res.status);
        unlockResults();
      })
      .catch((err) => {
        console.warn("Lead relay error, falling back to mailto:", err);
        mailtoFallback(lead);
        unlockResults();
      })
      .finally(() => {
        els.leadSubmitBtn.disabled = false;
        els.leadSubmitBtn.innerHTML = original;
      });
  });
}

function clearLeadErrors() {
  [["lfFirstname", "lf-err-firstname"], ["lfLastname", "lf-err-lastname"], ["lfEmail", "lf-err-email"]].forEach(([f, errId]) => {
    els[f].classList.remove("field-error");
    document.getElementById(errId).classList.remove("show");
  });
}

function validateLeadForm() {
  let ok = true;
  clearLeadErrors();
  const req = (el, errId) => {
    if (!el.value.trim()) { el.classList.add("field-error"); document.getElementById(errId).classList.add("show"); ok = false; }
  };
  req(els.lfFirstname, "lf-err-firstname");
  req(els.lfLastname, "lf-err-lastname");
  const email = els.lfEmail.value.trim();
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRe.test(email)) {
    els.lfEmail.classList.add("field-error");
    document.getElementById("lf-err-email").classList.add("show");
    ok = false;
  }
  return ok;
}

function collectLead() {
  return {
    "First name": els.lfFirstname.value.trim(),
    "Last name": els.lfLastname.value.trim(),
    "Work email": els.lfEmail.value.trim(),
    "Carrier / Company": els.lfCompany.value.trim() || "—",
    "Line of business": LOB[state.lob].label,
    "Current approach": APPROACHES.find((a) => a.value === state.approach).label,
    "Annual GWP bracket": bracketOf(GWP_BRACKETS, state.gwp).label,
    "Underwriting FTEs bracket": bracketOf(FTE_BRACKETS, state.fte).label,
    "Current cycle time bracket": bracketOf(CYCLE_BRACKETS, state.cycle).label,
    "Submitted from": window.location.href,
    "Submitted at": new Date().toLocaleString(),
  };
}

function mailtoFallback(lead) {
  const body = Object.keys(lead).map((k) => `${k}: ${lead[k]}`).join("\n");
  const href = "mailto:" + LEAD_EMAIL
    + "?subject=" + encodeURIComponent("Underwriting ROI Calculator — new lead: " + lead["First name"] + " " + lead["Last name"])
    + "&body=" + encodeURIComponent(body);
  window.location.href = href;
}

function unlockResults() {
  if (state.unlocked) return;
  state.unlocked = true;
  els.leadFormWrap.hidden = true;
  els.resultsArea.hidden = false;
  els.resultsArea.dataset.revealing = "true";
  updateSteps(3);
  recalculate();
}

// ---------- Export: email me this estimate ----------
function initExportActions() {
  els.emailEstimateBtn.addEventListener("click", () => {
    const lobLabel = LOB[state.lob].label;
    const lines = [
      `Northbridge Underwriting ROI Calculator — your results`,
      ``,
      `Line of business: ${lobLabel}`,
      `Current approach: ${APPROACHES.find((a) => a.value === state.approach).label}`,
      `Loss ratio improvement: ${els.lossRatioValue.textContent} (${els.lossRatioSub.textContent})`,
      `Underwriting capacity value: ${els.capacityValue.textContent} (${els.capacitySub.textContent})`,
      ``,
      els.contextLine.textContent,
      ``,
      `Current cycle time: ${els.barCurrentCycleValue.textContent}`,
      `Northbridge governed underwriting: ${els.barNewCycleValue.textContent}`,
      ``,
      `This is a self-generated estimate — not an actuarial opinion or official quote.`,
    ].join("\n");
    const href = "mailto:?subject=" + encodeURIComponent("My Northbridge underwriting ROI estimate")
      + "&body=" + encodeURIComponent(lines);
    window.location.href = href;
  });

  els.printEstimateBtn.addEventListener("click", () => {
    const lobLabel = LOB[state.lob].label;
    els.printSummary.innerHTML = `
      <h1 style="font-family:'Inter Tight',sans-serif;margin:0 0 4px 0;">Northbridge Underwriting ROI Estimate</h1>
      <p style="color:#5C6578;margin:0 0 20px 0;font-size:13px;">${lobLabel} · Generated ${new Date().toLocaleDateString()}</p>
      <div style="display:flex;gap:24px;margin-bottom:20px;">
        <div><div style="font-size:11px;letter-spacing:1px;color:#8B93A3;">LOSS RATIO IMPROVEMENT</div><div style="font-size:22px;font-weight:600;">${els.lossRatioValue.textContent}</div></div>
        <div><div style="font-size:11px;letter-spacing:1px;color:#8B93A3;">UNDERWRITING CAPACITY VALUE</div><div style="font-size:22px;font-weight:600;">${els.capacityValue.textContent}</div></div>
      </div>
      <p style="font-size:13px;line-height:1.6;color:#374151;max-width:600px;">${els.contextLine.textContent}</p>
      <p style="font-size:12px;color:#8B93A3;margin-top:24px;">This is a self-generated, directional estimate — not an actuarial opinion. Northbridge is a fictitious company; this tool is a portfolio demonstration by Kartikeya Awasthi.</p>
    `;
    window.print();
  });
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  els.lockedPrompt = document.getElementById("lockedPrompt");
  els.seeResultsBtn = document.getElementById("seeResultsBtn");
  els.leadFormWrap = document.getElementById("leadFormWrap");
  els.leadForm = document.getElementById("leadForm");
  els.leadSubmitBtn = document.getElementById("leadSubmitBtn");
  els.alreadySubmittedBtn = document.getElementById("alreadySubmittedBtn");
  els.resultsArea = document.getElementById("resultsArea");

  els.lfFirstname = document.getElementById("lf-firstname");
  els.lfLastname = document.getElementById("lf-lastname");
  els.lfEmail = document.getElementById("lf-email");
  els.lfCompany = document.getElementById("lf-company");

  els.lossRatioValue = document.getElementById("lossRatioValue");
  els.lossRatioSub = document.getElementById("lossRatioSub");
  els.capacityValue = document.getElementById("capacityValue");
  els.capacitySub = document.getElementById("capacitySub");
  els.contextLine = document.getElementById("contextLine");
  els.barCurrentCycle = document.getElementById("barCurrentCycle");
  els.barCurrentCycleValue = document.getElementById("barCurrentCycleValue");
  els.barNewCycle = document.getElementById("barNewCycle");
  els.barNewCycleValue = document.getElementById("barNewCycleValue");
  els.compareDelta = document.getElementById("compareDelta");

  els.assumptionsToggle = document.getElementById("assumptionsToggle");
  els.assumptionsPanel = document.getElementById("assumptionsPanel");
  els.assumeLossLow = document.getElementById("assumeLossLow");
  els.assumeLossHigh = document.getElementById("assumeLossHigh");
  els.assumeCapLow = document.getElementById("assumeCapLow");
  els.assumeCapHigh = document.getElementById("assumeCapHigh");
  els.assumeCycleLow = document.getElementById("assumeCycleLow");
  els.assumeCycleHigh = document.getElementById("assumeCycleHigh");
  els.assumeUwCost = document.getElementById("assumeUwCost");
  els.refGwp = document.getElementById("refGwp");
  els.refFte = document.getElementById("refFte");
  els.refCycle = document.getElementById("refCycle");

  els.emailEstimateBtn = document.getElementById("emailEstimateBtn");
  els.printEstimateBtn = document.getElementById("printEstimateBtn");
  els.printSummary = document.getElementById("printSummary");

  els.year = document.getElementById("year");

  // Build selectors
  buildLobGrid();
  buildApproachSegmented();
  buildSelect("gwpSelect", GWP_BRACKETS, state.gwp);
  buildSelect("fteSelect", FTE_BRACKETS, state.fte);
  buildSelect("cycleSelect", CYCLE_BRACKETS, state.cycle);

  document.getElementById("gwpSelect").addEventListener("change", (e) => { state.gwp = e.target.value; recalculate(); });
  document.getElementById("fteSelect").addEventListener("change", (e) => { state.fte = e.target.value; recalculate(); });
  document.getElementById("cycleSelect").addEventListener("change", (e) => { state.cycle = e.target.value; recalculate(); });

  // Assumptions panel toggle
  els.assumptionsToggle.addEventListener("click", () => {
    const expanded = els.assumptionsToggle.getAttribute("aria-expanded") === "true";
    els.assumptionsToggle.setAttribute("aria-expanded", String(!expanded));
    els.assumptionsPanel.hidden = expanded;
  });
  [els.assumeLossLow, els.assumeLossHigh, els.assumeCapLow, els.assumeCapHigh, els.assumeCycleLow, els.assumeCycleHigh, els.assumeUwCost].forEach((input) => {
    input.addEventListener("input", recalculate);
  });

  initGateFlow();
  initExportActions();

  els.year.textContent = new Date().getFullYear();
  applyDefaultAssumptions();
  updateSteps(1);
  recalculate();
});
