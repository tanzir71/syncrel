---
plan: Q3 product strategy
repo: acme-app
framework: rice
updated: 2026-12-05T19:41:00+06:00
---

# Q3 product strategy

## Map

```mermaid
flowchart TD
  G1@{ shape: circle, label: "Expand enterprise revenue" }
  A1@{ shape: stadium, label: "Enterprise admins" }
  A2@{ shape: stadium, label: "Finance teams" }
  I1@{ shape: tri, label: "Faster self-serve upgrades" }
  I2@{ shape: tri, label: "Predictable invoices" }
  F1@{ shape: rect, label: "Usage-based billing" }
  F2@{ shape: rect, label: "Inline spec polls" }
  F3@{ shape: rect, label: "SSO for enterprise admins" }
  F4@{ shape: rect, label: "Linear-ready engineering export" }
  D1@{ shape: hex, label: "Metered events API" }
  R1@{ shape: flag, label: "We can't renew without metered billing." }
  N1@{ shape: doc, label: "Ask Priya about tiered usage caps before the pricing review" }

  G1 --> A1 & A2
  A1 --> I1
  A2 --> I2
  I1 --> F1 & F2 & F3
  I2 --> F4
  F1 ==> D1
  F1 --x F4
  R1 -.-> F1
```

## Cards

| id | card | status | horizon | owner | reach | impact | confidence | effort | value | metric | source | weight | spec |
|----|------|--------|---------|-------|-------|--------|------------|--------|-------|--------|--------|--------|------|
| G1 | Expand enterprise revenue | active | | | | | | | | Q3 target $1.2M | | | |
| A1 | Enterprise admins | active | | | | | | | | 42 accounts | | | |
| A2 | Finance teams | active | | | | | | | | 18 accounts | | | |
| I1 | Faster self-serve upgrades | active | | | | | | | | +15% expansion | | | |
| I2 | Predictable invoices | planned | | | | | | | | -30% tickets | | | |
| F1 | Usage-based billing | active | now | TZ | 12000 | 2 | 80% | 24 | $120k | | | | specs/SR-14-usage-billing.md |
| F2 | Inline spec polls | planned | later | | 5500 | 1 | 80% | 12 | $45k | | | | |
| F3 | SSO for enterprise admins | planned | later | | | | 60% | | $60k | | | | |
| F4 | Linear-ready engineering export | planned | next | | 3900 | 3 | 75% | 12 | $80k | | | | |
| D1 | Metered events API | planned | now | | | | | | | Sprint 42 | | | |
| R1 | We can't renew without metered billing. | | | | | | | | | | Acme Corp · Intercom | 3 | |
| N1 | Ask Priya about tiered usage caps before the pricing review | | | TZ | | | | | | | | | |

## Phases

### 1 Metering foundation
card: D1
- [x] 1.1 Event schema draft
- [x] 1.2 Ingestion endpoint
- [x] 1.3 Idempotency keys
- [x] 1.4 Backfill from logs

### 2 Usage-based billing
card: F1
- [x] 2.1 Event schema
- [x] 2.2 Metered events API
- [x] 2.3 Usage aggregation job
- [~] 2.4 Invoice line items
  - done when:
    - [x] One invoice line per meter per workspace
    - [ ] Tiers prorate when a plan changes mid-cycle
    - [ ] Totals match the admin usage preview
- [ ] 2.5 Admin usage preview

### 3 Engineering export
card: F4
after: 2
- [ ] 3.1 Export schema
- [ ] 3.2 Linear field mapping
- [ ] 3.3 Export button in Fields

### 4 Reader polls
card: F2
- [ ] 4.1 Poll block in specs
- [ ] 4.2 Results summary
- [ ] 4.3 Agreement label

## Decisions
- 2026-12-05 19:52 · Meter API calls first, from the reader poll (58%).
- 2026-12-04 · Keep seat prices until renewal.

## Questions
- [ ] 2026-12-05 19:58 · 2.4 · Round partial units up or down? · options: Round up | Round down
  The pricing doc does not say. Rounding up is safer for revenue; rounding down is friendlier to admins. I will hold 2.4 at this step until you answer.
