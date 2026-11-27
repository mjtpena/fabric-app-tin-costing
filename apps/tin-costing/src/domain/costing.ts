import type { Rates, Supply, TinLine, TinProduct } from '../model';
import { COSTING_CONFIG } from './config';

export interface IngredientCostLine {
  supplyId: string;
  supplyName: string;
  qty: number;
  unit: Supply['unit'];
  batchCost: number;
  tinCost: number;
}

export interface TinCostBreakdown {
  directBatchCost: number;
  sellablePieces: number;
  tinsPerBatch: number;
  costPerPiece: number;
  directTinCost: number;
  packagingCost: number;
  labourCost: number;
  energyCost: number;
  overheadCost: number;
  totalCostPerTin: number;
  marginAmount: number;
  actualMarginPct: number;
  priceWithVat: number;
  ingredientLines: IngredientCostLine[];
}

export interface TargetPriceResult {
  rawPrice: number;
  charmPrice: number;
  usedCharm: boolean;
  actualMarginPct: number;
  priceWithVat: number;
}

export interface SensitivityRow {
  supplyId: string;
  supplyName: string;
  baseTinCost: number;
  deltaPerTin: number;
  newMarginPct: number;
}

export interface PriceShockResult {
  newCostPerTin: number;
  deltaPerTin: number;
  newMarginPct: number;
  breakEvenPrice: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Rules 1 & 2: Compute direct batch cost, sellable pieces, cost per piece, and full cost per tin.
 */
export function computeTinCost(
  product: TinProduct,
  lines: readonly TinLine[],
  suppliesById: ReadonlyMap<string, Supply>,
  rates: Rates,
  overridePrices?: ReadonlyMap<string, number>,
): TinCostBreakdown {
  const sellablePieces = Math.max(0.0001, product.batchPieces * (1 - product.breakagePct));
  const tinsPerBatch = Math.max(0.0001, sellablePieces / Math.max(1, product.piecesPerTin));

  let directBatchCost = 0;
  const ingredientLines: IngredientCostLine[] = [];

  for (const line of lines) {
    const supply = suppliesById.get(line.supplyId);
    if (!supply || supply.packQty <= 0) continue;
    const packPrice = overridePrices?.get(supply.id) ?? supply.packPrice;
    const yieldFactor = Math.max(0.01, 1 - supply.trimLossPct);
    const batchCost = (line.qty / yieldFactor) * (packPrice / supply.packQty);
    directBatchCost += batchCost;
    ingredientLines.push({
      supplyId: supply.id,
      supplyName: supply.name,
      qty: line.qty,
      unit: supply.unit,
      batchCost,
      tinCost: batchCost / tinsPerBatch,
    });
  }

  const costPerPiece = directBatchCost / sellablePieces;
  const directTinCost = costPerPiece * product.piecesPerTin;
  const packagingCost = product.packagingCost;
  const labourCost = ((product.labourMinPerBatch / 60) * rates.labourPerHour) / tinsPerBatch;
  const energyCost = rates.energyPerBatch / tinsPerBatch;
  const overheadCost = rates.overheadPct * directTinCost;

  const totalCostPerTin = directTinCost + packagingCost + labourCost + energyCost + overheadCost;
  const marginAmount = product.listPrice - totalCostPerTin;
  const actualMarginPct = product.listPrice > 0 ? marginAmount / product.listPrice : 0;
  const priceWithVat = product.listPrice * (1 + rates.vatPct);

  return {
    directBatchCost,
    sellablePieces,
    tinsPerBatch,
    costPerPiece,
    directTinCost,
    packagingCost,
    labourCost,
    energyCost,
    overheadCost,
    totalCostPerTin,
    marginAmount,
    actualMarginPct,
    priceWithVat,
    ingredientLines: ingredientLines.sort((a, b) => b.tinCost - a.tinCost),
  };
}

/**
 * Rule 3: Price from margin on price (not markup): price = cost / (1 - margin).
 * Rounds to nearest charm point (.50 or .95) within ±3% and reports actual margin and VAT-inclusive price.
 */
export function priceFromMargin(costPerTin: number, targetMarginPct: number, vatPct = 0.2): TargetPriceResult {
  const safeMargin = Math.min(0.95, Math.max(0, targetMarginPct));
  const rawPrice = costPerTin / (1 - safeMargin);

  const floorInt = Math.floor(rawPrice);
  const candidates: number[] = [];
  for (let base = Math.max(0, floorInt - 1); base <= floorInt + 1; base++) {
    for (const end of COSTING_CONFIG.CHARM_ENDINGS) {
      candidates.push(round2(base + end));
    }
  }

  let bestCharm = round2(rawPrice);
  let bestDiff = Infinity;
  let usedCharm = false;

  for (const c of candidates) {
    if (c <= 0) continue;
    const rel = Math.abs(c - rawPrice) / rawPrice;
    if (rel <= COSTING_CONFIG.CHARM_TOLERANCE_PCT && Math.abs(c - rawPrice) < bestDiff) {
      bestDiff = Math.abs(c - rawPrice);
      bestCharm = c;
      usedCharm = true;
    }
  }

  const finalPrice = usedCharm ? bestCharm : round2(rawPrice);
  const actualMarginPct = finalPrice > 0 ? (finalPrice - costPerTin) / finalPrice : 0;

  return {
    rawPrice: round2(rawPrice),
    charmPrice: finalPrice,
    usedCharm,
    actualMarginPct,
    priceWithVat: round2(finalPrice * (1 + vatPct)),
  };
}

/**
 * Rule 4: Sensitivity tornado list — cost change per tin for +20% on each supply, ranked descending.
 */
export function computeSensitivity(
  product: TinProduct,
  lines: readonly TinLine[],
  suppliesById: ReadonlyMap<string, Supply>,
  rates: Rates,
  shockPct: number = COSTING_CONFIG.SENSITIVITY_SHOCK_PCT,
): SensitivityRow[] {
  const base = computeTinCost(product, lines, suppliesById, rates);
  const seen = new Set<string>();
  const rows: SensitivityRow[] = [];

  for (const line of lines) {
    if (seen.has(line.supplyId)) continue;
    seen.add(line.supplyId);
    const supply = suppliesById.get(line.supplyId);
    if (!supply) continue;

    const overrides = new Map<string, number>([[supply.id, supply.packPrice * (1 + shockPct)]]);
    const shocked = computeTinCost(product, lines, suppliesById, rates, overrides);
    const deltaPerTin = shocked.totalCostPerTin - base.totalCostPerTin;
    const baseLine = base.ingredientLines.find((il) => il.supplyId === supply.id);

    rows.push({
      supplyId: supply.id,
      supplyName: supply.name,
      baseTinCost: baseLine?.tinCost ?? 0,
      deltaPerTin,
      newMarginPct: shocked.actualMarginPct,
    });
  }

  return rows.sort((a, b) => b.deltaPerTin - a.deltaPerTin);
}

/**
 * Rule 4: Price-shock dial for a single supply.
 */
export function computePriceShock(
  product: TinProduct,
  lines: readonly TinLine[],
  suppliesById: ReadonlyMap<string, Supply>,
  rates: Rates,
  supplyId: string,
  shockPct: number,
): PriceShockResult {
  const base = computeTinCost(product, lines, suppliesById, rates);
  const supply = suppliesById.get(supplyId);
  if (!supply) {
    return {
      newCostPerTin: base.totalCostPerTin,
      deltaPerTin: 0,
      newMarginPct: base.actualMarginPct,
      breakEvenPrice: base.totalCostPerTin,
    };
  }
  const overrides = new Map<string, number>([[supply.id, supply.packPrice * (1 + shockPct)]]);
  const shocked = computeTinCost(product, lines, suppliesById, rates, overrides);
  return {
    newCostPerTin: shocked.totalCostPerTin,
    deltaPerTin: shocked.totalCostPerTin - base.totalCostPerTin,
    newMarginPct: shocked.actualMarginPct,
    breakEvenPrice: shocked.totalCostPerTin,
  };
}

/**
 * Rule 5 helper: Does a supply price change exceed STALE_PCT (10%)?
 */
export function exceedsStaleThreshold(oldPrice: number, newPrice: number): boolean {
  if (oldPrice <= 0) return true;
  return Math.abs(newPrice - oldPrice) / oldPrice > COSTING_CONFIG.STALE_PCT;
}
