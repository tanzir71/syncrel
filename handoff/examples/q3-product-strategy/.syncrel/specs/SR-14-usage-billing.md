---
id: SR-14
card: F1
status: active
---
# Usage-based billing

## Problem

Enterprise admins pay per seat, so expansion stalls when usage grows faster than headcount. Three renewal conversations this quarter named seat pricing as the blocker.

## Proposal

Meter billable events per workspace and invoice monthly against a committed tier. Seats stay as an access control, not a price.

```poll
Which billing unit should ship first?
- API calls: 7
- Active seat-hours: 3
- Storage (GB): 2
```

## How a usage event becomes an invoice line

```mermaid
sequenceDiagram
  participant App
  participant Events as Events API
  participant Agg as Aggregator
  participant Inv as Invoices
  App->>Events: Sends each billable event
  Events->>Agg: Queues it per workspace
  Agg->>Inv: Hourly total for each meter
  Inv-->>App: Month end: invoice with line items
```

## What gets stored

```mermaid
erDiagram
  WORKSPACE ||--o{ USAGE_EVENT : records
  METER ||--o{ USAGE_EVENT : counts
  INVOICE ||--|{ LINE_ITEM : contains
  METER ||--o{ LINE_ITEM : "billed as"
```

## Done when

- [ ] Admins see projected usage before the invoice closes
- [ ] Usage events export to the finance team as CSV
- [ ] Existing seat contracts keep their price until renewal

## Success metrics

Expansion revenue from existing enterprise accounts grows 15% within two quarters. Billing support tickets drop by a third.

## Out of scope

Prepaid credit bundles. Per-seat discounts.
