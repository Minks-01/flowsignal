# FlowSignal — Metric Dictionary

## Product principle

Every metric must answer:

- What is being measured?
- What item/person/order does it refer to?
- What time context does it use?

Never show a number without enough context to interpret it.

---

## Reporting periods

The active period is not a fixed 7 days — it's read from
`WorkflowConfig.periodLengthDays`, so each workflow configuration sets its own
current/comparison window (e.g. Customer Onboarding uses 7 days; a different
workflow can use 14, or any other value).

- Current period: last `periodLengthDays` days
- Comparison: previous `periodLengthDays` days

Standard UI options: 7 / 30 / 90 / 365 days. Whichever value the active config
specifies is always shown as the selectable option (merged into this set even if
it isn't one of the four); all other options remain disabled ("Coming soon").

---

## Core metrics

### Active work

**Definition**
Items currently moving through active workflow stages.

**Type**
NOW / current state.

**Calculation**
Sum of items currently in active stages.

**Display example**
"105 customers"
"Customers currently moving through the workflow"

---

### Throughput

**Definition**
Items that completed the entire workflow during the selected reporting period.

**Type**
PERIOD.

**Calculation**
Count of items whose workflow completion occurred during the selected period.

**Display example**
"18 customers"
"Customers who completed onboarding in the last 7 days"

---

### Average cycle time

**Definition**
Average elapsed time from workflow start to workflow completion for items completed during the selected period.

**Type**
RATE / TIME.

**Display example**
"8.9 days"
"Average time from account creation to starting a paid plan"

---

### Waiting too long

**Definition**
Active items currently spending more than 2× the typical duration for their current stage.

**Type**
NOW / current state.

**Calculation**
Count of active items above the stage-specific threshold.

**Percentage**
Waiting-too-long items / Active work.

**Important**
The threshold is relative to each stage.
Do not use one fixed number of days across all stages.

---

## Stage metrics

### Stage count

**Definition**
Number of items currently in this stage.

**Type**
NOW.

**Display**
"X customers here now"

---

### Stage conversion

**Definition**
Percentage of items that moved from the current stage to the next defined stage during the selected period.

**Type**
PERIOD / RATE.

Always name the destination stage.

**Never display**
"76% moved to the next stage"

**Display**
"76% → Paid plan"

---

### Typical duration

**Definition**
Typical time an item spends in the stage.

Use the median rather than the mean where appropriate, because long-running items can distort the result.

**Display**
"Typical time at this stage: 4.2 days"

---

## Bottleneck

**Definition**
The stage currently creating the strongest flow constraint.

It should consider:

- relative waiting/stuck rate
- drop-off
- waiting-time trend

The bottleneck is a derived insight, not a raw metric.

**Display**
"First project created is the current bottleneck."

Always explain why.

---

## Blocked reason

**Definition**
A recorded reason assigned to an item that is currently waiting too long.

**Examples**

- Awaiting customer response
- Technical integration issue
- Pricing / approval pending
- Missing data or setup
- Key contact left the company / Key decision-maker changed
- Low product usage

**Important**
These are recorded categories in the synthetic dataset.
Do not present them as automatically inferred causal explanations.

Use wording such as:
"Recorded reasons for current delays"

---

## Current example workflow

FlowSignal is reusable.

The current demo is a fictional SaaS customer onboarding workflow.

**Workflow**

Account created
→ Account activated
→ First project created
→ Paid plan

### Account created

"Customer creates an account."

### Account activated

"Customer completes account setup."

### First project created

"Customer creates their first project."

This stage is this domain's activation milestone — a SaaS-specific concept.
It is NOT a required concept in FlowSignal.

### Paid plan

"Customer starts a paid plan."

Paid plan is the workflow outcome, not current active WIP.

---

## Time semantics

Every displayed number must clearly belong to one of:

**NOW**
Current state / current WIP.

**PERIOD**
What happened during the selected reporting period.

**RATE / TIME**
A percentage, rate or duration calculated from a defined population/period.

The UI must never make historical or cumulative numbers look like current WIP.

---

## UX rule

Professional terminology is allowed and preferred where useful.

However, every domain-specific or analytics term must have a short plain-language explanation directly in the UI.

Example:

Throughput
"Customers who completed onboarding in the last 7 days"

Not:

Throughput
18

The dashboard must be understandable to someone who:

- is new to the company
- is a junior employee
- works in another department
- does not know SaaS terminology
- has never seen FlowSignal before
