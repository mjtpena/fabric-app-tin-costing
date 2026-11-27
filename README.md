# Tin Costing

Cost every gift-tin recipe from current ingredient pack prices with trim loss and breakage, add packaging, labour, energy, and overhead, price at a target margin on price, and see which ingredient price changes hurt most.

![Screenshot](apps/tin-costing/docs/screenshot.png)


## This repository

```text
apps/tin-costing/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## 1. The problem and method

Gift tins at seasonal fairs are often priced by guesswork. When butter rises 38% and nobody counts trim loss, breakage, packaging, or oven time, margins quietly vanish. Tin Costing computes yield-adjusted batch costs, applies margin-on-price (`price = cost ÷ (1 − margin)` with `.50`/`.95` charm rounding within ±3% and VAT display), ranks +20% ingredient sensitivities, and marks dependent tins `stale` whenever a supply moves by more than 10%.

## 2. What it looks like

The home centrepiece is **the tin lid**: a pressed-metal embossed biscuit-tin lid in SVG with concentric ring segments summing to 100% of price, a dashed ghost outline for last month's cost, a click-to-lift interior breakdown, and a hanging rack of smaller lids ordered from weakest to strongest margin.

**Tools:** Lids (stage + list view), Price list (supplies + >10% stale governance + change history), What-if dial (price shock + sensitivity tornado), Fair table sign (printable VAT price card), Margin ledger (one-click charm re-pricing), and About.

## 3. Prerequisites

- Microsoft Fabric workspace on a capacity with the Fabric Apps workload enabled and Edit permission
- Node.js 20+

## 4. Run locally

```bash
npm install
cd apps/tin-costing
npm run dev
```

## 5. Deploy

```bash
cd apps/tin-costing
npx rayfin up --workspace-id <workspace-id>
```

## 6. Seed

```bash
cd apps/tin-costing
npm run seed:fabric -- --admin-email you@org.com
```

## 7. How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `Supply` | Ingredient pack size, price, trim loss, supplier | Reads open; writes enforced admin-only in domain |
| `PriceChange` | Immutable audit log of supply price changes | Reads open; create `claims.sub.eq(item.bySub)`, no update/delete |
| `TinProduct` | Gift tin recipe metadata, target margin, list price, status | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `TinLine` | Ingredient quantity per batch | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `Rates` | Labour/hour, energy/batch, overhead %, VAT % | Reads open; writes enforced admin-only in domain |

## 8. Known limits

- Admin-only writes on `Supply` and `Rates` are enforced in `src/domain/store.ts` rather than in Rayfin's row-policy DSL.
- Tin Costing supports small-batch pricing and is not accounting or tax advice.

## 9. Later

- Supplier invoice CSV import and multi-fair price sheets.

## 10. Gallery

**Title:** 12 Days of Fabric Apps: Day 4.10 – Tin Costing

**Blurb:** Stop guessing fair prices when butter spikes. Tin Costing turns every gift tin into an embossed metal lid whose concentric rings map ingredients, packaging, labour, overhead, and margin—with a ghost outline for last month's cost. Update a supply over 10% and dependent tins automatically turn stale until re-priced—built on Microsoft Fabric Apps for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
