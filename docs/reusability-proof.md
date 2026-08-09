# FlowSignal — Reusability & Evidence Log

Status as of 2026-08-09. This is a record of what was actually built, changed, and
verified while proving FlowSignal's config → dataset → aggregation → metrics → UI
architecture is reusable across domains — kept as evidence for a future case study
or product post, not as a running task list.

**Legend**
- ✅ Verified — checked directly (build output, DOM inspection, screenshot, or script) and confirmed.
- 📝 Planned — identified as worth checking but not yet run. Not to be read as a passed test.

**Contents** (linear reading order)
1. [Metric dictionary and terminology work](#1-metric-dictionary-and-terminology-work)
2. [Workflow/stage configuration separation](#2-workflowstage-configuration-separation)
3. [Dynamic stage-count verification (code review)](#3-dynamic-stage-count-verification-code-review)
4. [Copy and UX comprehension refinements](#4-copy-and-ux-comprehension-refinements)
5. [Visual / accessibility verification](#5-visual--accessibility-verification)
6. [Reusability audit (initial domain build)](#6-reusability-audit-initial-domain-build)
7. [Live reusability experiment — domain swap](#7-live-reusability-experiment--domain-swap)
8. [Live reusability experiment — dynamic stage count](#8-live-reusability-experiment--dynamic-stage-count)
9. [Known limitations — read this before citing this document elsewhere](#9-known-limitations--read-this-before-citing-this-document-elsewhere)
10. [Visual evidence](#10-visual-evidence)

---

## 1. Metric dictionary and terminology work

**What we changed**
Wrote [docs/metric-dictionary.md](metric-dictionary.md) defining, for every KPI and
stage metric, what it measures, its time semantics (NOW / PERIOD / RATE-TIME), its
calculation basis, and a required display example. Established a standing rule:
every number shown in the UI must be interpretable without already knowing the
underlying rule (e.g. "waiting too long" must name the actual multiplier, not say
"longer than expected").

**Why**
Early drafts had metrics that were computed correctly but not self-explanatory
(e.g. a bare "18" under "Throughput"). A dictionary makes the definitions durable
and reviewable independent of any one screen, and gives future contributors a
single source of truth instead of re-deriving meaning from component code.

**What was intentionally left unchanged**
The underlying calculations (median vs. mean choice, stuck-threshold formula,
conversion-rate formula) were not altered by this work — the dictionary documents
decisions already made in [src/aggregation/aggregate.ts](../src/aggregation/aggregate.ts),
it doesn't drive new ones.

**Verification performed** ✅
Cross-checked every metric described in the dictionary against its implementation
in `aggregate.ts` and `buildDashboardMetrics.ts` to confirm the doc matches shipped
behavior (e.g. "Waiting too long" description now states the config's
`stuckMultiplier` directly — see [src/metrics/buildDashboardMetrics.ts:64-68](../src/metrics/buildDashboardMetrics.ts)).

**Result**
Dictionary in place and consistent with code for all four KPIs, stage conversion,
typical duration, bottleneck, and blocked reason. The dictionary's example stage
name, bottleneck example, blocked-reason examples, and reporting-periods framing
have since been brought back in sync with shipped copy (a documentation cleanup
pass corrected "Activation" → "First project created", the orphaned "First
successful use" bottleneck example, the placeholder blocked-reason examples, and
the fixed-7-days framing — see §9 for why this had drifted).

**What this proves**
Metric meaning is documented independently of any single domain's copy, which is
what made it possible to later swap in University Admissions without re-deriving
what each number means.

---

## 2. Workflow/stage configuration separation

**What we changed**
Defined `WorkflowConfig` ([src/config/types.ts](../src/config/types.ts)) as the
single place a domain is described: `id`, `title`, `description`, ordered `stages[]`
(id/name/description/order), `stuckMultiplier`, `periodLengthDays`, `blockedReasons[]`,
and `itemNounSingular`/`itemNounPlural`. All aggregation, metrics, and UI code reads
from this type only — no file besides the config and its matching dataset generator
is domain-specific.

**Why**
The goal was a dashboard where changing "what workflow this is" is a data change,
not a code change — the architectural bet the whole exercise was set up to test.

**What was intentionally left unchanged**
Internal stage `id`s (e.g. `first_value`, `interview`) stay stable identifiers used
for keying dataset/aggregation logic; only the human-facing `name` and `description`
fields are meant to read naturally. This separation was preserved, not introduced,
by this work.

**Verification performed** ✅
Read every file under `src/aggregation/`, `src/metrics/`, and `src/components/` and
confirmed none references a stage id, workflow title, or domain noun as a literal —
all such values flow through `config` or the `DashboardMetrics` view model.

**Result**
Two independent configs exist and compile against the same components with zero
per-domain branching: [src/config/onboarding.config.ts](../src/config/onboarding.config.ts)
(SaaS, 4 stages, `periodLengthDays: 7`) and
[src/config/universityAdmissions.config.ts](../src/config/universityAdmissions.config.ts).
The admissions config had 4 stages and `periodLengthDays: 14` at the time this
section was written and the §7 domain-swap experiment ran. It was later grown to
**5 stages** by the §8 dynamic-stage-count experiment, which added a "Screening"
stage — that config file's current shape reflects §8, not the 4-stage state
described here.

**What this proves**
The config/dataset boundary is real, not aspirational — confirmed by grep, not just
by design intent.

---

## 3. Dynamic stage-count verification (code review)

**What we changed**
Nothing changed here specifically — this section records what was *checked* for
stage-count independence, since it's a common place reusability claims quietly break
(hardcoded `repeat(4, ...)` grids, `stages[0]`/`stages[3]` indexing, etc.).

**Why**
A dashboard that only works for exactly four stages isn't reusable, it's
coincidentally correct for the two examples on hand.

**What was intentionally left unchanged**
The CSS grid for the stage row already used `grid-template-columns: repeat(auto-fit,
minmax(220px, 1fr))` rather than a fixed column count — see
[src/App.css:384-391](../src/App.css). This predates the current work and was not
modified.

**Verification performed**
- ✅ Code review: confirmed `aggregate.ts` and `WorkflowStages.tsx` iterate over
  `config.stages` generically (`.map`, `.filter`, sorted by `order`), using only
  `stages[0]` / `stages[stages.length - 1]` to identify first/last — no fixed-index
  or fixed-count assumptions found.
- ✅ Code review: confirmed the stage-count line in the header
  (`${stageCount} stages · ...`) is computed from `config.stages.length`, not a
  literal — [src/metrics/buildDashboardMetrics.ts:161-163](../src/metrics/buildDashboardMetrics.ts).
- ✅ **Update**: the empirical run this section originally flagged as missing has
  since been performed — see §8, which grew University Admissions from 4 to 5
  stages with zero changes outside its config/dataset files and confirmed every
  stage-count-dependent behaviour (numbering, accents, bottleneck, terminal-stage
  handling, responsive layout) held.

**Result**
No hardcoded stage-count assumption was found in the codebase, and a live 5-stage
run (§8) confirmed no such assumption breaks in practice either.

**What this proves**
The architecture is designed not to break with a different stage count, and this is
now also empirically confirmed for one step away from the baseline (4 → 5 stages;
see §9 for what remains untested — larger jumps, and non-linear workflow shapes).

---

## 4. Copy and UX comprehension refinements

**What we changed**
Ran a comprehension-only audit (no code changes) rating 14 dashboard elements as
Clear / Understandable-with-context / Ambiguous / Confusing, then applied the three
smallest fixes that resolved the top-rated problems:
1. Stage name "Activation" → "First project created" (its description,
   "Customer creates their first project," was already unambiguous — only the
   short label was renamed, since "Activation" read as a near-duplicate of the
   adjacent "Account activated" stage).
2. "Waiting too long" KPI description changed to name the actual threshold
   (`more than {stuckMultiplier}× the typical time`) instead of the vaguer
   "longer than expected."
3. Header eyebrow label "EXAMPLE WORKFLOW" → "SAMPLE WORKFLOW" (clearer that this
   is representative sample data, not a live/example integration).

Separately, ran a jargon pass on blocked-reason strings and a few other labels:
"Champion left" → "Key contact left the company", "Stakeholder change" → "Key
decision-maker changed" (kept as one combined reason string), "configuration" →
"setup", "engagement" → "usage". "Integration" was reviewed and left as-is (judged
to already be broadly understood, unlike "champion"/"stakeholder", which are
sales-specific insider terms).

**Why**
The dashboard's explicit bar (see `docs/metric-dictionary.md`'s UX rule) is
understandability by someone new to the company, in another department, or unfamiliar
with SaaS terminology — not just internal-team clarity.

**What was intentionally left unchanged**
No layout, component structure, or visual design changed for this work — it was
scoped to label/description text only, on the explicit instruction not to redesign.
Terms judged already broadly understood (e.g. "integration", "conversion") were kept.

**Verification performed** ✅
Re-read every changed string in context (component render + adjacent copy) to
confirm no other UI text still referenced the old wording (e.g. no leftover
"Activation" label elsewhere), and reran type-check/lint/build after each change.

**Result**
All three top-priority fixes and the blocked-reason jargon pass are live in
[src/config/onboarding.config.ts](../src/config/onboarding.config.ts) and
[src/components/Header.tsx](../src/components/Header.tsx). `docs/metric-dictionary.md`
originally postdated this pass and drifted out of sync with it; that drift has
since been corrected (see §9).

**What this proves**
A structured comprehension pass (rate → prioritize → fix smallest first) found and
fixed real ambiguities without needing a visual redesign — evidence that content and
layout concerns were kept genuinely separable in this architecture.

---

## 5. Visual / accessibility verification

**What we changed**
No new changes introduced in this section — this records verification of existing
visual and accessibility properties, done at multiple points as other work landed
(color tokens, stage accents, reporting-period control), and again during the two
live experiments in §7 and §8.

**Why**
Apple-inspired "calm, restrained" visual direction and WCAG AA compliance were both
explicit requirements from the original brief, and needed re-checking any time text,
color, or interactive controls changed.

**What was intentionally left unchanged**
Positional stage-accent coloring was reviewed once specifically to confirm it
carries no unintended semantic meaning (a stage's color is its position in the
sequence, cycling through 4 tokens — see the comment block at
[src/components/WorkflowStages.tsx:10-22](../src/components/WorkflowStages.tsx)) and
was deliberately left as-is rather than replaced with a more complex system, since
the simple approach was judged already safe.

**Verification performed** ✅
- Contrast: computed contrast ratios for text/background token pairs via a Node
  script against WCAG AA thresholds, at the points colour tokens were added/changed.
  Not re-run in §7/§8 since neither experiment changed a colour token.
- Responsive: checked desktop, tablet, and mobile (375px) viewports for layout
  breakage and horizontal overflow at multiple points, most recently as part of
  §8's 5-stage run (`docScrollWidth` = `viewportWidth` at all three sizes).
- Keyboard: confirmed the reporting-period `<select>` is reachable via Tab and that
  native `<option disabled>` semantics correctly prevent selecting non-active
  periods, with no custom ARIA required — checked via direct DOM/focus inspection
  in-browser.
- Dark mode: confirmed period-control and header rendering are consistent in both
  light and dark (`prefers-color-scheme`).

**Result**
No contrast, overflow, or keyboard-access regressions found at any checkpoint.

**What this proves**
Visual/accessibility properties held up across multiple rounds of content and
config changes, which is what "don't need to re-verify design from scratch every
time" requires in practice, not just in principle.

### Screen-reader verification (final Week 14 sign-off) ✅

**Date:** 2026-08-09
**Screen reader used:** None, by audio. Live VoiceOver testing was attempted first
but not performed — enabling VoiceOver on this machine would take over the entire
system's keyboard/audio input, a disruptive, system-level action outside what this
session takes without explicit confirmation. Instead, Chrome's real accessibility
tree was inspected directly via the DevTools Protocol `Accessibility.getFullAXTree`
API — this is the same tree Chrome hands to VoiceOver, NVDA, and JAWS on any
platform, not a simulation of it. Structural findings (heading levels, landmark
regions, table semantics) were additionally cross-checked against the rendered
DOM.

**Areas tested:** page title and `<h1>`; skip link; reporting-period control;
KPI names/values/descriptions (all 4 cards); workflow stage names and
descriptions; bottleneck indication; conversion and typical-time information;
Decision Panel; oldest-stuck-items table; blocked-reason list; reading order;
colour-only reliance; decorative-icon handling.

**Result:** PASS. Specifically confirmed via the real accessibility tree:
- Clean heading hierarchy with no skipped levels: h1 "FlowSignal" → h2 per
  section ("Customer Onboarding", "Key metrics", "Workflow", "Decision panel")
  → h3 per stage card and per Decision Panel subsection.
- Three named landmark regions ("Key metrics", "Workflow", "Decision panel"),
  letting a screen-reader user jump directly between them.
- Skip link is the first focusable element and targets a real `#main` landmark.
- Reporting-period control exposed as a labeled combobox with its current value
  and the disabled future options all present in the tree.
- All 4 KPI cards expose name, description, value, and change text as flowing
  text — change direction is carried by the text ("+28% vs. last period"), not
  by the arrow icon alone, which is correctly excluded from the tree
  (`aria-hidden`).
- All 4 workflow stages expose their name (as a heading), description, item
  count, and — for non-terminal stages — a proper description-list (`dl`/`dt`/
  `dd`) pairing "Conversion"/"Typical time" with their values and destination
  stage name; the terminal stage correctly has neither.
- The bottleneck is announced as real text ("Bottleneck" badge, plus named
  again in the Decision Panel headline), not conveyed by colour alone.
- Decision Panel exposes eyebrow, headline, evidence, and the "Focus here
  first." action line in reading order.
- The oldest-stuck-items table is a real `<table>` with `columnheader`-role
  headers (Customer, Stage, Waiting, Blocked reason) and standard row/cell
  structure.
- Blocked reasons expose reason text and count/percentage as list items.
- Zero decorative icons are exposed as named/interactive nodes in the tree —
  all are correctly excluded, confirmed by comparing the tree's ignored-node
  count against the app's `aria-hidden` icon usage.
- Reading order in the tree matches visual order throughout, including inline
  `<strong>` terms flowing naturally within sentences in the workflow legend.

**Issues found:** None confirmed. One discrepancy was investigated and ruled
out: an earlier pass using a higher-level accessibility-snapshot tool appeared
to show the Throughput KPI's value ("18") missing from the tree. Cross-checked
against raw DOM (element present, `display: block`, `visibility: visible`,
`opacity: 1`, no `aria-hidden`, normal dimensions) and against the ground-truth
CDP `Accessibility.getFullAXTree` output (the "18" `StaticText` node present and
explicitly `ignored: false`) — both confirm the value is fully exposed. The
earlier tool's omission was a limitation of that tool's own summarization, not
an application defect. No code change was made, consistent with a passing
result.

---

## 6. Reusability audit (initial domain build)

**What we changed**
Built a second, complete workflow config + matching synthetic dataset generator for
a domain with no relationship to SaaS: University Admissions. At the time this
audit ran, the config had 4 stages (Application submitted → Documents verified →
Interview completed → Offer received) — see
[src/config/universityAdmissions.config.ts](../src/config/universityAdmissions.config.ts)
and
[src/dataset/generateUniversityAdmissionsDataset.ts](../src/dataset/generateUniversityAdmissionsDataset.ts).
The config was later extended to 5 stages by §8; this section's stage list reflects
its state at the time of this initial audit, not the file's current contents.
Temporarily aliased it into `App.tsx` in place of the Customer Onboarding imports,
verified the full dashboard end-to-end, then reverted the alias — the config and
generator remain in the repo as a standing proof artifact, not wired into the
shipped app.

**Why**
The only way to test "is this actually reusable" rather than "was this designed to
be reusable" is to point the real, unmodified components at a genuinely different
domain and see what breaks.

**What was intentionally left unchanged**
No component (`KpiRow`, `WorkflowStages`, `DecisionPanel`, `Header`), no aggregation
or metrics logic, and no CSS were touched to make University Admissions work — the
constraint from the outset was that only config + dataset could change.

**Verification performed** ✅
- Type-check, lint, and production build passed with University Admissions wired in.
- Confirmed every UI-visible string (title, description, stage names/descriptions,
  item noun, blocked reasons, sample-size line) came from config/data, not a
  hardcoded SaaS assumption.
- Confirmed KPIs (Active work, Throughput, Average cycle time, Waiting too long),
  stage conversion/typical-time, bottleneck detection, and the Decision Panel all
  produced sensible, non-nonsensical output for the admissions domain.
- Compared production CSS bundle hash/size before and after: byte-identical
  (`index-CdbjvkOT.css`, 12.36 kB), confirming zero visual/CSS drift.
- Reverted the alias in `App.tsx` and reran type-check/lint/build to confirm the
  shipped Customer Onboarding app was byte-for-byte back to its prior state.

**Result**
This audit is what surfaced a real bug: the reporting-period `<select>` in
`Header.tsx` was hardcoded to "Last 7 days" regardless of `config.periodLengthDays`,
so University Admissions (`periodLengthDays: 14`) showed a control that visibly
disagreed with the "Last 14 days vs. previous 14 days" caption next to it. This was
fixed afterward (new [src/lib/reportingPeriods.ts](../src/lib/reportingPeriods.ts)
helper, config-driven option list in `Header.tsx`) and re-verified: the select now
correctly shows "Last 14 days" as active with `[7, 30, 90, 365]` disabled for
University Admissions, while Customer Onboarding is unchanged (`[7]` active,
`[30, 90, 365]` disabled). No CSS changed as part of the fix (CSS bundle stayed
byte-identical).

**What this proves**
The audit did its job: it found one genuine architectural gap (a hardcoded value
hiding behind otherwise-generic code) that a purely code-review-based check had
missed, and the fix generalized correctly rather than special-casing 7 or 14.

---

## 7. Live reusability experiment — domain swap

Recorded before making any code changes, per the experiment protocol: identify the
claim being tested and the exact boundary the swap will cross, so the later result
can be checked against a prediction instead of rationalized after the fact.

### Hypothesis and pre-registered swap boundary

**Hypothesis**
If the config → dataset → aggregation → metrics → UI separation is real, then
replacing only the workflow config and its matching dataset generator — with no
changes to aggregation, metrics, or any component — will produce a fully correct,
differently-labeled dashboard for a domain (university admissions) with no
structural relationship to SaaS customer onboarding. If this is false, the swap
will force an edit somewhere outside those two files, and that file is the
counter-evidence.

**Identified swap boundary (before any change)**
Inspected the entry point, [src/App.tsx](../src/App.tsx), and traced where
domain-specific values enter the render tree:

```
App.tsx:2   import { onboardingConfig } from './config/onboarding.config';
App.tsx:3   import { generateOnboardingDataset } from './dataset/generateOnboardingDataset';
App.tsx:18  const dataset = generateOnboardingDataset(onboardingConfig, NOW);
App.tsx:19  return buildDashboardMetrics(dataset, onboardingConfig);
```

Everything below that point — `buildDashboardMetrics`, `aggregate`, and all four
UI components (`Header`, `KpiRow`, `WorkflowStages`, `DecisionPanel`) — takes only
the generic `WorkflowConfig` / `Dataset` / `DashboardMetrics` types as input and
contains no reference to a specific domain (confirmed by grep across
`src/aggregation`, `src/metrics`, `src/components` for SaaS/customer terms — see
the terminology audit below).

**Prediction**
The swap should require touching exactly two import lines and their two call sites
in `App.tsx` (4 lines). Zero lines should change in `src/aggregation/`,
`src/metrics/`, or `src/components/`. A separate, not-yet-decided question is
whether a new config file and dataset generator would need to be written from
scratch for a domain that has no existing proof artifact — this run does not
answer that, because University Admissions' config/dataset already existed from
earlier work and were reused rather than authored fresh (see §6). If more than the
4-line `App.tsx` boundary has to change, the hypothesis is false or only partially
true.

### Result

Ran after the hypothesis above was recorded. The swap used
`src/config/universityAdmissions.config.ts` and
`src/dataset/generateUniversityAdmissionsDataset.ts`, both already present in the
repo as proof artifacts from §6 (realistic synthetic applicant data, 10-week
window, seeded RNG, deliberate bottleneck at "Interview completed" — same
generation approach as the onboarding dataset, only the transition parameters
differ). No new config or dataset code had to be written for this run.

**Swap performed**
Edited `src/App.tsx` to alias-import the University Admissions config/dataset in
place of Customer Onboarding's, matching the predicted 4-line boundary exactly:

```ts
import { universityAdmissionsConfig as onboardingConfig } from './config/universityAdmissions.config';
import { generateUniversityAdmissionsDataset as generateOnboardingDataset } from './dataset/generateUniversityAdmissionsDataset';
```

(plus the two call sites, unchanged in shape — `generateOnboardingDataset(onboardingConfig, NOW)` and `buildDashboardMetrics(dataset, onboardingConfig)`).

**Files changed**
- `src/App.tsx` — 2 import lines aliased, temporarily, for this run only.

**Files intentionally unchanged**
- `src/aggregation/aggregate.ts`, `src/aggregation/stats.ts`, `src/aggregation/types.ts`
- `src/metrics/buildDashboardMetrics.ts`, `src/metrics/buildInsight.ts`, `src/metrics/types.ts`
- `src/components/Header.tsx`, `KpiRow.tsx`, `WorkflowStages.tsx`, `DecisionPanel.tsx`, `icons.tsx`
- `src/App.css`, `src/index.css` — zero CSS edits; confirmed by comparing the built
  CSS bundle before and after the swap: byte-identical (`index-CdbjvkOT.css`,
  12.36 kB, same hash both times).

**Verification performed** ✅
- Type-check, lint, production build all passed with the University Admissions
  config wired in (build hash for JS changed as expected — different dataset
  content — CSS hash did not).
- Rendered the live app and read every visible metric against the checklist:
  - **Active work** — "202" / "Applicants currently moving through the workflow"
  - **Throughput** — "35" / "Applicants who completed the workflow during this period"
  - **Average cycle time** — "16.1 days" / `Average time from "Application submitted" to "Offer received"`
  - **Waiting too long** — "50%" / "Applicants currently waiting more than 2× the typical time for their stage"
  - **Workflow stages** — all 4 rendered in order: Application submitted → Documents verified → Interview completed → Offer received, each with its config description
  - **Conversion** — per-stage, always named to a destination (e.g. "94% → Documents verified")
  - **Typical time** — per-stage median duration shown (e.g. "2.8 days")
  - **Bottleneck** — "Interview completed" correctly flagged with the `Bottleneck` badge
  - **Decision Panel** — narrative correctly used "applicant" and named the bottleneck stage: *"Interview completed is currently slowing down the applicant journey... Applicants are taking 25% longer than last period..."*
  - **Blocked reasons** — university-specific reasons rendered with counts/percentages (Academic record under review, Program capacity reached, Reference letter pending, Missing required documents, Interview scheduling delay, Awaiting applicant response) — none of the SaaS-domain reasons appeared
- Confirmed the reporting-period control (fixed in §6) correctly showed "Last 14
  days" as active, matching `periodLengthDays: 14` from the config, with
  `[7, 30, 90, 365]` disabled — no mismatch.
- **Terminology audit**: grepped `src/aggregation`, `src/metrics`, `src/components`
  for SaaS/customer terms (`customer`, `saas`, `paid plan`, `account created`,
  `account activated`) and separately for university/applicant terms (`applicant`,
  `admission`, `university`, `interview`) and for any conditional branch on
  workflow identity (`config.id ===`, `config.title ===`, etc.). Result: the only
  SaaS/customer matches were pre-existing code comments (doc examples, not string
  literals used in logic); zero applicant/university terms leaked into the
  generic layers; zero domain-identity conditionals anywhere.
- Reverted `src/App.tsx` to the original two imports, then re-ran type-check, lint,
  and build: JS bundle hash matched the pre-experiment build exactly
  (`index-CvUxivQX.js`, 212.66 kB) — the revert is a clean no-op, not an
  approximation.

**Result**
The 4-line `App.tsx` boundary predicted above held exactly — that part of the
prediction was confirmed. Zero lines changed in aggregation, metrics, or component
code; zero CSS changed. Every metric on the checklist rendered correctly with
applicant terminology and correct numbers for the new domain. The terminology
audit found no leakage in either direction and no domain-identity branching. The
separate question flagged in the prediction — whether a *new* config/dataset would
need to be authored from scratch for a domain with no existing proof artifact —
was not tested by this run, since University Admissions' files already existed
from §6 and were reused as-is.

**What this result proves**
For a workflow with the same shape as the two tested so far — linear stage
sequence, single terminal "success" stage, no branching or re-entrant stages — the
config → dataset → aggregation → metrics → UI boundary is a real, working seam, not
just an intended one. This is now demonstrated by two independent domain swaps
(SaaS onboarding, university admissions) requiring the identical minimal
`App.tsx`-only edit. It does **not** prove the architecture handles every possible
workflow shape, nor does it establish the cost of authoring a brand-new domain's
config/dataset from scratch — see §9.

**Limitations and failures**
- This run reused an existing proof config/dataset rather than authoring a fresh
  one from scratch, so it doesn't independently test "can a new domain be added
  cheaply" — that cost was incurred once, in §6, and not repeated or re-measured
  here.
- Stage count was not varied in this run (4 stages both times) — see §8 for that
  separate experiment.
- The swap remains a manual, temporary alias edit to `App.tsx` — there is no
  runtime workflow switcher; changing domains still requires a code edit
  (reversible, minimal, but not a config file or environment variable).
- No automated regression test locks in "no domain leakage into generic layers" —
  the grep audit here was run by hand and would need to be re-run manually after
  future changes to catch a regression.

---

## 8. Live reusability experiment — dynamic stage count

Recorded before making any code changes, per the same experiment protocol as §7:
state the hypothesis and expected result first, so the later result can be checked
against a prediction rather than rationalized afterward. This experiment isolates
one variable — stage *count* — from the domain-swap experiment in §7, which kept
stage count fixed at 4 throughout.

### Hypothesis and expected result

**Hypothesis**
The dashboard's stage-rendering, aggregation, and KPI logic contain no hardcoded
assumption of exactly 4 stages. If true, growing the University Admissions workflow
from 4 to 5 stages — by inserting one new stage — should require changes only to
that workflow's config and dataset generator (adding the new stage and its
transition parameters), with zero changes to `src/aggregation/`, `src/metrics/`, or
`src/components/`, and zero CSS changes, since the stage grid already uses
`auto-fit` rather than a fixed column count.

**Expected result**
- All 5 stages render, in order, with correct sequential numbering (1–5).
- Stage accent colours, which cycle through a 4-colour palette keyed to array
  position (`index % 4` — see
  [src/components/WorkflowStages.tsx:23-28](../src/components/WorkflowStages.tsx)),
  are expected to **repeat**: stage 5 reusing stage 1's colour is the documented,
  intentional behaviour for any stage count above 4, not a bug.
- Conversion and typical-time stats render for all 4 non-terminal stages; the 5th
  (terminal) stage shows neither, same as the 4-stage case.
- Bottleneck detection, Decision Panel narrative, blocked reasons, KPI
  calculations, and the reporting-period control all continue to work unchanged,
  because none of that logic is written in terms of a specific stage count or
  specific stage id.
- No horizontal overflow at desktop, tablet, or mobile widths, because of the
  `auto-fit` grid identified in §3.

**Where stage count is defined**
`WorkflowConfig.stages` — an ordered array in
[src/config/universityAdmissions.config.ts](../src/config/universityAdmissions.config.ts).
Nothing elsewhere in the codebase stores or assumes a stage count; every
consumer (`aggregate.ts`, `buildDashboardMetrics.ts`, `WorkflowStages.tsx`) derives
count and order from `config.stages.length` / `.sort((a,b) => a.order - b.order)`
at read time.

**Whether the UI/metric logic is already stage-count driven (confirmed by code review before this experiment)**
Yes, per the code review already performed in §3: no fixed-index or fixed-count
assumption was found in `aggregate.ts` or `WorkflowStages.tsx`, and the CSS grid is
`auto-fit`-based. §3 explicitly flagged that this had only been confirmed by
reading the code, not by running a different stage count — this experiment is that
missing empirical run.

### Result

**What changed**
Inserted one new stage, "Screening" (`id: screening`, order 2), into the
University Admissions config between "Documents verified" and "Interview
completed," renumbering the two stages after it (`interview` → order 3, `offer` →
order 4). Added a matching near-100%-conversion transition entry
(`conversion: 0.98`, 3-day mean duration — same shape as the other
non-bottleneck stages) to the dataset generator so "Screening" doesn't introduce a
second bottleneck and dilute the deliberate one at "Interview completed."
`periodLengthDays` (14) and every other config value were left unchanged, to keep
stage count the only varied dimension versus §7. This is also the point at which
`src/config/universityAdmissions.config.ts` permanently became a 5-stage config —
§2 and §6 describe its earlier 4-stage state, which no longer matches the file.

**Files changed**
- `src/config/universityAdmissions.config.ts` — added the `screening` stage object;
  renumbered `order` on the two stages after it; updated doc comments.
- `src/dataset/generateUniversityAdmissionsDataset.ts` — added one
  `TRANSITION_PARAMS.screening` entry; updated doc comments. `simulateItem`'s loop
  itself required no change — it already walks `stageIds` as an arbitrary-length
  array.
- `src/App.tsx` — 2 import lines aliased, temporarily, for this run only (identical
  swap mechanism as §7).

**Files intentionally unchanged**
- `src/aggregation/aggregate.ts`, `stats.ts`, `types.ts`
- `src/metrics/buildDashboardMetrics.ts`, `buildInsight.ts`, `types.ts`
- `src/components/Header.tsx`, `KpiRow.tsx`, `WorkflowStages.tsx`, `DecisionPanel.tsx`, `icons.tsx`
- `src/App.css`, `src/index.css` — no CSS edit was made or needed; the existing
  `auto-fit` grid handled 5 stages without modification.
- `src/config/onboarding.config.ts`, `src/dataset/generateOnboardingDataset.ts` —
  Customer Onboarding stayed at 4 stages throughout, untouched.

**Verification results** ✅
- Type-check, lint, production build all passed with the 5-stage config wired in.
  CSS bundle stayed byte-identical to the 4-stage build (`index-CdbjvkOT.css`,
  12.36 kB) — zero CSS impact from adding a stage.
- Rendered the live app and checked every item on the pre-registered checklist:
  - **All 5 stages render correctly** — Application submitted → Documents verified
    → Screening → Interview completed → Offer received, each with its own config
    description and item count.
  - **Stage numbering remains correct** — DOM check confirmed step numbers 1, 2, 3,
    4 on the four non-terminal stages in order; the terminal stage shows a
    check-circle icon instead of a number, same convention as the 4-stage case.
  - **Stage accents remain correct** — confirmed via computed styles: stages 1–4
    got accents `#3452eb`, `#146c43`, `#116e63`, then the bottleneck override
    (`#9a5b00`) on stage 4; stage 5 (terminal) got `#3452eb` — identical to stage
    1's accent. This is the predicted, documented cycle-of-4 behaviour, not a
    defect.
  - **Conversion and typical time render for non-terminal stages** — confirmed for
    all 4, e.g. "Screening: 95% → Interview completed, 2.8 days typical."
  - **Terminal stage shows neither** — confirmed "Offer received" has no
    `.stage-card__stats` block in the DOM (`hasStats: false`).
  - **Bottleneck handling still works** — "Interview completed" (now stage 4, not
    3) correctly flagged `isBottleneck: true` with the warning-colour override and
    the "Bottleneck" badge.
  - **Decision Panel references the correct bottleneck stage** — headline read
    "Interview completed is currently slowing down the applicant journey,"
    correctly following the stage to its new position rather than a fixed index.
  - **Blocked reasons still render** — all 6 configured reasons appeared with
    counts/percentages, unchanged in kind from §7.
  - **KPI metrics still calculate** — Active work, Throughput, Average cycle time,
    and Waiting too long all produced plausible, differently-valued numbers
    reflecting the new 5-stage flow (e.g. cycle time rose to 19.1 days from 16.1,
    consistent with an added stage lengthening the path to completion).
  - **Reporting period still works** — "Last 14 days" remained correctly active,
    unaffected by the stage-count change (confirms the two concerns are
    independent, as expected).
- **Terminology/hardcoding audit**: grepped `src/aggregation`, `src/metrics`,
  `src/components` for SaaS/customer terms, for university/applicant/screening
  terms, for literal stage-count checks (`stages[0..9]`, `stages.length === N`,
  `=== 4`, `=== 5`), and for domain-identity conditionals. The only two non-comment
  matches were `sortedStages[0]` (generic "first stage" access, not a count check)
  and `stage.id === finalStageId` (a runtime-derived terminal-stage comparison, not
  a domain or count literal) — both pre-existing, both false positives for
  "hardcoded," neither introduced by this change.

**Responsive results** ✅
- Desktop: full 5-card row rendered without layout breakage (screenshot).
- Tablet (768×1024): `docScrollWidth: 768` = `viewportWidth: 768` — no overflow.
- Mobile (375×812): `docScrollWidth: 375` = `viewportWidth: 375` — no overflow.

**Revert verification** ✅
Reverted `src/App.tsx` to the original two imports; reran type-check, lint, and
build. JS bundle hash matched the pre-experiment Customer Onboarding build exactly
(`index-CvUxivQX.js`, 212.66 kB) — the revert is a clean no-op. Screenshot confirms
Customer Onboarding renders at 4 stages, "Last 7 days," exactly as before either
experiment in this document.

**What this proves**
The prediction in the hypothesis held exactly: growing University Admissions from
4 to 5 stages required changes only inside that config and its dataset generator —
one new stage object, one new transition-parameter entry — with zero lines changed
in aggregation, metrics, or component code, and zero CSS changes. Combined with §7
(domain swap at a fixed stage count) and §3 (code review), this specific
architecture claim — *linear stage count is a config value, not a structural
assumption, for workflows shaped like the two tested here* — is now supported by
both code inspection and two independent empirical runs (4-stage and 5-stage).

**Limitations**
- This does not establish that *arbitrary* workflow complexity is supported. Only
  stage *count*, within the same linear/single-terminal-stage shape used
  throughout this document, was varied. Branching, parallel stages, re-entrant
  stages, or multiple terminal outcomes remain untested and unclaimed.
- Only one additional stage count (5) was tested, going up by one from the
  existing 4-stage baseline. Larger jumps (e.g. 2 stages or 10 stages) were not
  tried, though the `auto-fit` CSS grid and generic array iteration give no reason
  to expect a different result.
- The accent-colour cycle-of-4 means stage-count values that are multiples of 4
  apart will visually alias (stage 5 look identical to stage 1, stage 9 to stage
  5, etc.). This was already documented as intentional/decorative-only behaviour,
  not a new finding, but is worth naming explicitly here since this experiment is
  the first one to actually produce a repeat.
- As before, there is no automated regression test locking any of this in — the
  audit and checklist above were performed by hand for this specific run.

---

## 9. Known limitations — read this before citing this document elsewhere

The single most important thing to take from this whole document: **the tested
claim is narrower than "FlowSignal is reusable."** What's actually been shown is
that it's reusable *for workflows shaped like the two tested here.* The specific
boundaries:

- **Only two domains have been tested.** SaaS customer onboarding and university
  admissions. Both were authored as proof workflows for this exercise, not
  sourced from a real second customer.
- **Both tested workflows are linear.** Every stage has exactly one predecessor
  and one successor; there is no branching or parallel path.
- **Both tested workflows have a single terminal outcome.** Neither has multiple
  possible "done" states (e.g. no separate "won" vs. "lost" outcomes).
- **Stage count has been varied by exactly one step (4 → 5).** Not tested: larger
  jumps in either direction, or a stage count below 4 or above 5.
- **Branching, loops, and multiple terminal outcomes are entirely untested and
  unclaimed.** Workflows shaped like a support-ticket triage tree, a multi-outcome
  sales pipeline, or any process with re-entrant stages may need architectural
  changes not yet identified — this document makes no claim about them either way.
- **There is no automated regression suite.** Every check in §1–§8 (type-check,
  lint, build, contrast, responsive, keyboard, terminology grep, bundle-hash
  comparison) was run by hand for that specific change. A future edit could
  reintroduce a hardcoded value or a domain leak without any test catching it.

Additional, narrower open items:
- The swap mechanism (aliased imports in `App.tsx`) is manual and code-level —
  there is no runtime/config-file workflow switcher.
- §7 did not measure the cost of authoring a *brand-new* domain's config/dataset
  from scratch; it reused artifacts already built in §6.

---

## 10. Visual evidence

Screenshots in [docs/screenshots/](screenshots/). Captured from the live
Customer Onboarding app (shipped state, `src/App.tsx` unmodified) and, for the
two comparison graphics, built as static fact sheets from the verified values
recorded in §7 and §8 above — not live re-renders of the experimental configs,
since reproducing those live would have required editing application files
after the experiments concluded.

| # | Filename | What it demonstrates | Represents |
|---|----------|----------------------|------------|
| 1 | `01-final-dashboard.png` | Full desktop view of the shipped dashboard: header, reporting period, Key Metrics, full Workflow (4 stages), Decision Panel. | **Final product** — live capture, current shipped state. |
| 2 | `02-dashboard-mobile.png` | Full mobile-width (375px) view of the same dashboard, showing the responsive single-column layout through the Workflow and Decision Panel sections. | **Final product** — live capture, current shipped state. |
| 3 | `03-architecture.png` | The real `src/` directory structure, annotated with the config → dataset → aggregation → metrics → UI pipeline it implements. | **Final product** — reflects the actual current file layout, not a generated diagram. |
| 4 | `04-domain-swap.png` | Side-by-side fact sheet comparing Customer Onboarding and University Admissions: stages, item noun, reporting period, and the KPI/bottleneck values recorded during the §7 domain-swap experiment. | **Experiment** — values sourced from §7's verified checklist, not a live screenshot of University Admissions (which would require re-editing `App.tsx`). |
| 5 | `05-stage-count-proof.png` | Side-by-side fact sheet comparing University Admissions before/after the §8 stage-count experiment: 4 stages vs. 5 stages, bottleneck position, terminal-stage handling, accent-colour repeat, and the cycle-time change. | **Experiment** — values sourced from §8's verified checklist. The "before" (4-stage) state no longer exists live in the repo, since that config was permanently extended to 5 stages by the experiment itself. |
