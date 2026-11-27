import { describe, expect, it } from 'vitest';

import type { Rates, Supply, TinLine, TinProduct } from '../model';
import {
  computePriceShock,
  computeSensitivity,
  computeTinCost,
  exceedsStaleThreshold,
  priceFromMargin,
} from './costing';

const rates: Rates = {
  id: 'r1',
  labourPerHour: 24,
  energyPerBatch: 1.8,
  overheadPct: 0.1,
  vatPct: 0.2,
  updatedBy: 'admin',
};

const butter: Supply = {
  id: 's-butter',
  name: 'Unsalted Butter',
  unit: 'g',
  packQty: 250,
  packPrice: 3.45,
  trimLossPct: 0.02,
  supplier: 'Dairy Co',
  updatedAt: '2026-11-01T00:00:00Z',
  updatedBy: 'admin',
};

const flour: Supply = {
  id: 's-flour',
  name: 'Plain Flour',
  unit: 'g',
  packQty: 1000,
  packPrice: 1.6,
  trimLossPct: 0.03,
  supplier: 'Mill Co',
  updatedAt: '2026-11-01T00:00:00Z',
  updatedBy: 'admin',
};

const sugar: Supply = {
  id: 's-sugar',
  name: 'Caster Sugar',
  unit: 'g',
  packQty: 1000,
  packPrice: 2.0,
  trimLossPct: 0,
  supplier: 'Mill Co',
  updatedAt: '2026-11-01T00:00:00Z',
  updatedBy: 'admin',
};

const shortbread: TinProduct = {
  id: 't1',
  name: 'All-Butter Shortbread Tin',
  ownerSub: 'u1',
  ownerName: 'Alex',
  batchPieces: 50,
  breakagePct: 0.04, // sellable = 48 pieces -> 4 tins of 12
  piecesPerTin: 12,
  labourMinPerBatch: 30, // 0.5h * 24 = 12 -> 3.00/tin
  packagingCost: 1.5,
  targetMarginPct: 0.4,
  listPrice: 14.95,
  status: 'priced',
};

const lines: TinLine[] = [
  { id: 'l1', tinProductId: 't1', supplyId: 's-butter', qty: 500, ownerSub: 'u1' },
  { id: 'l2', tinProductId: 't1', supplyId: 's-flour', qty: 750, ownerSub: 'u1' },
  { id: 'l3', tinProductId: 't1', supplyId: 's-sugar', qty: 250, ownerSub: 'u1' },
];

const supplyMap = new Map<string, Supply>([
  [butter.id, butter],
  [flour.id, flour],
  [sugar.id, sugar],
]);

describe('Tin Costing domain rules', () => {
  it('AC1: cost per tin equals hand calculation for worked example', () => {
    const b = computeTinCost(shortbread, lines, supplyMap, rates);
    // Hand calculation:
    // butter: 500 / 0.98 * (3.45 / 250) = 7.040816
    // flour:  750 / 0.97 * (1.60 / 1000) = 1.237113
    // sugar:  250 / 1.00 * (2.00 / 1000) = 0.500000
    // directBatch = 8.777930; sellable = 48; tinsPerBatch = 4; directTin = 2.194482
    // packaging = 1.50; labour = (30/60)*24/4 = 3.00; energy = 1.80/4 = 0.45; overhead = 0.10 * 2.194482 = 0.219448
    // total = 2.194482 + 1.50 + 3.00 + 0.45 + 0.219448 = 7.36393
    expect(b.sellablePieces).toBeCloseTo(48, 4);
    expect(b.tinsPerBatch).toBeCloseTo(4, 4);
    expect(b.totalCostPerTin).toBeCloseTo(7.3639, 3);
  });

  it('AC2: a cost of 6.00 at a 40% margin prices at 10.00', () => {
    const res = priceFromMargin(6.0, 0.4, 0.2);
    expect(res.rawPrice).toBe(10.0);
    expect(res.charmPrice).toBe(9.95); // within ±3% of 10.00
    expect(res.priceWithVat).toBeCloseTo(9.95 * 1.2, 2);
  });

  it('AC3 helper: flags supply price changes over 10%', () => {
    expect(exceedsStaleThreshold(2.5, 2.7)).toBe(false); // +8%
    expect(exceedsStaleThreshold(2.5, 2.8)).toBe(true); // +12%
    expect(exceedsStaleThreshold(2.5, 2.2)).toBe(true); // -12%
  });

  it('AC5: sensitivity list ranks butter first for shortbread tin', () => {
    const sens = computeSensitivity(shortbread, lines, supplyMap, rates, 0.2);
    expect(sens[0].supplyId).toBe('s-butter');
    expect(sens[0].deltaPerTin).toBeGreaterThan(sens[1].deltaPerTin);
  });

  it('price shock dial computes new cost, margin, and break-even price', () => {
    const shock = computePriceShock(shortbread, lines, supplyMap, rates, 's-butter', 0.3);
    expect(shock.deltaPerTin).toBeGreaterThan(0);
    expect(shock.breakEvenPrice).toBeCloseTo(shock.newCostPerTin, 4);
  });
});
