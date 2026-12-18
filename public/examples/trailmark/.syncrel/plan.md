---
plan: Trailmark v2
repo: trailmark
framework: rice
updated: 2026-12-05T11:20:00+06:00
---

# Trailmark v2

## Map

```mermaid
flowchart TD
  G1@{ shape: circle, label: "Grow weekly active hikers" }
  A1@{ shape: stadium, label: "Weekend hikers" }
  I1@{ shape: tri, label: "Plan a trip in five minutes" }
  F1@{ shape: rect, label: "Offline trail maps" }
  F2@{ shape: rect, label: "Shareable trip plans" }
  F3@{ shape: rect, label: "Elevation tips" }
  D1@{ shape: hex, label: "Tile cache" }
  R1@{ shape: flag, label: "Lost signal halfway up, the map went blank." }

  G1 --> A1
  A1 --> I1
  I1 --> F1 & F2 & F3
  F1 ==> D1
  R1 -.-> F1
```

## Cards

| id | card | status | horizon | reach | impact | confidence | effort | metric | source | weight |
|----|------|--------|---------|-------|--------|------------|--------|--------|--------|--------|
| G1 | Grow weekly active hikers | active | | | | | | Target 12k a week | | |
| A1 | Weekend hikers | active | | | | | | 8,400 a week | | |
| I1 | Plan a trip in five minutes | active | | | | | | From 18 min today | | |
| F1 | Offline trail maps | active | now | 9000 | 2 | 80% | 7 | | | |
| F2 | Shareable trip plans | planned | next | 4000 | 1 | 90% | 5 | | | |
| F3 | Elevation tips | planned | later | 2500 | 1 | 50% | 3 | | | |
| D1 | Tile cache | done | now | | | | | Sprint 12 | | |
| R1 | Lost signal halfway up, the map went blank. | | | | | | | | App store review | 2 |

## Phases

### 4 Offline maps
card: F1
- [x] 4.1 Tile download queue
- [x] 4.2 Offline tile cache
- [ ] 4.3 Cache eviction
  - done when:
    - [ ] Oldest regions are evicted first when storage is full
    - [ ] A downloaded trip is never evicted before the trip date

### 5 Sharing
card: F2
after: 4
- [ ] 5.1 Share link format
- [!] 5.2 Share preview card
  - blocked by: 5.1

## Decisions
- 2026-12-03 · Download whole regions, not single trails. Hikers cross trail boundaries.

## Questions
