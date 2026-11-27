import type { DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type PriceChange,
  type Rates,
  type Schema,
  type Supply,
  type TinLine,
  type TinProduct,
} from '../model';
import { exceedsStaleThreshold } from './costing';

export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export interface TinCostingData {
  supplies: Supply[];
  priceChanges: PriceChange[];
  products: TinProduct[];
  lines: TinLine[];
  rates: Rates;
}

const DEFAULT_RATES: Rates = {
  id: 'default',
  labourPerHour: 22,
  energyPerBatch: 1.6,
  overheadPct: 0.1,
  vatPct: 0.2,
  updatedBy: 'system',
};

export async function loadTinCostingData(store: DataStore<Schema>): Promise<TinCostingData> {
  const [supplies, priceChanges, products, lines, ratesList] = await Promise.all([
    store.repo('Supply').list({ limit: 200 }),
    store.repo('PriceChange').list({ limit: 200 }),
    store.repo('TinProduct').list({ limit: 100 }),
    store.repo('TinLine').list({ limit: 500 }),
    store.repo('Rates').list({ limit: 10 }),
  ]);

  return {
    supplies: [...supplies].sort((a, b) => a.name.localeCompare(b.name)),
    priceChanges: [...priceChanges].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    products: [...products].sort((a, b) => a.name.localeCompare(b.name)),
    lines,
    rates: ratesList[0] ?? DEFAULT_RATES,
  };
}

/**
 * Rule 5: Update a supply's packPrice.
 * Changes > STALE_PCT (10%) require a note, write a PriceChange, and mark dependent TinProducts stale.
 */
export async function updateSupplyPrice(
  store: DataStore<Schema>,
  actor: Person,
  supply: Supply,
  newPrice: number,
  note: string,
): Promise<{ supply: Supply; markedStaleCount: number }> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only the Treasurer can update the supply price list.');
  }
  if (newPrice <= 0) {
    throw new RuleError('Pack price must be positive.');
  }
  const bigMove = exceedsStaleThreshold(supply.packPrice, newPrice);
  const trimmedNote = note.trim();
  if (bigMove && trimmedNote.length < 3) {
    throw new RuleError('Price changes over 10% require a note explaining the change.');
  }
  if (trimmedNote.length > limits.priceChangeNote.max) {
    throw new RuleError(`Note must be at most ${limits.priceChangeNote.max} characters.`);
  }

  const nowIso = new Date().toISOString();
  const updated = await store.repo('Supply').update(supply.id, {
    packPrice: Math.round(newPrice * 100) / 100,
    updatedAt: nowIso,
    updatedBy: actor.displayName,
  });

  await store.repo('PriceChange').create({
    supplyId: supply.id,
    at: nowIso,
    oldPrice: supply.packPrice,
    newPrice: updated.packPrice,
    note: trimmedNote || null,
    bySub: actor.sub,
  });

  let markedStaleCount = 0;
  if (bigMove) {
    const [lines, products] = await Promise.all([
      store.repo('TinLine').list({ limit: 500 }),
      store.repo('TinProduct').list({ limit: 100 }),
    ]);
    const affectedIds = new Set(lines.filter((l) => l.supplyId === supply.id).map((l) => l.tinProductId));
    for (const p of products) {
      if (affectedIds.has(p.id) && p.status !== 'stale') {
        await store.repo('TinProduct').update(p.id, { status: 'stale' });
        markedStaleCount += 1;
      }
    }
  }

  return { supply: updated, markedStaleCount };
}

export async function repriceProduct(
  store: DataStore<Schema>,
  actor: Person,
  product: TinProduct,
  listPrice: number,
  targetMarginPct?: number,
): Promise<TinProduct> {
  if (product.ownerSub !== actor.sub && !actor.isAdmin) {
    throw new PermissionError('Only the seller who owns this tin can re-price it.');
  }
  if (listPrice <= 0) {
    throw new RuleError('List price must be positive.');
  }
  return store.repo('TinProduct').update(product.id, {
    listPrice: Math.round(listPrice * 100) / 100,
    targetMarginPct: targetMarginPct ?? product.targetMarginPct,
    status: 'priced',
  });
}

export async function updateRates(
  store: DataStore<Schema>,
  actor: Person,
  rates: Rates,
  patch: Pick<Rates, 'labourPerHour' | 'energyPerBatch' | 'overheadPct' | 'vatPct'>,
): Promise<Rates> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only the Treasurer can update overhead and labour rates.');
  }
  return store.repo('Rates').update(rates.id, {
    ...patch,
    updatedBy: actor.displayName,
  });
}
