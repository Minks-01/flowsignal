# Architecture

## Project

**FlowSignal**

*A reusable workflow health dashboard for identifying bottlenecks and supporting operational decisions.*

---

# Goal

FlowSignal is a decision-support dashboard.

It answers one question:

> **What is moving, what is stuck, and where should the team focus next?**

The dashboard should help teams identify workflow bottlenecks using synthetic data.

It is designed as a reusable framework rather than a dashboard for one specific business.

---

# Core Principles

- Decision-oriented
- One-page dashboard
- Configuration-driven
- Reusable
- Accessible
- Responsive
- Portfolio quality
- Built with synthetic data
- Simple over clever

---

# Architecture

```
                config
                   │
                   ▼
          synthetic dataset
                   │
                   ▼
          aggregation engine
                   │
                   ▼
             metrics model
                   │
                   ▼
              dashboard UI
```

---

# Layers

## 1. Configuration

Responsible for defining the workflow.

Examples:

- workflow title
- stage names
- stage order
- expected stage duration
- stuck threshold multiplier

Changing the configuration should adapt the dashboard to a different business without changing the UI.

---

## 2. Synthetic Dataset

Contains workflow items.

Each item moves through multiple workflow stages.

The dataset should contain a realistic story:

- one bottleneck
- one high drop-off stage
- one worsening recent trend

The data should never be random for the sake of randomness.

---

## 3. Aggregation Engine

Calculates reusable workflow metrics.

Responsibilities include:

- Active Work (WIP)
- Throughput
- Cycle Time
- Stage Conversion
- Aging
- Relative Stuck Detection
- Bottleneck Score
- Period-over-period comparison

The aggregation layer contains all business logic.

The UI must never calculate metrics.

---

## 4. Metrics Model

Transforms raw calculations into a simple structure consumed by the dashboard.

The UI should only read this model.

---

## 5. Dashboard UI

Presentation only.

The UI should never contain business logic.

Responsibilities:

- KPI cards
- Workflow visualization
- Decision panel
- Responsive layout
- Accessibility

---

# Dashboard Structure

## Header

- workflow
- reporting period

---

## KPI Cards

- Active Work
- Throughput
- Average Cycle Time
- Stuck %

Each KPI includes a comparison with the previous period.

---

## Workflow

For each stage display:

- items
- conversion
- average duration

Highlight the current bottleneck.

Do not rely on colour alone.

---

## Decision Panel

The most important section.

Contains:

- automatic insight
- bottleneck
- oldest blocked items
- blocked reason breakdown

Everything else on the page should support this conclusion.

---

# Accessibility

The dashboard should:

- work with keyboard navigation
- use semantic HTML
- provide sufficient colour contrast
- avoid colour-only communication
- support screen readers where appropriate

Accessibility is part of the implementation, not a final step.

---

# Reusability

The same dashboard should work for:

- SaaS
- Recruitment
- Education
- E-commerce
- QA
- Customer onboarding

Only configuration and data should change.

The dashboard code should remain unchanged.

---

# Future Enhancements

Possible future improvements:

- multiple workflow templates
- workflow selector
- anomaly detection
- AI-assisted explanations based on calculated metrics
- real data connectors

These are intentionally outside the MVP.

---

# MVP

Target implementation time:

**2–4 hours**

The MVP should prioritize:

- clarity
- clean architecture
- believable synthetic data
- useful insight
- excellent UX

The goal is not to build a complete application.

The goal is to build a reusable decision-support dashboard that demonstrates product thinking and software design.